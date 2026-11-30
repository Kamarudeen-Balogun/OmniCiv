/**
 * Learn step 4 — certificates: the shared shape and wording. Pure, no I/O,
 * safe to import from client components.
 *
 * A certificate is earned only when a course is PASSED under the mastery
 * rule (test at or above the pass mark AND every checkpoint complete — the
 * step-2 rule). Nothing else earns one, and a retake never takes one away:
 * the certificate records a past accomplishment, snapshotted at issue time.
 *
 * Wording is accomplishment-only by design. The certificate says what the
 * student actually did — completed the course, passed the test, finished
 * every check — and never "certified", "accredited" or "qualified": nobody
 * knows us yet and we are not certified, so the document says so plainly.
 */

/** The app's public base URL (same convention as the sign-out redirect). */
export const CERTIFICATE_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://omniciv-web.onrender.com";

/** One issued certificate, as the UI renders it. All fields are snapshots
 *  taken at issue time — the certificate never changes afterwards. */
export type CertificateRecord = {
  id: string;
  userId: string;
  code: string;
  recipientName: string;
  courseTitle: string;
  courseSlug: string;
  scorePct: number;
  checkpointsTotal: number;
  lessonsTotal: number;
  /** ISO timestamp of issue. */
  issuedAt: string;
  /** Pass mark of the course at read time (not snapshotted — the rule is
   *  the course's own, and the stored score is what was actually earned). */
  passPct: number;
};

/** Human verification page for a certificate. */
export function verificationUrl(code: string): string {
  return `${CERTIFICATE_BASE_URL}/c/${code}`;
}

/** Machine-readable Open Badges 3.0 assertion for a certificate. */
export function assertionUrl(code: string): string {
  return `${CERTIFICATE_BASE_URL}/c/${code}/assertion`;
}

/** The course's public page. */
export function courseUrl(courseSlug: string): string {
  return `${CERTIFICATE_BASE_URL}/learn/${courseSlug}`;
}

export function certificateTitle(cert: CertificateRecord): string {
  return `Certificate of completion — ${cert.courseTitle}`;
}

/** The accomplishment statement, in plain words. Never a claim beyond it. */
export function certificateStatement(cert: CertificateRecord): string {
  return (
    `This records that ${cert.recipientName} completed ${cert.courseTitle} on OmniCiv, ` +
    `passing the end-of-course test with ${cert.scorePct}% and completing every checkpoint ` +
    `in the course (${cert.checkpointsTotal} of ${cert.checkpointsTotal} checks on the worked ` +
    `calculations, across ${cert.lessonsTotal} ${cert.lessonsTotal === 1 ? "lesson" : "lessons"}).`
  );
}

/** The honesty line that goes on every certificate, in print and on screen. */
export const CERTIFICATE_DISCLAIMER =
  "This certificate records an accomplishment on OmniCiv. OmniCiv is not an accredited institution, and this certificate is not a professional qualification, licence or accreditation.";

/** Short mastery evidence, for the verification page and the hub list. */
export function masteryEvidence(cert: CertificateRecord): string {
  return `Test ${cert.scorePct}% (pass mark ${cert.passPct}%) · ${cert.checkpointsTotal} of ${cert.checkpointsTotal} checkpoints · ${cert.lessonsTotal} lessons`;
}

export function formatIssuedDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}
