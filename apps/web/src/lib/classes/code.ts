/**
 * Class join codes: short, readable, shareable — the way a lecturer gets
 * students into a class (read it out in a lecture, paste it in a group
 * chat). Six characters from an alphabet with no look-alikes (no 0/O,
 * 1/I/L), so a code read off a board still joins.
 *
 * Pure + client-safe: no crypto import here. Generation lives in
 * `lib/db/classes.ts` (server-only); this file holds the alphabet,
 * normalisation and validation both sides share.
 */

export const JOIN_CODE_LENGTH = 6;

/** Crockford-style alphabet without ambiguous characters. */
export const JOIN_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Uppercase, drop spaces/dashes — what a student pastes is forgiven. */
export function normaliseJoinCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidJoinCode(code: string): boolean {
  if (code.length !== JOIN_CODE_LENGTH) return false;
  for (const ch of code) if (!JOIN_CODE_ALPHABET.includes(ch)) return false;
  return true;
}

/**
 * One random code. Uses the platform CSPRNG (`globalThis.crypto`) — present
 * in the browser and in Node — so this stays client-safe and testable.
 */
export function generateJoinCode(): string {
  const bytes = new Uint32Array(JOIN_CODE_LENGTH);
  globalThis.crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < JOIN_CODE_LENGTH; i++) {
    code += JOIN_CODE_ALPHABET[bytes[i] % JOIN_CODE_ALPHABET.length];
  }
  return code;
}
