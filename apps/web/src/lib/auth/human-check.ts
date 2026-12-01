import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * A tiny, self-contained "prove you're human" gate for the signup form — no
 * third-party captcha, no database, no per-challenge server state. It is a
 * signed arithmetic question: the server emits `{ token, question }`, the human
 * reads the question ("3 + 5") and types the answer, and the same server action
 * that creates the account verifies the answer against the token.
 *
 * How it stays stateless AND tamper-proof:
 *  - The token is `base64url(JSON{a,b,exp}) . HMAC-SHA256(payload, secret)`.
 *  - `a` and `b` ARE the question, so exposing them is fine; the expected SUM is
 *    never written into the token — the server recomputes `a + b` at verify time.
 *  - The HMAC makes the token unforgeable and untamperable (change a/b or exp and
 *    the signature no longer matches), and `exp` bounds replay to a short window.
 *
 * This is deliberately a low-friction speed-bump, not a hard bot wall — it pairs
 * with a honeypot field and a minimum fill time in the signup action, and can be
 * upgraded to Cloudflare Turnstile later without touching the call sites. The
 * secret is derived from a server-only env (never shipped to the browser).
 */

const TTL_MS = 15 * 60 * 1000; // a generated question is valid for 15 minutes

/** Server-only signing secret. Prefer an explicit secret; otherwise derive a
 *  stable one from the service-role key (always present server-side). Never
 *  NEXT_PUBLIC_ — this must not reach the client.
 *
 *  FAILS CLOSED: when neither an explicit secret nor the service key is set,
 *  this throws instead of falling back to a public value. The old fallback
 *  derived the "secret" from NEXT_PUBLIC_SUPABASE_URL (public — it ships in
 *  the client bundle) or the literal "omniciv-dev", which would let anyone
 *  forge challenge tokens and walk past the signup gate. In production both
 *  values are set; in a misconfigured install signup fails loudly (503 / an
 *  honest error) instead of silently accepting forged tokens. */
function secret(): string {
  const explicit = process.env.SIGNUP_CHALLENGE_SECRET;
  if (explicit && explicit.length >= 16) return explicit;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (service && service.length >= 16) {
    // Namespace it so this use can't collide with any other HMAC over the same key.
    return createHmac("sha256", service).update("omniciv:human-check:v1").digest("hex");
  }
  throw new Error(
    "Human-check secret is not configured — set SIGNUP_CHALLENGE_SECRET (or SUPABASE_SERVICE_ROLE_KEY).",
  );
}

function b64url(buf: Buffer): string {
  return buf.toString("base64url");
}

function sign(payloadB64: string): string {
  return b64url(createHmac("sha256", secret()).update(payloadB64).digest());
}

export type HumanChallenge = { token: string; question: string };

type Payload = { a: number; b: number; exp: number };

/**
 * Make a fresh challenge. Returns the opaque `token` (round-trip it back on
 * submit) and the human-readable `question` to display.
 */
export function generateHumanChallenge(): HumanChallenge {
  // Small single-digit operands → an easy sum (2..18) that's trivial for a
  // person and awkward for a naive form-filler that ignores the label.
  const a = 1 + Math.floor(Math.random() * 9); // 1..9
  const b = 1 + Math.floor(Math.random() * 9); // 1..9
  const payload: Payload = { a, b, exp: Date.now() + TTL_MS };
  const payloadB64 = b64url(Buffer.from(JSON.stringify(payload), "utf8"));
  const token = `${payloadB64}.${sign(payloadB64)}`;
  return { token, question: `${a} + ${b}` };
}

export type VerifyResult = { ok: true } | { ok: false; reason: string };

/**
 * Verify a submitted answer against its token. Fails closed on any malformed,
 * tampered, expired, or wrong input — with a short reason for the UI.
 */
export function verifyHumanChallenge(token: unknown, answer: unknown): VerifyResult {
  if (typeof token !== "string" || token.length === 0) {
    return { ok: false, reason: "Missing verification — please answer the question." };
  }
  const dot = token.indexOf(".");
  if (dot <= 0) return { ok: false, reason: "Verification is invalid — request a new question." };
  const payloadB64 = token.slice(0, dot);
  const providedSig = token.slice(dot + 1);

  // Constant-time signature check (guard equal length first — timingSafeEqual
  // throws on a length mismatch). A missing secret throws in secret() — that
  // is a misconfiguration, not a bad answer, so report it honestly instead
  // of crashing the signup action.
  let expectedSig: string;
  try {
    expectedSig = sign(payloadB64);
  } catch {
    return { ok: false, reason: "Verification isn't set up yet — please try again later." };
  }
  const provided = Buffer.from(providedSig);
  const expected = Buffer.from(expectedSig);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return { ok: false, reason: "Verification is invalid — request a new question." };
  }

  let payload: Payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as Payload;
  } catch {
    return { ok: false, reason: "Verification is invalid — request a new question." };
  }
  if (
    typeof payload?.a !== "number" ||
    typeof payload?.b !== "number" ||
    typeof payload?.exp !== "number"
  ) {
    return { ok: false, reason: "Verification is invalid — request a new question." };
  }
  if (Date.now() > payload.exp) {
    return { ok: false, reason: "That question expired — here's a fresh one." };
  }

  // Accept a plain integer answer (tolerate surrounding whitespace).
  const given = typeof answer === "string" ? answer.trim() : typeof answer === "number" ? String(answer) : "";
  if (!/^-?\d{1,3}$/.test(given) || Number(given) !== payload.a + payload.b) {
    return { ok: false, reason: "That answer wasn't right — try the new question." };
  }
  return { ok: true };
}
