import "server-only";
import { createHash } from "crypto";
import {
  CERTIFICATE_BASE_URL,
  CERTIFICATE_DISCLAIMER,
  assertionUrl,
  certificateStatement,
  certificateTitle,
  courseUrl,
  verificationUrl,
  type CertificateRecord,
} from "@/lib/learn/certificates";

/**
 * Learn step 4 — the Open Badges 3.0 assertion. Server-only: the shape is
 * built from the stored certificate row at read time, so the JSON a verifier
 * sees is always the hosted record itself, never a stale copy.
 *
 * The identifiers are the standard's own (verified against the 1EdTech
 * OB 3.0 documents): the W3C credentials v2 context first, then the OB 3.0
 * context, `VerifiableCredential` + `OpenBadgeCredential` types, an
 * `AchievementSubject` carrying one `Achievement`, and the OB 3.0 JSON
 * schema reference. The issuer is OmniCiv itself, identified by its own
 * URL — we run no DID infrastructure, so no `did:web` is claimed.
 *
 * Verification model, stated honestly: OmniCiv does not yet sign
 * credentials with a cryptographic key, so there is no `DataIntegrityProof`
 * here and none is faked. The credential is verified by its hosted record:
 * the verification page rebuilds this assertion from the database row on
 * every visit, and a copy that differs from the hosted record does not
 * verify. The `proof` block is a content hash — SHA-256 over the canonical
 * assertion (everything except the proof itself) — so any edit to a copy
 * changes the hash and is detectable. The hosted record is the authority.
 */

export const OB_CONTEXT = [
  "https://www.w3.org/ns/credentials/v2",
  "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json",
] as const;

export const OB_CREDENTIAL_SCHEMA = {
  id: "https://purl.imsglobal.org/spec/ob/v3p0/schema/json/ob_v3p0_achievementcredential_schema.json",
  type: "JsonSchema",
} as const;

export type OpenBadgeAssertion = {
  "@context": string[];
  id: string;
  type: string[];
  name: string;
  issuer: {
    id: string;
    type: string;
    name: string;
    url: string;
    description: string;
  };
  validFrom: string;
  credentialSubject: {
    id: string;
    type: string[];
    name: string;
    achievement: {
      id: string;
      type: string[];
      name: string;
      description: string;
      criteria: { id: string; narrative: string };
    };
  };
  credentialSchema: { id: string; type: string }[];
  proof: {
    type: string;
    created: string;
    verificationMethod: string;
    proofPurpose: string;
    contentHash: string;
  };
};

/** Deterministic JSON: object keys sorted recursively, so the same record
 *  always hashes the same way. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
}

export function contentHashOf(assertionWithoutProof: unknown): string {
  return `sha256:${createHash("sha256").update(canonicalJson(assertionWithoutProof)).digest("hex")}`;
}

/** The full assertion for a stored certificate, proof included. */
export function buildAssertion(cert: CertificateRecord): OpenBadgeAssertion {
  const issued = new Date(cert.issuedAt).toISOString();
  const body = {
    "@context": [...OB_CONTEXT],
    id: assertionUrl(cert.code),
    type: ["VerifiableCredential", "OpenBadgeCredential"],
    name: certificateTitle(cert),
    issuer: {
      id: `${CERTIFICATE_BASE_URL}/`,
      type: "Profile",
      name: "OmniCiv",
      url: `${CERTIFICATE_BASE_URL}/`,
      description: `OmniCiv — the verifiable civil-engineering platform. ${CERTIFICATE_DISCLAIMER}`,
    },
    validFrom: issued,
    credentialSubject: {
      // No DID infrastructure: the recipient is identified by their stable
      // internal id as a URN — never an email, which would publish it.
      id: `urn:uuid:${cert.userId}`,
      type: ["AchievementSubject"],
      name: cert.recipientName,
      achievement: {
        id: courseUrl(cert.courseSlug),
        type: ["Achievement"],
        name: cert.courseTitle,
        description:
          `Completed the ${cert.courseTitle} course on OmniCiv: passed the end-of-course test ` +
          `and completed every checkpoint on the worked calculations. ${CERTIFICATE_DISCLAIMER}`,
        criteria: {
          id: `${courseUrl(cert.courseSlug)}#criteria`,
          narrative:
            `To earn this record the learner passed the end-of-course test with ${cert.scorePct}% ` +
            `(pass mark ${cert.passPct}%) and completed every checkpoint in the course ` +
            `(${cert.checkpointsTotal} of ${cert.checkpointsTotal} checks).`,
        },
      },
    },
    credentialSchema: [{ ...OB_CREDENTIAL_SCHEMA }],
  };
  return {
    ...body,
    proof: {
      type: "OmniCivHostedProof",
      created: issued,
      verificationMethod: verificationUrl(cert.code),
      proofPurpose: "assertionMethod",
      contentHash: contentHashOf(body),
    },
  };
}

/** Recompute the content hash of a presented assertion (proof excluded) and
 *  compare it with the hash inside its proof block. Returns false for any
 *  malformed input — a copy that fails this check was altered. */
export function assertionContentIntact(assertion: unknown): boolean {
  if (typeof assertion !== "object" || assertion === null) return false;
  const a = assertion as Record<string, unknown>;
  const proof = a.proof as Record<string, unknown> | undefined;
  if (typeof proof?.contentHash !== "string") return false;
  const { proof: _proof, ...rest } = a;
  return contentHashOf(rest) === proof.contentHash;
}
