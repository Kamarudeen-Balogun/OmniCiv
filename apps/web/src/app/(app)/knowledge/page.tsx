import { PageHeader } from "@/components/layout/PageHeader";
import { ReferenceLibrary } from "@/components/knowledge/ReferenceLibrary";
import { fetchReferenceLibrary } from "@/lib/db/knowledge";

// The archive is read live from the `standards` table, so it grows by INSERT
// (seed or, later, ingestion) rather than a code change.
export const dynamic = "force-dynamic";

/**
 * Knowledge archive — the browsable library of standards, codes, design manuals
 * and textbooks that grounds the platform, organised by department and family.
 * Deliberately broad (many books across many categories), and honest: it shows
 * real bibliographic sources, and the plain-language grounded-answer feature is
 * clearly labelled as activating once documents are ingested — never faked.
 */
export default async function KnowledgePage() {
  const library = await fetchReferenceLibrary();
  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="Knowledge archive"
        subtitle="The standards, codes, design manuals and textbooks OmniCiv is built on — across every department, catalogued by standards family and searchable in one place."
      />
      <ReferenceLibrary library={library} />
    </>
  );
}
