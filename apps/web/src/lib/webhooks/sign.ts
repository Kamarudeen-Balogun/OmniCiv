import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  WEBHOOK_EVENTS,
  WEBHOOK_EVENT_LABELS,
  type WebhookEvent,
} from "@/lib/webhooks/event-list";

export { WEBHOOK_EVENTS, WEBHOOK_EVENT_LABELS, type WebhookEvent };

/**
 * Outbound webhook signing — server-only (node:crypto). The event
 * catalogue lives in ./event-list so client components can render it
 * without pulling crypto into the browser bundle.
 *
 * Every delivery is signed HMAC-SHA256 over `<unix-timestamp>.<body>` with
 * the endpoint's secret, sent as Svix-style headers:
 *   X-OmniCiv-Event: analysis.completed
 *   X-OmniCiv-Timestamp: 1796123456
 *   X-OmniCiv-Signature: v1=<hex>
 * The receiver recomputes the signature and compares in constant time.
 * The timestamp lets the receiver reject replays (older than 5 minutes).
 */

export function signWebhookPayload(
  secret: string,
  timestamp: number,
  body: string,
): string {
  const hmac = createHmac("sha256", secret)
    .update(`${timestamp}.${body}`)
    .digest("hex");
  return `v1=${hmac}`;
}

export function verifyWebhookSignature(
  secret: string,
  timestamp: number,
  body: string,
  signature: string | null,
): boolean {
  if (!signature) return false;
  const expected = signWebhookPayload(secret, timestamp, body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** A delivery is fresh when its timestamp is within 5 minutes of now —
 *  older than that, the receiver should treat it as a possible replay. */
export function isFreshWebhookTimestamp(timestamp: number, nowSeconds: number): boolean {
  return Math.abs(nowSeconds - timestamp) <= 300;
}
