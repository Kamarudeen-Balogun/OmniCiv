import { PageHeader } from "@/components/layout/PageHeader";
import { CourseCatalog } from "@/components/learn/CourseCatalog";
import { CertificatesSection } from "@/components/learn/CertificatesSection";
import { RewardsSummary } from "@/components/learn/RewardsSummary";
import { fetchCourseMetas } from "@/lib/db/courses";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import { fetchLearnSummary } from "@/lib/db/learn-rewards";
import { fetchCertificates } from "@/lib/db/certificates";

export const dynamic = "force-dynamic";

/**
 * Learn hub — the course catalog. Lessons are built on the same verified engine
 * the app uses for real work, so what you learn is exactly what you compute:
 * declare the nomenclature, derive with proper diagrams, then get tested.
 */
export default async function LearnPage() {
  const [courses, progressMap, rewards, certificates] = await Promise.all([
    fetchCourseMetas(),
    fetchCourseProgressMap(),
    fetchLearnSummary(),
    fetchCertificates(),
  ]);
  return (
    <>
      <PageHeader
        eyebrow="Learn & reference"
        title="Learn mode"
        subtitle="Follow the NUC BMAS B.Eng path — 100 level foundations to 500 level design — in interactive courses built on the very same verified engine you use for real work. Learn the concept, see the live worked calculation, then take the test to earn your points."
      />
      <RewardsSummary summary={rewards} />
      <CertificatesSection certificates={certificates} />
      <CourseCatalog courses={courses} progressMap={progressMap} />
    </>
  );
}
