import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { CourseCatalog } from "@/components/learn/CourseCatalog";
import { CertificatesSection } from "@/components/learn/CertificatesSection";
import { RewardsSummary } from "@/components/learn/RewardsSummary";
import { Icon } from "@/components/ui/Icon";
import { fetchCourseMetas } from "@/lib/db/courses";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import { fetchLearnSummary } from "@/lib/db/learn-rewards";
import { fetchCertificates } from "@/lib/db/certificates";
import { fetchTrackCertificates } from "@/lib/db/track-certificates";
import { TRACKS } from "@/lib/data/learn";

export const dynamic = "force-dynamic";

/**
 * Learn hub — the course catalog. Lessons are built on the same verified engine
 * the app uses for real work, so what you learn is exactly what you compute:
 * declare the nomenclature, derive with proper diagrams, then get tested.
 */
export default async function LearnPage() {
  const [courses, progressMap, rewards, certificates, trackCertificates] = await Promise.all([
    fetchCourseMetas(),
    fetchCourseProgressMap(),
    fetchLearnSummary(),
    fetchCertificates(),
    fetchTrackCertificates(),
  ]);
  const trackProgress = TRACKS.map((t) => ({
    slug: t.slug,
    title: t.title,
    passed: t.courseIds.filter((id) => progressMap[id]?.passed).length,
    total: t.courseIds.length,
  }));
  return (
    <>
      <PageHeader
        eyebrow="Learn & reference"
        title="Learn mode"
        subtitle="Follow the NUC BMAS B.Eng path — 100 level foundations to 500 level design — in interactive courses built on the very same verified engine you use for real work. Learn the concept, see the live worked calculation, then take the test to earn your points."
      />
      <RewardsSummary summary={rewards} />
      <CertificatesSection
        certificates={certificates}
        trackCertificates={trackCertificates}
        trackProgress={trackProgress}
      />
      <Link
        href={"/classes" as Route}
        className="card card-hover mb-4 flex items-center gap-3 p-4"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Icon name="users" size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Learning with a class?</span>
          <span className="block truncate text-sm text-muted">
            Join with your lecturer&apos;s code, or run a class of your own — assignments and
            progress, in one place.
          </span>
        </span>
        <Icon name="arrow-right" size={16} className="shrink-0 text-faint" />
      </Link>
      <CourseCatalog courses={courses} progressMap={progressMap} />
    </>
  );
}
