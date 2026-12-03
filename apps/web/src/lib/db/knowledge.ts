import "server-only";
import { getDbContext } from "@/lib/db/context";
import { guardNullResult } from "@/lib/db/null-guard";
import type { Tables } from "@/lib/db/database.types";
import { DOMAINS } from "@/lib/data/methods";
import { REFERENCE_FAMILIES, REFERENCE_KINDS, type ReferenceKind } from "@/lib/data/references";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { slugify } from "@/lib/knowledge-slug";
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
  slug: string;
  title: string;
  family: string;
  domain: string;
  domainName: string;
  kind: ReferenceKind;
  kindLabel: string;
  publisher?: string;
  year?: number;
  region?: string;
  sourceUrl?: string;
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
    slug: r.slug ?? slugify(r.code),
    title: r.title ?? r.code,
    family: r.family,
    domain: r.domain ?? "general",
    domainName: domainName(r.domain ?? "general"),
    kind,
    kindLabel: REFERENCE_KINDS[kind] ?? "Reference",
    publisher: r.publisher ?? undefined,
    year: r.edition_year ?? undefined,
    region: r.region ?? undefined,
    sourceUrl: r.source_url ?? undefined,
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

// ── Single-document detail ───────────────────────────────────────────────────
// Everything on a Knowledge detail page is assembled here from real rows: the
// citation itself, the methods that cite it (method_catalog.standards @> [code]),
// the lessons tied to it (lessons.standard_id), the formulas grounded in it
// (formulas.standard_id, with their engine LaTeX), and its siblings (same family
// or department). No clause text is stored yet, so the page links out to the
// real source instead of fabricating document body — see referenceSourceLinks.

export type DetailMethod = {
  id: string;
  name: string;
  abbrev?: string;
  status: string;
  href?: string;
  category?: string;
  summary?: string;
};

export type DetailLesson = {
  id: string;
  title: string;
  minutes?: number;
  courseTitle?: string;
  href?: string;
};

export type DetailFormula = {
  id: string;
  name: string;
  latex?: string;
  moduleKey?: string;
  moduleName?: string;
  notes?: string;
};

export type DetailRelated = {
  code: string;
  slug: string;
  title: string;
  family: string;
  kind: ReferenceKind;
  kindLabel: string;
};

export type StandardDetail = {
  entry: LibraryEntry;
  methods: DetailMethod[];
  liveMethodCount: number;
  lessons: DetailLesson[];
  formulas: DetailFormula[];
  related: DetailRelated[];
};

export async function fetchStandardDetail(slug: string): Promise<StandardDetail | null> {
  const { db } = await getDbContext();

  // Resolve the standard by slug; fall back to a client-side slug match for any
  // row that predates the slug backfill.
  let row: Tables<"standards"> | null = null;
  const bySlug = await db.from("standards").select("*").eq("slug", slug).limit(1).maybeSingle();
  if (bySlug.error) throw new Error(`fetchStandardDetail: ${bySlug.error.message}`);
  row = bySlug.data;
  if (!row) {
    const all = await db.from("standards").select("*");
    if (all.error) throw new Error(`fetchStandardDetail: ${all.error.message}`);
    row = (all.data ?? []).find((r) => (r.slug ?? slugify(r.code)) === slug) ?? null;
  }
  // Zero rows after both lookups: 404 only under a valid session — see
  // the guard (lib/db/null-guard.ts).
  if (!row) await guardNullResult();
  if (!row) return null;

  const entry = toEntry(row);
  const { code, id, family, domain } = row;

  // Fan out the dependent reads — they're independent, so run them together.
  const [methodsRes, lessonsRes, formulasRes, famRes, domRes] = await Promise.all([
    db
      .from("method_catalog")
      .select("id,name,abbrev,status,href,category,summary,sort_order")
      .contains("standards", [code])
      .order("sort_order"),
    db.from("lessons").select("id,title,slug,minutes,path_id").eq("standard_id", id).order("order"),
    db.from("formulas").select("id,name,latex,module_key,notes").eq("standard_id", id).order("id"),
    db.from("standards").select("code,slug,title,family,kind").eq("family", family).neq("id", id).order("sort_order"),
    domain
      ? db.from("standards").select("code,slug,title,family,kind").eq("domain", domain).neq("id", id).order("sort_order")
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (methodsRes.error) throw new Error(`fetchStandardDetail(methods): ${methodsRes.error.message}`);
  if (lessonsRes.error) throw new Error(`fetchStandardDetail(lessons): ${lessonsRes.error.message}`);
  if (formulasRes.error) throw new Error(`fetchStandardDetail(formulas): ${formulasRes.error.message}`);
  if (famRes.error) throw new Error(`fetchStandardDetail(related): ${famRes.error.message}`);
  if (domRes.error) throw new Error(`fetchStandardDetail(related): ${domRes.error.message}`);

  // Methods: live ones first (they're runnable), then by catalogue order.
  const methods: DetailMethod[] = (methodsRes.data ?? [])
    .map((m) => ({
      id: m.id,
      name: m.name,
      abbrev: m.abbrev ?? undefined,
      status: m.status,
      href: m.href ?? undefined,
      category: m.category ?? undefined,
      summary: m.summary ?? undefined,
    }))
    .sort((a, b) => Number(b.status === "live") - Number(a.status === "live"));
  const liveMethodCount = methods.filter((m) => m.status === "live").length;

  // Lessons: resolve each lesson's course (learning path) for a real deep link.
  const lessonRows = lessonsRes.data ?? [];
  const pathIds = [...new Set(lessonRows.map((l) => l.path_id).filter((p): p is string => !!p))];
  const pathMap = new Map<string, { slug: string | null; title: string }>();
  if (pathIds.length) {
    const paths = await db.from("learning_paths").select("id,slug,title").in("id", pathIds);
    if (paths.error) throw new Error(`fetchStandardDetail(paths): ${paths.error.message}`);
    for (const p of paths.data ?? []) pathMap.set(p.id, { slug: p.slug, title: p.title });
  }
  const lessons: DetailLesson[] = lessonRows.map((l) => {
    const course = l.path_id ? pathMap.get(l.path_id) : undefined;
    // Lesson slugs are stored namespaced ("course:lesson") but the reader route
    // keys off the bare per-course id, so strip the "<course>:" prefix here —
    // otherwise the deep link 404s.
    const publicId =
      course?.slug && l.slug?.startsWith(`${course.slug}:`)
        ? l.slug.slice(course.slug.length + 1)
        : l.slug;
    const href = course?.slug && publicId ? `/learn/${course.slug}/lessons/${publicId}` : undefined;
    return {
      id: l.id,
      title: l.title,
      minutes: l.minutes ?? undefined,
      courseTitle: course?.title,
      href,
    };
  });

  const formulas: DetailFormula[] = (formulasRes.data ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    latex: f.latex ?? undefined,
    moduleKey: f.module_key ?? undefined,
    moduleName: f.module_key ? MODULE_NAMES[f.module_key] : undefined,
    notes: f.notes ?? undefined,
  }));

  // Related: same family first, then same department, de-duplicated, self excluded.
  const relatedMap = new Map<string, DetailRelated>();
  for (const r of [...(famRes.data ?? []), ...(domRes.data ?? [])]) {
    if (r.code === code || relatedMap.has(r.code)) continue;
    const kind = (r.kind ?? "standard") as ReferenceKind;
    relatedMap.set(r.code, {
      code: r.code,
      slug: r.slug ?? slugify(r.code),
      title: r.title ?? r.code,
      family: r.family,
      kind,
      kindLabel: REFERENCE_KINDS[kind] ?? "Reference",
    });
  }
  const related = [...relatedMap.values()].slice(0, 8);

  return { entry, methods, liveMethodCount, lessons, formulas, related };
}
