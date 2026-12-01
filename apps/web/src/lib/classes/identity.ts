/**
 * Class member identity: the full name + matric number a student gives when
 * joining a class, so the lecturer can recognise every student and two
 * accounts cannot claim the same identity.
 *
 * Pure + client-safe: the join form and the server action share these, so a
 * bad value is refused the same way on both sides. The matric number is
 * deliberately permissive in shape (e.g. CVE/22/9918, FUTA-2021-0042) —
 * what matters is that it is non-empty, short, and unique within the class
 * (enforced by the class_members_matric_unique_idx index, not here).
 */

export const MAX_NAME_LENGTH = 120;
export const MIN_MATRIC_LENGTH = 3;
export const MAX_MATRIC_LENGTH = 32;

/** Trim + collapse internal whitespace — "Ada   Lovelace" → "Ada Lovelace". */
export function normaliseFullName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/** Upper-case, drop all whitespace — "cve/22/9918" → "CVE/22/9918". */
export function normaliseMatricNumber(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidFullName(name: string): boolean {
  const n = normaliseFullName(name);
  return n.length >= 1 && n.length <= MAX_NAME_LENGTH;
}

/** Letters, digits, slash, dash, dot — nothing else. */
export function isValidMatricNumber(matric: string): boolean {
  const m = normaliseMatricNumber(matric);
  if (m.length < MIN_MATRIC_LENGTH || m.length > MAX_MATRIC_LENGTH) return false;
  return /^[A-Z0-9\-/.]+$/.test(m);
}

export type MemberIdentity = { fullName: string; matricNumber: string };

export function validateMemberIdentity(input: {
  fullName: string;
  matricNumber: string;
}): { ok: true; identity: MemberIdentity } | { ok: false; error: string } {
  const fullName = normaliseFullName(input.fullName ?? "");
  if (!isValidFullName(fullName)) {
    return { ok: false, error: "Enter your full name." };
  }
  const matricNumber = normaliseMatricNumber(input.matricNumber ?? "");
  if (!isValidMatricNumber(matricNumber)) {
    return {
      ok: false,
      error: "Enter your matric number — letters, numbers, / - and . only.",
    };
  }
  return { ok: true, identity: { fullName, matricNumber } };
}
