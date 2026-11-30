import { PageHeader } from "@/components/layout/PageHeader";
import { MethodsCatalog } from "@/components/methods/MethodsCatalog";
import { fetchCatalog } from "@/lib/db/methods";
import { fetchMyPracticeCategory } from "@/lib/db/profile";

// Always read the catalog live from the DB (demo workspace or the signed-in
// user's), so the roadmap grows by INSERT rather than a code change.
export const dynamic = "force-dynamic";

/**
 * Methods & tests catalog — the browsable hub of everything OmniCiv covers,
 * across all seven civil-engineering departments. Deliberately broad: each
 * department carries many methods, not one. Live methods run in the verified
 * engine and show their full working; planned methods are the honest roadmap,
 * clearly labelled so scope is visible without ever faking a result.
 */
export default async function MethodsPage() {
  const [{ domains, methods, stats }, practiceCategory] = await Promise.all([
    fetchCatalog(),
    fetchMyPracticeCategory(),
  ]);
  return (
    <>
      <PageHeader
        eyebrow="Analyze"
        title="Methods & tests"
        subtitle="Every standard test and analysis across geotechnical, structural, hydraulics, transportation, materials, surveying and environmental engineering — searchable and organised by department. Run the live ones now; the rest are the roadmap."
      />
      <MethodsCatalog domains={domains} methods={methods} stats={stats} practiceCategory={practiceCategory} />
    </>
  );
}
