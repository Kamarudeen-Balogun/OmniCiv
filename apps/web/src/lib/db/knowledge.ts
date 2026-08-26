import "server-only";
import { getDbContext } from "@/lib/db/context";
import type { Tables } from "@/lib/db/database.types";
import { DOMAINS } from "@/lib/data/methods";
import { REFERENCE_FAMILIES, REFERENCE_KINDS, type ReferenceKind } from "@/lib/data/references";
import type { IconName } from "@/components/ui/Icon";

/**
 * Live reads for the Knowledge archive — the browsable library of standards,
 * codes, design manuals and textbooks catalogued by family × domain. Sourced
 * from the `standards` table so the archive grows by INSERT, not a code edit.
 *
 * Honest scope: this returns bibliographic metadata only. No clause text or
 * embeddings are stored yet, so plain-language search / grounded answers are
 * marked as "activates once documents are ingested" rather than faked.
 */

export type LibraryEntry = {
  code: string;
  title: string;
  family: string;
  domain: string;
  domainName: string;
  kind: ReferenceKind;
  kindLabel: string;
  publisher?: string;
  year?: number;
  region?: string;
};

export type ReferenceLibrary = {
  entries: LibraryEntry[];
  families: string[];
  kinds: { key: ReferenceKind; label: string }[];
  domains: { key: string; name: string; icon: IconName }[];
  stats: { total: number; families: number; domains: number; standards: number; textbooks: number };
};

// Department metadata for grouping, plus a cross-cutting "general" bucket for
// basis-of-design documents that aren't tied to one department.
const DOMAIN_META: Record<string, { name: string; icon: IconName }> = {
  ...Object.fromEntries(DOMAINS.map((d) => [d.key, { name: d.name, icon: d.icon }])),
  general: { name: "General & basis of design", icon: "book" },
};

function domainName(key: string): string {
  return DOMAIN_META[key]?.name ?? "Other";
}

function toEntry(r: Tables<"standards">): LibraryEntry {
  const kind = (r.kind ?? "standard") as ReferenceKind;
  return {
    code: r.code,
    title: r.title ?? r.code,
    family: r.family,
    domain: r.domain ?? "general",
    domainName: domainName(r.domain ?? "general"),
    kind,
    kindLabel: REFERENCE_KINDS[kind] ?? "Reference",
    publisher: r.publisher ?? undefined,
    year: r.edition_year ?? undefined,
    region: r.region ?? undefined,
  };
}

export async function fetchReferenceLibrary(): Promise<ReferenceLibrary> {
  const { db } = await getDbContext();
  const { data, error } = await db.from("standards").select("*").order("sort_order");
  if (error) throw new Error(`fetchReferenceLibrary: ${error.message}`);
  const entries = (data ?? []).map(toEntry);

  // Present families/kinds/domains, kept in their canonical display order so the
  // filter chips read sensibly regardless of row insertion order.
  const familySet = new Set(entries.map((e) => e.family));
  const families = [
    ...REFERENCE_FAMILIES.filter((f) => familySet.has(f)),
    ...[...familySet].filter((f) => !REFERENCE_FAMILIES.includes(f as (typeof REFERENCE_FAMILIES)[number])).sort(),
  ];

  const kindSet = new Set(entries.map((e) => e.kind));
  const kindOrder: ReferenceKind[] = ["code", "standard", "manual", "guide", "textbook"];
  const kinds = kindOrder.filter((k) => kindSet.has(k)).map((k) => ({ key: k, label: REFERENCE_KINDS[k] }));

  const domainSet = new Set(entries.map((e) => e.domain));
  const domainOrder = [...DOMAINS.map((d) => d.key), "general"];
  const domains = domainOrder
    .filter((k) => domainSet.has(k))
    .map((k) => ({ key: k, name: domainName(k), icon: DOMAIN_META[k]?.icon ?? ("book" as IconName) }));

  return {
    entries,
    families,
    kinds,
    domains,
    stats: {
      total: entries.length,
      families: families.length,
      domains: domains.length,
      standards: entries.filter((e) => e.kind === "standard" || e.kind === "code").length,
      textbooks: entries.filter((e) => e.kind === "textbook").length,
    },
  };
}
