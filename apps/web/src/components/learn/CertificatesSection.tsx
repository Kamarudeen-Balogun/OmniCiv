import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import {
  formatIssuedDate,
  masteryEvidence,
  type CertificateRecord,
} from "@/lib/learn/certificates";

/**
 * CertificatesSection — the Learn hub's certificate list. One row per
 * issued certificate: the course, when it was issued, the mastery evidence,
 * and the public verification link. Nothing is shown for courses not yet
 * passed — a certificate is earned by passing, and the empty state says so
 * plainly. The section anchor is what the dashboard's "certificates" link
 * points at.
 */
export function CertificatesSection({ certificates }: { certificates: CertificateRecord[] }) {
  return (
    <section id="certificates" className="card mb-6 scroll-mt-20 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="award" size={17} className="text-accent" /> Certificates
        </h2>
        <Chip variant={certificates.length > 0 ? "verified" : "neutral"}>
          {certificates.length} {certificates.length === 1 ? "earned" : "earned"}
        </Chip>
      </div>
      {certificates.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          No certificates yet. Pass a course — test at or above the pass mark with every checkpoint
          done — and its certificate appears here, with a verification link you can share.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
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
      )}
      <p className="mt-3 text-xs text-faint">
        Certificates record an accomplishment on OmniCiv. OmniCiv is not an accredited institution,
        and a certificate is not a professional qualification, licence or accreditation.
      </p>
    </section>
  );
}
