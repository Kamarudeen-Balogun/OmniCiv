import "server-only";
import { isIP } from "node:net";
import { lookup } from "node:dns/promises";

/**
 * SSRF guard for outbound webhooks. A webhook URL is user-supplied, and
 * the server fetches it with a signing secret — so an endpoint pointing
 * at a private address (cloud metadata 169.254.169.254, localhost, an
 * internal Render host) would turn the app into a proxy into its own
 * network. `validUrl` in lib/db/webhooks.ts only checked the protocol,
 * so this is the real check, applied twice:
 *
 *  - at creation (createWebhookEndpoint) — the user gets an honest error
 *    instead of a dead endpoint;
 *  - at delivery (deliverOne) — re-resolved right before the fetch, so a
 *    hostname that was public at creation and later re-pointed at a
 *    private address (or a DNS-rebinding trick) is still refused. The
 *    delivery is then marked failed with the reason, not retried.
 *
 * Rules: https only (webhook.site and every real catcher is https; plain
 * http to a public host adds nothing a webhook needs), no localhost, no
 * literal private/loopback/link-local address, and every DNS answer for
 * a hostname must be public. DNS rebinding between the lookup and the
 * fetch is a residual, accepted gap — the re-check at delivery narrows
 * the window to the fetch itself, and the 5s timeout bounds the blast
 * radius.
 */

function isPrivateV4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8 — "this network"
  if (a === 10) return true; // 10/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64/10 CGNAT
  if (a === 127) return true; // 127/8 loopback
  if (a === 169 && b === 254) return true; // 169.254/16 link-local (cloud metadata lives here)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // 192.0.2/24 TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168/16
  if (a === 198 && b >= 18 && b <= 19) return true; // 198.18/15 benchmarking — not globally reachable
  if (a === 198 && b === 51 && parts[2] === 100) return true; // 198.51.100/24 TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // 203.0.113/24 TEST-NET-3
  if (a >= 224) return true; // 224/4 multicast + 240/4 reserved
  return false;
}

function isPrivateV6(ip: string): boolean {
  const h = ip.toLowerCase();
  if (h === "::1" || h === "::") return true; // loopback / unspecified
  if (h.startsWith("fe8") || h.startsWith("fe9") || h.startsWith("fea") || h.startsWith("feb")) return true; // fe80/10 link-local
  if (h.startsWith("fc") || h.startsWith("fd")) return true; // fc00/7 unique-local
  if (h.startsWith("ff")) return true; // ff00/8 multicast
  // IPv4-mapped IPv6 (::ffff:10.0.0.1) — judge the embedded v4 address.
  const mapped = h.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateV4(mapped[1]);
  return false;
}

export type UrlSafety = { ok: true } | { ok: false; reason: string };

export async function assertWebhookUrlSafe(raw: string): Promise<UrlSafety> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: "Enter a valid URL." };
  }
  if (url.protocol !== "https:") {
    return { ok: false, reason: "Webhook URLs must use https." };
  }
  const host = url.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".localhost")) {
    return { ok: false, reason: "That host isn't publicly reachable." };
  }
  const family = isIP(host);
  if (family === 4) {
    return isPrivateV4(host)
      ? { ok: false, reason: "That address isn't publicly reachable." }
      : { ok: true };
  }
  if (family === 6) {
    return isPrivateV6(host)
      ? { ok: false, reason: "That address isn't publicly reachable." }
      : { ok: true };
  }
  // Hostname: resolve every answer and refuse if ANY of them is non-public.
  let answers: { address: string; family: number }[];
  try {
    answers = await lookup(host, { all: true });
  } catch {
    return { ok: false, reason: "That host doesn't resolve." };
  }
  if (answers.length === 0) {
    return { ok: false, reason: "That host doesn't resolve." };
  }
  for (const a of answers) {
    const bad = a.family === 4 ? isPrivateV4(a.address) : isPrivateV6(a.address);
    if (bad) {
      return { ok: false, reason: "That host resolves to a non-public address." };
    }
  }
  return { ok: true };
}
