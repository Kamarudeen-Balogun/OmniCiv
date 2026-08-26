import { PageHeader } from "@/components/layout/PageHeader";
import { GuidesShelf } from "@/components/knowledge/GuidesShelf";
import { ReferenceLibrary } from "@/components/knowledge/ReferenceLibrary";
import { fetchReferenceLibrary } from "@/lib/db/knowledge";

// The archive is read live from the `standards` table, so it grows by INSERT
// (seed or, later, ingestion) rather than a code change.
export const dynamic = "force-dynamic";

/**
 * Knowledge — the platform's reading room. It opens with **OmniCiv Guides**:
 * original, on-site chapters that read like a textbook, each grounded in a live
 * verified method. Below sits the **reference archive** — the browsable library
 * of real standards, codes, design manuals and textbooks that grounds the
 * platform, organised by department and family. The split is honest: guides are
 * content we author and host; the archive shows real bibliographic sources and
 * links out to them (we never reproduce copyrighted text), with clause-level
 * answers clearly labelled as activating only once documents are ingested.
 */
export default async function KnowledgePage() {
  const library = await fetchReferenceLibrary();
  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="Knowledge"
        subtitle="Read OmniCiv's own guides — grounded, worked, hosted on-site — then dig into the full archive of standards, codes and textbooks the platform is built on."
      />
      <GuidesShelf />
      <ReferenceLibrary library={library} />
    </>
  );
}
