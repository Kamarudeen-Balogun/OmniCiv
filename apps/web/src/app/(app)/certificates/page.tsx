import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { AchievementsPdfButton } from "@/components/certificates/AchievementsPdfButton";
import type { AchievementsData } from "@/lib/achievements-pdf";
import { TRACKS } from "@/lib/data/learn";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import { fetchAllTrackAttempts } from "@/lib/db/track-exam";
import { fetchTrackCertificates } from "@/lib/db/track-certificates";
import { fetchCertificates } from "@/lib/db/certificates";
import {
  formatIssuedDate,
  masteryEvidence,
} from "@/lib/learn/certificates";

export const dynamic = "force-dynamic";

/**
 * Certificates hub — every certificate in one place.
 *
 * - One card per discipline track: the path (courses in order), the
 *   requirements (pass every course test, then the track exam at 70% or
 *   better), and the learner's progress (courses passed X of N, exam
 *   status, attempts left). Click a card for the track's detail page.
 * - Grandfathered course certificates (issued before certificates moved
 *   to tracks) stay visible below, with their verification links.
 *
 * Accomplishment-only wording throughout, with the "not accredited"
 * disclaimer — a certificate records work done on OmniCiv, nothing more.
 */
export default async function CertificatesHubPage() {
  const [progressMap, attempts, trackCerts, courseCerts] = await Promise.all([
    fetchCourseProgressMap(),
    fetchAllTrackAttempts(),
    fetchTrackCertificates(),
    fetchCertificates(),
  ]);
  const certByTrack = new Map(trackCerts.map((c) => [c.trackSlug, c]));
  const attemptsByTrack = new Map<string, typeof attempts>();
  for (const a of attempts) {
    const list = attemptsByTrack.get(a.trackSlug) ?? [];
    list.push(a);
    attemptsByTrack.set(a.trackSlug, list);
  }
  // One-page achievements PDF (shutdown re-run improvement, Fatima):
  // certificates + best scores, built from the same reads above.
  const trackBySlug = new Map(TRACKS.map((t) => [t.slug, t]));
  const achievements: AchievementsData = {
    trackCerts: trackCerts.map((c) => ({
      title: trackBySlug.get(c.trackSlug)?.title ?? c.trackSlug,
      detail: `Exam ${c.examScorePct}%`,
      date: formatIssuedDate(c.issuedAt),
    })),
    courseCerts: courseCerts.map((c) => ({
      title: c.courseTitle,
      detail: masteryEvidence(c),
      date: formatIssuedDate(c.issuedAt),
    })),
    bestScores: TRACKS.map((track) => {
      const trackAttempts = attemptsByTrack.get(track.slug) ?? [];
      const scored = trackAttempts.filter((a) => a.status !== "in_progress" && a.scorePct != null);
      const best = scored.length ? Math.max(...scored.map((a) => a.scorePct ?? 0)) : null;
      return {
        track: track.title,
        best: best != null ? `${best}%` : "No exam yet",
        attemptsLeft: Math.max(0, 3 - trackAttempts.length),
      };
    }),
  };

  return (
    <>
      <PageHeader
        eyebrow="Learn & reference"
        title="Certificates"
        subtitle="One certificate per completed discipline track: pass every course test in the track, then the track exam at 70% or better. Course certificates issued before the move to tracks stay valid and are listed below."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <AchievementsPdfButton data={achievements} />
        <p className="text-xs text-muted">
          One page for a CV — your certificates and best scores, with the not-accredited note on it.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {TRACKS.map((track) => {
          const passed = track.courseIds.filter((id) => progressMap[id]?.passed).length;
          const total = track.courseIds.length;
          const cert = certByTrack.get(track.slug);
          const trackAttempts = attemptsByTrack.get(track.slug) ?? [];
          const scored = trackAttempts.filter((a) => a.status !== "in_progress" && a.scorePct != null);
          const best = scored.length ? Math.max(...scored.map((a) => a.scorePct ?? 0)) : null;
          const attemptsLeft = Math.max(0, 3 - trackAttempts.length);
          const examReady = passed === total;
          return (
            <Link
              key={track.slug}
              href={`/certificates/${track.slug}` as Route}
              className="card card-hover p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
                    <Icon name="award" size={21} />
                  </span>
                  <div>
                    <h2 className="font-semibold">{track.title}</h2>
                    <p className="mt-0.5 text-sm text-muted">{track.blurb}</p>
                  </div>
                </div>
                {cert ? (
                  <span className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
                    Earned
                  </span>
                ) : null}
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>
                    {passed} of {total} courses passed
                  </span>
                  <span>{Math.round((passed / total) * 100)}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.round((passed / total) * 100)}%` }}
                  />
                </div>
              </div>
              <p className="mt-3 text-xs text-muted">
                {cert
                  ? `Certificate earned — exam ${cert.examScorePct}%, issued ${formatIssuedDate(cert.issuedAt)}.`
                  : examReady
                    ? best != null
                      ? `Exam unlocked — best so far ${best}% (pass 70%), ${attemptsLeft} ${attemptsLeft === 1 ? "attempt" : "attempts"} left.`
                      : `Exam unlocked — ${attemptsLeft} ${attemptsLeft === 1 ? "attempt" : "attempts"} left.`
                    : `Pass all ${total} course tests to unlock the exam.`}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="card mt-6 p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="award" size={17} className="text-accent" /> Earlier course certificates
        </h2>
        {courseCerts.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            No course certificates were issued before certificates moved to tracks. Course
            certificates are no longer issued — complete a track to earn one.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {courseCerts.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/c/${c.code}` as Route}
                  className="card card-hover flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="line-clamp-2 break-words text-sm font-medium">{c.courseTitle}</p>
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
          Certificates record an accomplishment on OmniCiv. OmniCiv is not an accredited
          institution, and a certificate is not a professional qualification, licence or
          accreditation.
        </p>
      </section>
    </>
  );
}
