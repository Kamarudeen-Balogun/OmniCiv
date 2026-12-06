"use server";

import { revalidatePath } from "next/cache";
import { createApiKey, deleteApiKey, revokeApiKey } from "@/lib/db/api-keys";
import {
  createWebhookEndpoint,
  deleteWebhookEndpoint,
  listWebhookDeliveries,
  setWebhookEndpointActive,
  type WebhookDeliveryRow,
} from "@/lib/db/webhooks";
import { redeliverWebhook } from "@/lib/webhooks/deliver";
import type { ApiKeyScope } from "@/lib/api/keys";
import type { WebhookEvent } from "@/lib/webhooks/sign";

/**
 * Server actions for Settings → API access (keys + webhooks). The full key
 * / secret is returned only by the create action, once — the client shows
 * it in a copy box and the server never returns it again.
 */

export async function createApiKeyAction(
  name: string,
  scopes: ApiKeyScope[],
): Promise<
  | { ok: true; key: string; name: string; prefix: string; id: string }
  | { ok: false; error: string }
> {
  const res = await createApiKey({ name, scopes });
  if (!res.ok) return res;
  revalidatePath("/settings");
  // The id goes back so the card can match the one-time key to its row
  // (e.g. to paint "Last used" the moment the key is tested — P7).
  return { ok: true, key: res.key, name: res.row.name, prefix: res.row.key_prefix, id: res.row.id };
}

export async function revokeApiKeyAction(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await revokeApiKey(id);
  if (res.ok) revalidatePath("/settings");
  return res;
}

export async function deleteApiKeyAction(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await deleteApiKey(id);
  if (res.ok) revalidatePath("/settings");
  return res;
}

export async function createWebhookEndpointAction(
  url: string,
  events: WebhookEvent[],
): Promise<
  | { ok: true; secret: string; url: string }
  | { ok: false; error: string }
> {
  const res = await createWebhookEndpoint({ url, events });
  if (!res.ok) return res;
  revalidatePath("/settings");
  return { ok: true, secret: res.secret, url: res.row.url };
}

export async function deleteWebhookEndpointAction(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await deleteWebhookEndpoint(id);
  if (res.ok) revalidatePath("/settings");
  return res;
}

export async function setWebhookEndpointActiveAction(
  id: string,
  active: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await setWebhookEndpointActive(id, active);
  if (res.ok) revalidatePath("/settings");
  return res;
}

export async function listWebhookDeliveriesAction(
  endpointId: string,
): Promise<WebhookDeliveryRow[]> {
  return listWebhookDeliveries(endpointId);
}

export async function redeliverWebhookAction(
  deliveryId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return redeliverWebhook(deliveryId);
}
