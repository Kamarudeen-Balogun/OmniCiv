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

/** The track's page on the certificates hub. */
export function trackCertificateUrl(trackSlug: string): string {
  return `${CERTIFICATE_BASE_URL}/certificates/${trackSlug}`;
}

/** One issued TRACK certificate, as the UI renders it. Like a course
 *  certificate, all fields are snapshots taken at issue time. */
export type TrackCertificateRecord = {
  id: string;
  userId: string;
  code: string;
  recipientName: string;
  trackTitle: string;
  trackSlug: string;
  examScorePct: number;
  courses: { slug: string; title: string }[];
  issuedAt: string;
  /** Track exam pass mark (a constant — the rule is the exam's own). */
  passPct: number;
};

export function trackCertificateTitle(cert: TrackCertificateRecord): string {
  return `Certificate of completion — ${cert.trackTitle}`;
}

/** The accomplishment statement for a track certificate, in plain words. */
export function trackCertificateStatement(cert: TrackCertificateRecord): string {
  const courseNames = cert.courses.map((c) => c.title).join(", ");
  return (
    `This records that ${cert.recipientName} completed the ${cert.trackTitle} track on OmniCiv, ` +
    `passing every course test in the track (${courseNames}) and the track exam with ${cert.examScorePct}%.`
  );
}

/** Short mastery evidence for a track certificate, for the verification page and the hub list. */
export function trackMasteryEvidence(cert: TrackCertificateRecord): string {
  return `Track exam ${cert.examScorePct}% (pass mark ${cert.passPct}%) · ${cert.courses.length} courses passed`;
}

export function certificateTitle(cert: CertificateRecord): string {
  return `Certificate of completion — ${cert.courseTitle}`;
}

/** The accomplishment statement, in plain words. Never a claim beyond it.
 *  A course with no checkpoints (checkpointsTotal 0) earns no "completed
 *  every checkpoint" clause at all — boasting about zero checks is a lie,
 *  so the statement names the test and the lessons only. */
export function certificateStatement(cert: CertificateRecord): string {
  const lessons = `${cert.lessonsTotal} ${cert.lessonsTotal === 1 ? "lesson" : "lessons"}`;
  if (cert.checkpointsTotal > 0) {
    return (
      `This records that ${cert.recipientName} completed ${cert.courseTitle} on OmniCiv, ` +
      `passing the end-of-course test with ${cert.scorePct}% and completing every checkpoint ` +
      `in the course (${cert.checkpointsTotal} of ${cert.checkpointsTotal} checks on the worked ` +
      `calculations, across ${lessons}).`
    );
  }
  return (
    `This records that ${cert.recipientName} completed ${cert.courseTitle} on OmniCiv, ` +
    `passing the end-of-course test with ${cert.scorePct}% and finishing all ${lessons} of the course.`
  );
}

/** The honesty line that goes on every certificate, in print and on screen. */
export const CERTIFICATE_DISCLAIMER =
  "This certificate records an accomplishment on OmniCiv. OmniCiv is not an accredited institution, and this certificate is not a professional qualification, licence or accreditation.";

/** Short mastery evidence, for the verification page and the hub list.
 *  The checkpoints segment is omitted entirely when the course has none —
 *  "0 of 0 checkpoints" claims a completion that never happened. */
export function masteryEvidence(cert: CertificateRecord): string {
  const checkpoints =
    cert.checkpointsTotal > 0
      ? ` · ${cert.checkpointsTotal} of ${cert.checkpointsTotal} checkpoints`
      : "";
  return `Test ${cert.scorePct}% (pass mark ${cert.passPct}%)${checkpoints} · ${cert.lessonsTotal} lessons`;
}

/** The "What was demonstrated" bullets for a course certificate, as plain
 *  strings — never JSX-interpolated prose, so no JSX whitespace rule can
 *  eat a space around a number. The checkpoints bullet is omitted entirely
 *  when the course has no checkpoints. */
export function certificateEvidenceLines(cert: CertificateRecord): string[] {
  const lines = [
    `Passed the end-of-course test with ${cert.scorePct}% (pass mark ${cert.passPct}%).`,
  ];
  if (cert.checkpointsTotal > 0) {
    lines.push(
      `Completed every checkpoint in the course — ${cert.checkpointsTotal} of ${cert.checkpointsTotal} checks on the worked calculations.`,
    );
  }
  lines.push(
    `Finished all ${cert.lessonsTotal} ${cert.lessonsTotal === 1 ? "lesson" : "lessons"} of the course, issued ${formatIssuedDate(cert.issuedAt)}.`,
  );
  return lines;
}

/** The "What was demonstrated" bullets for a track certificate, as plain
 *  strings — same whitespace-proof shape as certificateEvidenceLines. */
export function trackCertificateEvidenceLines(cert: TrackCertificateRecord): string[] {
  const courseNames = cert.courses.map((c) => c.title).join(", ");
  return [
    `Passed every course test in the ${cert.trackTitle} track — ${courseNames}.`,
    `Passed the track exam with ${cert.examScorePct}% (pass mark ${cert.passPct}%) — written answers were marked against the questions' marking guides, not engine-verified.`,
    `Issued ${formatIssuedDate(cert.issuedAt)}.`,
  ];
}

export function formatIssuedDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}
