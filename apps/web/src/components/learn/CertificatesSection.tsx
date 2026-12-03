import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import {
  formatIssuedDate,
  masteryEvidence,
  trackMasteryEvidence,
  type CertificateRecord,
  type TrackCertificateRecord,
} from "@/lib/learn/certificates";

/**
 * CertificatesSection — the Learn hub's certificate list.
 *
 * - Track certificates: one row per discipline track, with the learner's
 *   progress (courses passed X of N) and the earned certificate when the
 *   track exam is passed. Links to the certificates hub for the full
 *   picture.
 * - Grandfathered course certificates: one row per issued certificate —
 *   the course, when it was issued, the mastery evidence, and the public
 *   verification link. Nothing is shown for courses not yet passed, and no
 *   new course certificates are issued — the track is the certificate now.
 * The section anchor is what the dashboard's "certificates" link points at.
 */
export function CertificatesSection({
  certificates,
  trackCertificates,
  trackProgress,
  bare = false,
}: {
  certificates: CertificateRecord[];
  trackCertificates: TrackCertificateRecord[];
  trackProgress: { slug: string; title: string; passed: number; total: number }[];
  /** Bare: no outer card, padding or anchor — for the rewards modal, which
   *  supplies its own panel. The Learn hub button wrapper keeps the
   *  `certificates` anchor on the page. */
  bare?: boolean;
}) {
  const total = certificates.length + trackCertificates.length;
  const earnedByTrack = new Map(trackCertificates.map((c) => [c.trackSlug, c]));
  return (
    <section id={bare ? undefined : "certificates"} className={bare ? "" : "card mb-6 scroll-mt-20 p-4 sm:p-5"}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="award" size={17} className="text-accent" /> Certificates
        </h2>
        <Chip variant={total > 0 ? "verified" : "neutral"}>
          {total} {total === 1 ? "earned" : "earned"}
        </Chip>
      </div>

      {/* Track certificates — the certificate now lives at the track. */}
      <ul className="mt-3 space-y-2">
        {trackProgress.map((t) => {
          const earned = earnedByTrack.get(t.slug);
          return (
            <li key={t.slug}>
              <Link
                href={`/certificates/${t.slug}` as Route}
                className="card card-hover flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {earned
                      ? `${trackMasteryEvidence(earned)} · Issued ${formatIssuedDate(earned.issuedAt)}`
                      : `${t.passed} of ${t.total} courses passed — pass them all, then the track exam at 70%.`}
                  </p>
                </div>
                <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary sm:mt-0">
                  {earned ? "Earned — verify" : "View track"} <Icon name="external" size={13} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm">
        <Link href="/certificates" className="font-medium text-primary hover:underline">
          Certificates hub →
        </Link>{" "}
        <span className="text-xs text-muted">every track, its path and your progress, in one place.</span>
      </p>

      {certificates.length > 0 ? (
        <>
          <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-faint">
            Earlier course certificates
          </h3>
          <ul className="mt-2 space-y-2">
            {certificates.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/c/${c.code}` as Route}
                  className="card card-hover flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{c.courseTitle}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {masteryEvidence(c)} · Issued {formatIssuedDate(c.issuedAt)}
                    </p>
                  </div>
                  <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary sm:mt-0">
                    Verify <Icon name="external" size={13} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : total === 0 ? (
        <p className="mt-3 text-sm text-muted">
          No certificates yet. Complete a track — pass every course test, then the track exam at
          70% or better — and its certificate appears here, with a verification link you can share.
        </p>
      ) : null}
      <p className="mt-3 text-xs text-faint">
        Certificates record an accomplishment on OmniCiv. OmniCiv is not an accredited institution,
        and a certificate is not a professional qualification, licence or accreditation.
      </p>
    </section>
  );
}
