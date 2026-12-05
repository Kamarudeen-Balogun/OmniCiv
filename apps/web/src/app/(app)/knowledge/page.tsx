import { PageHeader } from "@/components/layout/PageHeader";
import { ReferenceLibrary, type GuideCardData } from "@/components/knowledge/ReferenceLibrary";
import { fetchReferenceLibrary } from "@/lib/db/knowledge";
import { GUIDES } from "@/lib/data/guides";
import { TABLES } from "@/lib/data/tables";
import { DOMAINS } from "@/lib/data/methods";
import type { IconName } from "@/components/ui/Icon";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

// The archive is read live from the `standards` table, so it grows by INSERT
// (seed or, later, ingestion) rather than a code change.
export const dynamic = "force-dynamic";

/**
 * Knowledge — the platform's reading room, one unified browsable library.
 * OmniCiv's own Guides (original, worked, on-site chapters, each grounded in a
 * live method) are folded in as first-class, *prioritised* entries alongside the
 * real standards, codes, design manuals and textbooks the platform cites —
 * searched and filtered together, not paraded as a separate shelf on top. Honest
 * by design: guides are content we author and host; reference entries show real
 * bibliographic sources and link out (we never reproduce copyrighted text), and
 * clause-level answers are labelled as activating only once documents are ingested.
 */
export default async function KnowledgePage() {
  const library = await fetchReferenceLibrary();

  // Fold OmniCiv Guides into the same browse surface. A light projection (no
  // heavy article `blocks`) mapped to the archive's department names, so guides
  // and sources land in the very same sections and search.
  const guides: GuideCardData[] = GUIDES.map((g) => {
    const dmeta = DOMAINS.find((d) => d.key === g.domain);
    return {
      slug: g.slug,
      title: g.title,
      domain: g.domain,
      domainName: dmeta?.name ?? g.domain,
      domainIcon: (dmeta?.icon ?? "book") as IconName,
      summary: g.summary,
      minutes: g.minutes,
      icon: (g.icon ?? "book") as IconName,
      grounded: g.status === "grounded",
    };
  });

  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="Knowledge"
        subtitle="Search the standards, codes, textbooks and OmniCiv guides the platform is built on — open any source for its citation and every method, lesson and formula that uses it."
      />
      <ReferenceLibrary library={library} guides={guides} />
      {/* ── Structured tables — the values the calculations cite ──────── */}
      <section className="card fade-in mt-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
              <Icon name="table" size={18} />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight">Tables</h2>
              <p className="mt-0.5 max-w-xl text-sm leading-relaxed text-muted">
                {TABLES.length} structured tables the calculations cite — bar
                areas, minimum steel, shear, cover and fire resistance among
                them — with the values the engine actually uses and the clause
                citation. Calculation steps link straight here.
              </p>
            </div>
          </div>
          <Link
            href="/knowledge/tables"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-fg hover:opacity-90"
          >
            Browse tables <Icon name="arrow-right" size={14} />
          </Link>
        </div>
      </section>
    </>
  );
}
