import { PageHeader } from "@/components/layout/PageHeader";
import { MethodsCatalog } from "@/components/methods/MethodsCatalog";
import { METHODS, CATALOG_STATS } from "@/lib/data/methods";

/**
 * Methods & tests catalog — the browsable hub of everything OmniCiv covers,
 * across all seven civil-engineering departments. Deliberately broad: each
 * department carries many methods, not one. Live methods run in the verified
 * engine and show their full working; planned methods are the honest roadmap,
 * clearly labelled so scope is visible without ever faking a result.
 */
export default function MethodsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Analyze"
        title="Methods & tests"
        subtitle="Every standard test and analysis across geotechnical, structural, hydraulics, transportation, materials, surveying and environmental engineering — searchable and organised by department. Run the live ones now; the rest are the roadmap."
      />
      <MethodsCatalog methods={METHODS} stats={CATALOG_STATS} />
    </>
  );
}
