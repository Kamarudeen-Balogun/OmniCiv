import "server-only";
import { randomBytes } from "node:crypto";
import { getDbContext } from "@/lib/db/context";
import { assertWebhookUrlSafe } from "@/lib/webhooks/ssrf";
import { WEBHOOK_EVENTS, type WebhookEvent } from "@/lib/webhooks/sign";

/**
 * Webhook endpoints + deliveries — the DB half. All reads/writes run
 * through the request context (RLS: owner-only; deliveries are readable
 * through their endpoint's owner). Delivery itself lives in
 * lib/webhooks/deliver.ts, which uses the service-role client because
 * emission happens inside server actions that may run under either client.
 */

export type WebhookEndpointRow = {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  created_at: string;
};

export type WebhookDeliveryRow = {
  id: string;
  endpoint_id: string;
  event: string;
  payload: Record<string, unknown>;
  status: "pending" | "delivered" | "failed";
  response_status: number | null;
  error: string | null;
  attempts: number;
  created_at: string;
};

function validUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function listWebhookEndpoints(): Promise<WebhookEndpointRow[]> {
  const { db } = await getDbContext();
  const { data, error } = await db
    .from("webhook_endpoints")
    .select("id, url, events, active, created_at")
    .order("created_at", { ascending: false });
  // Pre-migration the table isn't there yet (42P01) — same contract as
  // listApiKeys: the Settings page renders, the card shows an empty list.
  if (error?.code === "42P01") return [];
  return (data ?? []) as WebhookEndpointRow[];
}

export async function createWebhookEndpoint(input: {
  url: string;
  events: WebhookEvent[];
}): Promise<
  | { ok: true; row: WebhookEndpointRow; secret: string }
  | { ok: false; error: string }
> {
  const url = input.url.trim();
  if (!validUrl(url)) {
    return { ok: false, error: "Enter a valid https URL." };
  }
  // SSRF guard: refuse private/loopback/link-local targets and hosts that
  // don't resolve to a public address. Checked again at delivery time.
  const safe = await assertWebhookUrlSafe(url);
  if (!safe.ok) {
    return { ok: false, error: safe.reason };
  }
  const events = input.events.filter((e): e is WebhookEvent =>
    (WEBHOOK_EVENTS as readonly string[]).includes(e),
  );
  if (events.length === 0) {
    return { ok: false, error: "Pick at least one event." };
  }
  const { db, userId } = await getDbContext();
  // Per-endpoint signing secret, shown once at creation. It must be stored
  // retrievable (it signs, not verifies) — random, revocable by deleting
  // the endpoint.
  const secret = `whsec_${randomBytes(24).toString("base64url")}`;
  const { data, error } = await db
    .from("webhook_endpoints")
    .insert({ user_id: userId, url, events, secret })
    .select("id, url, events, active, created_at")
    .single();
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not create the endpoint." };
  }
  return { ok: true, row: data as WebhookEndpointRow, secret };
}

export async function deleteWebhookEndpoint(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { db } = await getDbContext();
  const { error } = await db.from("webhook_endpoints").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function setWebhookEndpointActive(
  id: string,
  active: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { db } = await getDbContext();
  const { error } = await db
    .from("webhook_endpoints")
    .update({ active })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function listWebhookDeliveries(
  endpointId: string,
  limit = 10,
): Promise<WebhookDeliveryRow[]> {
  const { db } = await getDbContext();
  const { data } = await db
    .from("webhook_deliveries")
    .select("id, endpoint_id, event, payload, status, response_status, error, attempts, created_at")
    .eq("endpoint_id", endpointId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as WebhookDeliveryRow[];
}
