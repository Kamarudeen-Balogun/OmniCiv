import "server-only";
import { createHash } from "crypto";
import {
  CERTIFICATE_BASE_URL,
  CERTIFICATE_DISCLAIMER,
  assertionUrl,
  certificateTitle,
  courseUrl,
  trackCertificateTitle,
  trackCertificateUrl,
  verificationUrl,
  type CertificateRecord,
  type TrackCertificateRecord,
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

/** The full assertion for a stored certificate, proof included. Shared by
 *  course and track certificates — only the achievement (what was earned)
 *  and the criteria narrative differ. */
function buildAssertionBody(args: {
  code: string;
  userId: string;
  recipientName: string;
  issuedAt: string;
  name: string;
  achievementId: string;
  achievementName: string;
  achievementDescription: string;
  criteriaId: string;
  criteriaNarrative: string;
}): Omit<OpenBadgeAssertion, "proof"> {
  const issued = new Date(args.issuedAt).toISOString();
  return {
    "@context": [...OB_CONTEXT],
    id: assertionUrl(args.code),
    type: ["VerifiableCredential", "OpenBadgeCredential"],
    name: args.name,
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
      id: `urn:uuid:${args.userId}`,
      type: ["AchievementSubject"],
      name: args.recipientName,
      achievement: {
        id: args.achievementId,
        type: ["Achievement"],
        name: args.achievementName,
        description: args.achievementDescription,
        criteria: { id: args.criteriaId, narrative: args.criteriaNarrative },
      },
    },
    credentialSchema: [{ ...OB_CREDENTIAL_SCHEMA }],
  };
}

function withProof(
  body: Omit<OpenBadgeAssertion, "proof">,
  issuedAt: string,
  code: string,
): OpenBadgeAssertion {
  const issued = new Date(issuedAt).toISOString();
  return {
    ...body,
    proof: {
      type: "OmniCivHostedProof",
      created: issued,
      verificationMethod: verificationUrl(code),
      proofPurpose: "assertionMethod",
      contentHash: contentHashOf(body),
    },
  };
}

/** The full assertion for a stored course certificate, proof included. */
export function buildAssertion(cert: CertificateRecord): OpenBadgeAssertion {
  // A course with no checkpoints earns no checkpoints claim anywhere in
  // the assertion — neither the description nor the criteria narrative
  // may boast about zero checks.
  const checkpointsDescription =
    cert.checkpointsTotal > 0 ? " and completed every checkpoint on the worked calculations" : "";
  const checkpointsNarrative =
    cert.checkpointsTotal > 0
      ? ` and completed every checkpoint in the course (${cert.checkpointsTotal} of ${cert.checkpointsTotal} checks)`
      : "";
  const body = buildAssertionBody({
    code: cert.code,
    userId: cert.userId,
    recipientName: cert.recipientName,
    issuedAt: cert.issuedAt,
    name: certificateTitle(cert),
    achievementId: courseUrl(cert.courseSlug),
    achievementName: cert.courseTitle,
    achievementDescription:
      `Completed the ${cert.courseTitle} course on OmniCiv: passed the end-of-course test` +
      `${checkpointsDescription}. ${CERTIFICATE_DISCLAIMER}`,
    criteriaId: `${courseUrl(cert.courseSlug)}#criteria`,
    criteriaNarrative:
      `To earn this record the learner passed the end-of-course test with ${cert.scorePct}% ` +
      `(pass mark ${cert.passPct}%)${checkpointsNarrative}.`,
  });
  return withProof(body, cert.issuedAt, cert.code);
}

/** The full assertion for a stored TRACK certificate, proof included.
 *  Same Open Badges 3.0 shape and hosted-record verification as a course
 *  certificate; the achievement is the track, and the criteria name the
 *  track exam (the gate) and the courses in the track. */
export function buildTrackAssertion(cert: TrackCertificateRecord): OpenBadgeAssertion {
  const courseNames = cert.courses.map((c) => c.title).join(", ");
  const body = buildAssertionBody({
    code: cert.code,
    userId: cert.userId,
    recipientName: cert.recipientName,
    issuedAt: cert.issuedAt,
    name: trackCertificateTitle(cert),
    achievementId: trackCertificateUrl(cert.trackSlug),
    achievementName: cert.trackTitle,
    achievementDescription:
      `Completed the ${cert.trackTitle} track on OmniCiv: passed every course test in the track ` +
      `(${courseNames}) and the track exam. ${CERTIFICATE_DISCLAIMER}`,
    criteriaId: `${trackCertificateUrl(cert.trackSlug)}#criteria`,
    criteriaNarrative:
      `To earn this record the learner passed every course test in the ${cert.trackTitle} track ` +
      `(${courseNames}) and the track exam with ${cert.examScorePct}% (pass mark ${cert.passPct}%).`,
  });
  return withProof(body, cert.issuedAt, cert.code);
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
