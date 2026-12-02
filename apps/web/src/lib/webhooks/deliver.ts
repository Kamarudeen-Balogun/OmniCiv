import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import { getDbContext } from "@/lib/db/context";
import type { Json } from "@/lib/db/database.types";
import { signWebhookPayload, type WebhookEvent } from "@/lib/webhooks/sign";
import { assertWebhookUrlSafe } from "@/lib/webhooks/ssrf";
import type { WebhookEventData, WebhookEventPayload } from "@/lib/webhooks/events";

/**
 * Outbound webhook delivery — the engine.
 *
 * `emitWebhookEvent` is called from the server actions that already record
 * an audit entry and send an in-app notification (persistAnalysis,
 * submitReportForReview, approveReport, acceptProjectInvite). It is
 * best-effort by design: emission never throws into the caller, so a dead
 * endpoint or a delivery failure can never fail the user's save. Each
 * attempt is logged in `webhook_deliveries` with its HTTP status, so a
 * dead endpoint is visible in Settings instead of silently dropping
 * events. Delivery is fire-and-forget after the row is written — the
 * caller awaits only the insert, never the HTTP round trip.
 *
 * v1 scope: endpoints belong to a user and fire for that user's own
 * projects. The caller passes the subscriber user ids explicitly — the
 * actor for their own actions, the project owners when someone joins.
 * A failed delivery can be re-sent from Settings (redeliverWebhook), and
 * so can a stuck "pending" one: a row whose fire-and-forget attempt died
 * with the invocation (or the process) is re-driven on the next emit for
 * that endpoint once it is older than STALE_PENDING_MS — old enough that
 * no delivery can still be in flight, so it is never sent twice.
 */

const DELIVERY_TIMEOUT_MS = 5_000;
const STALE_PENDING_MS = 10 * 60 * 1_000;

type DeliveryRow = {
  id: string;
  endpoint_id: string;
  event: string;
  payload: Record<string, unknown>;
};

export async function emitWebhookEvent<E extends WebhookEvent>(input: {
  userIds: string[];
  event: E;
  data: WebhookEventData[E];
}): Promise<void> {
  try {
    const admin = getAdminClient();
    const { data: endpoints } = await admin
      .from("webhook_endpoints")
      .select("id, user_id, url, events, secret, active")
      .in("user_id", input.userIds)
      .eq("active", true);
    const targets = (endpoints ?? []).filter((e) =>
      (e.events ?? []).includes(input.event),
    );
    if (targets.length === 0) return;
    // Re-drive stale "pending" rows for these endpoints (see the header
    // comment): a delivery whose attempt died with its invocation would
    // otherwise sit pending forever. Only rows older than the delivery
    // timeout window can be re-driven, so a delivery still in flight is
    // never sent twice.
    const staleCutoff = new Date(Date.now() - STALE_PENDING_MS).toISOString();
    const { data: stale } = await admin
      .from("webhook_deliveries")
      .select("id, endpoint_id, event, payload")
      .in(
        "endpoint_id",
        targets.map((e) => e.id),
      )
      .eq("status", "pending")
      .lt("created_at", staleCutoff);
    for (const row of stale ?? []) {
      const endpoint = targets.find((e) => e.id === row.endpoint_id);
      if (!endpoint) continue;
      void deliverOne(row as DeliveryRow, endpoint.url, endpoint.secret).catch(
        () => undefined,
      );
    }
    const payload: WebhookEventPayload<E> = {
      event: input.event,
      delivered_at: new Date().toISOString(),
      data: input.data,
    };
    for (const endpoint of targets) {
      const { data: delivery } = await admin
        .from("webhook_deliveries")
        .insert({
          endpoint_id: endpoint.id,
          event: input.event,
          payload: payload as unknown as Json,
          status: "pending",
          attempts: 0,
        })
        .select("id, endpoint_id, event, payload")
        .single();
      if (!delivery) continue;
      // Fire-and-forget: the caller never waits on the subscriber's server.
      void deliverOne(
        delivery as DeliveryRow,
        endpoint.url,
        endpoint.secret,
      ).catch(() => undefined);
    }
  } catch {
    // Emission must never fail the action that triggered it.
    return;
  }
}

async function deliverOne(
  delivery: DeliveryRow,
  url: string,
  secret: string,
): Promise<void> {
  const admin = getAdminClient();
  const body = JSON.stringify(delivery.payload);
  const timestamp = Math.floor(Date.now() / 1000);
  let responseStatus: number | null = null;
  let error: string | null = null;
  // SSRF re-check at delivery time: the URL was checked at creation, but a
  // hostname can be re-pointed at a private address afterwards. Refuse and
  // mark failed (not retried) instead of fetching into the private network.
  const safe = await assertWebhookUrlSafe(url);
  if (!safe.ok) {
    error = safe.reason;
  } else {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-OmniCiv-Event": delivery.event,
          "X-OmniCiv-Timestamp": String(timestamp),
          "X-OmniCiv-Signature": signWebhookPayload(secret, timestamp, body),
        },
        body,
        signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
      });
      responseStatus = res.status;
      if (!res.ok) error = `Endpoint answered HTTP ${res.status}.`;
    } catch (err) {
      error = err instanceof Error ? err.message.slice(0, 200) : "Delivery failed.";
    }
  }
  await admin
    .from("webhook_deliveries")
    .update({
      status: error ? "failed" : "delivered",
      response_status: responseStatus,
      error,
      attempts: 1,
    })
    .eq("id", delivery.id);
}

/** Re-send a stored delivery (from Settings → webhook deliveries). The
 *  stored payload is re-signed with a fresh timestamp and posted again;
 *  the row is updated in place so the history shows the latest attempt.
 *  Any non-delivered row can be re-sent — a failed one, or a "pending"
 *  one whose first attempt never finished.
 *
 *  Ownership: the delivery is looked up through the admin client (RLS
 *  can't scope it — the row carries no user id), so the endpoint's owner
 *  is checked against the signed-in user explicitly. Without this, any
 *  signed-in user who guessed a delivery UUID could trigger a signed
 *  POST to someone else's endpoint. A mismatch answers "not found" so
 *  existence isn't leaked. */
export async function redeliverWebhook(
  deliveryId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  let userId: string;
  try {
    ({ userId } = await getDbContext());
  } catch {
    return { ok: false, error: "Sign in to re-send a delivery." };
  }
  const admin = getAdminClient();
  const { data: delivery } = await admin
    .from("webhook_deliveries")
    .select("id, endpoint_id, event, payload")
    .eq("id", deliveryId)
    .maybeSingle();
  if (!delivery) return { ok: false, error: "Delivery not found." };
  const { data: endpoint } = await admin
    .from("webhook_endpoints")
    .select("url, secret, user_id")
    .eq("id", delivery.endpoint_id)
    .maybeSingle();
  if (!endpoint || endpoint.user_id !== userId) {
    return { ok: false, error: "Delivery not found." };
  }
  await deliverOne(delivery as DeliveryRow, endpoint.url, endpoint.secret);
  return { ok: true };
}
