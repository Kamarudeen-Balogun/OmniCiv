import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { CertificateView } from "@/components/learn/CertificateView";
import { VerifyActions } from "@/components/learn/VerifyActions";
import { fetchCertificateByCode } from "@/lib/db/certificates";
import { fetchTrackCertificateByCode } from "@/lib/db/track-certificates";
import {
  buildAssertion,
  buildTrackAssertion,
  assertionContentIntact,
} from "@/lib/learn/assertion";
import {
  assertionUrl,
  formatIssuedDate,
  masteryEvidence,
  trackMasteryEvidence,
} from "@/lib/learn/certificates";

/**
 * Public certificate verification at /c/<code>.
 *
 * This route sits OUTSIDE the (app) group, so it renders on the bare root
 * layout with NO app shell — a clean document anyone opens without a login.
 * The unguessable verification code is the whole authorization: middleware
 * lets /c/ through, and `fetchCertificateByCode` resolves the certificate
 * via the service-role client with no workspace scoping. An unknown or
 * malformed code 404s.
 *
 * The page shows the certificate itself, the mastery evidence behind it,
 * and how to check it: the Open Badges 3.0 assertion (rebuilt from the
 * hosted record on every visit — a copy that differs from it does not
 * verify) and its content hash, which binds the assertion to its content.
 */
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { code: string };
}): Promise<Metadata> {
  // A verification link is unguessable, not secret-forever — keep it out of
  // indexes all the same, so certificates are only found via their link.
  const base: Metadata = { robots: { index: false, follow: false } };
  const cert = await fetchCertificateByCode(params.code);
  if (cert) {
    return {
      ...base,
      title: `Certificate of completion — ${cert.courseTitle} · OmniCiv`,
      description: `${cert.recipientName} completed ${cert.courseTitle} on OmniCiv. Verify the certificate at its hosted record.`,
    };
  }
  const trackCert = await fetchTrackCertificateByCode(params.code);
  if (!trackCert) return { ...base, title: "Certificate — OmniCiv" };
  return {
    ...base,
    title: `Certificate of completion — ${trackCert.trackTitle} · OmniCiv`,
    description: `${trackCert.recipientName} completed the ${trackCert.trackTitle} track on OmniCiv. Verify the certificate at its hosted record.`,
  };
}

export default async function VerifyCertificatePage({ params }: { params: { code: string } }) {
  const cert = await fetchCertificateByCode(params.code);
  const trackCert = cert ? null : await fetchTrackCertificateByCode(params.code);
  if (!cert && !trackCert) notFound();

  const assertion = cert ? buildAssertion(cert) : buildTrackAssertion(trackCert!);
  const intact = assertionContentIntact(assertion);
  const code = cert ? cert.code : trackCert!.code;

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface" style={{ borderTopColor: "#0f766e", borderTopWidth: 3 }}>
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="text-lg font-bold tracking-wide text-accent">
            OmniCiv
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
            <Icon name="shield" size={13} /> Verified certificate
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-6">
        <CertificateView cert={cert ?? trackCert!} />
        <VerifyActions cert={cert ?? trackCert!} />

        {/* Mastery evidence — what the certificate actually rests on */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold">What was demonstrated</h2>
          <p className="mt-2 text-sm text-muted">
            {cert ? masteryEvidence(cert) : trackMasteryEvidence(trackCert!)}
          </p>
          {cert ? (
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
                Passed the end-of-course test with {cert.scorePct}% (pass mark {cert.passPct}%).
              </li>
              <li className="flex items-start gap-2">
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
                Completed every checkpoint in the course — {cert.checkpointsTotal} of{" "}
                {cert.checkpointsTotal} checks on the worked calculations.
              </li>
              <li className="flex items-start gap-2">
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
                Finished all {cert.lessonsTotal} {cert.lessonsTotal === 1 ? "lesson" : "lessons"} of the
                course, issued {formatIssuedDate(cert.issuedAt)}.
              </li>
            </ul>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
                Passed every course test in the {trackCert!.trackTitle} track —{" "}
                {trackCert!.courses.map((c) => c.title).join(", ")}.
              </li>
              <li className="flex items-start gap-2">
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
                Passed the track exam with {trackCert!.examScorePct}% (pass mark {trackCert!.passPct}%)
                — written answers were marked against the questions&apos; marking guides, not
                engine-verified.
              </li>
              <li className="flex items-start gap-2">
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
                Issued {formatIssuedDate(trackCert!.issuedAt)}.
              </li>
            </ul>
          )}
        </div>

        {/* How to verify — the hosted record is the authority */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold">How to verify this certificate</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            This page is the verification. The Open Badges 3.0 assertion below is rebuilt from
            OmniCiv&apos;s hosted record on every visit — a copy that differs from the hosted
            record does not verify. The assertion carries a content hash (
            <span className="mono break-all text-xs">{assertion.proof.contentHash}</span>) that
            binds it to its content: recomputing SHA-256 over the assertion (without its proof
            block) gives the same hash{" "}
            {intact ? "— this copy is intact." : "— this copy does not match."} OmniCiv does not
            yet sign credentials with a cryptographic key; the hosted record is the authority.
          </p>
          <Link
            href={assertionUrl(code) as Route}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <Icon name="file-text" size={15} /> View the machine-readable assertion (JSON)
          </Link>
        </div>
      </main>
    </div>
  );
}
