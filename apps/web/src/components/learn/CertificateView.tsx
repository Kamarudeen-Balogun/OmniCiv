import { Icon } from "@/components/ui/Icon";
import {
  CERTIFICATE_DISCLAIMER,
  certificateStatement,
  formatIssuedDate,
  trackCertificateStatement,
  type CertificateRecord,
  type TrackCertificateRecord,
} from "@/lib/learn/certificates";

/**
 * CertificateView — the certificate itself, as the site renders it: a
 * bordered, landscape-style card with the OmniCiv wordmark, the earner's
 * name, the accomplishment statement, the mastery evidence and the
 * verification code. Accomplishment-only wording, and the disclaimer is
 * printed on the document — never "certified" or "accredited".
 *
 * Server component: the same markup serves the owner's course page and the
 * public verification page. The PDF download (print window) lives in
 * CertificateCard / the verification page's client buttons.
 *
 * Renders both kinds: a course certificate (test score / checkpoints /
 * lessons) and a track certificate (exam score / courses / pass mark).
 */
export function CertificateView({ cert }: { cert: CertificateRecord | TrackCertificateRecord }) {
  const isTrack = "trackSlug" in cert;
  const stats = isTrack
    ? [
        { value: `${cert.examScorePct}%`, label: "Exam score" },
        { value: String(cert.courses.length), label: "Courses" },
        { value: `${cert.passPct}%`, label: "Pass mark" },
        { value: formatIssuedDate(cert.issuedAt), label: "Issued" },
      ]
    : [
        { value: `${cert.scorePct}%`, label: "Test score" },
        { value: `${cert.checkpointsTotal} / ${cert.checkpointsTotal}`, label: "Checkpoints" },
        { value: String(cert.lessonsTotal), label: "Lessons" },
        { value: formatIssuedDate(cert.issuedAt), label: "Issued" },
      ];
  return (
    <div className="overflow-hidden rounded-xl border-2 border-double border-accent/70 bg-surface">
      <div className="border-b border-border px-5 pb-4 pt-5 sm:px-8">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-base font-bold tracking-wide text-accent">OmniCiv</span>
          <span className="hidden text-xs text-faint sm:block">Verified engineering · Learn by doing</span>
        </div>
        <div className="mt-3 h-0.5 bg-accent/70" />
        <h1 className="mt-5 text-center font-serif text-2xl font-semibold tracking-wide sm:text-3xl">
          Certificate of Completion
        </h1>
        <p className="mt-2 text-center text-sm text-muted">This records that</p>
        <p className="mt-2 text-center font-serif text-2xl font-bold sm:text-3xl">{cert.recipientName}</p>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-muted">
          {isTrack ? trackCertificateStatement(cert) : certificateStatement(cert)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-surface px-3 py-4 text-center">
            <p className="mono text-lg font-semibold tracking-tight">{s.value}</p>
            <p className="mt-0.5 text-[0.7rem] font-medium uppercase tracking-wider text-faint">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="border-t border-border px-5 py-4 sm:px-8">
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
          <Icon name="shield" size={14} className="mt-0.5 shrink-0 text-accent" />
          {CERTIFICATE_DISCLAIMER}
        </p>
        <p className="mt-2 text-center text-xs text-faint">
          Verification code: <span className="mono text-muted">{cert.code}</span>
        </p>
      </div>
    </div>
  );
}
