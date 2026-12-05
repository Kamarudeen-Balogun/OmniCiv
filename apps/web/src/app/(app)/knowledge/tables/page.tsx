import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { TABLES } from "@/lib/data/tables";

export const metadata: Metadata = {
  title: "OmniCiv Tables",
  description:
    "Every table and figure the calculations cite, as structured pages — the values the engine actually uses, with the clause citation and a link out to the official source for the full text.",
};

/**
 * `/knowledge/tables` — the index of every structured table page, grouped
 * by standard. Fully static (typed data). The calculation steps, lesson
 * prose and chat answers link here whenever they mention a table.
 */
const STANDARD_NAMES: Record<string, string> = {
  bs8110: "BS 8110-1:1997 — Structural use of concrete",
  bs4449: "BS 4449 — Steel for the reinforcement of concrete",
  ec2: "BS EN 1992-1-1 — Eurocode 2",
  aci318: "ACI 318-19 — Building Code Requirements for Structural Concrete",
  bs5950: "BS 5950-1:2000 — Structural use of steelwork in building",
  ec3: "BS EN 1993 — Eurocode 3: Design of steel structures",
  aisc: "AISC 360 — Specification for Structural Steel Buildings",
  asce7: "ASCE 7-10 — Minimum Design Loads and Associated Criteria",
  en1991: "BS EN 1991-1-4 — Eurocode 1: Wind actions",
  en1998: "BS EN 1998-1 — Eurocode 8: Design of structures for earthquake resistance",
  en1990: "BS EN 1990 — Eurocode: Basis of structural design",
  aashto: "AASHTO Green Book — A Policy on Geometric Design of Highways and Streets",
  istructe: "IStructE Manual — Manual for the design of reinforced concrete building structures",
  charts: "Charts and non-code tables",
};

export default function TablesIndexPage() {
  const groups = new Map<string, typeof TABLES>();
  for (const t of TABLES) {
    const list = groups.get(t.standardKey) ?? [];
    list.push(t);
    groups.set(t.standardKey, list);
  }

  return (
    <>
      <Link
        href="/knowledge"
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
      >
        <Icon name="arrow-left" size={14} /> Knowledge
      </Link>
      <PageHeader
        eyebrow="Reference tables"
        title="Tables"
        subtitle="Every table and figure the calculations cite, as structured pages — the values the engine actually uses, with the clause citation and a link out to the official source. The standards' full text is copyrighted and lives with the publisher; we never reproduce it wholesale."
      />
      {[...groups.entries()].map(([key, tables]) => (
        <section key={key} className="mb-8">
          <h2 className="mb-3 text-base font-semibold tracking-tight">
            {STANDARD_NAMES[key] ?? key}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {tables.map((t) => (
              <Link
                key={t.slug}
                href={`/knowledge/tables/${t.slug}` as Route}
                className="card p-4 hover:border-primary/50"
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Icon name="table" size={15} className="shrink-0 text-primary" />
                  <span className="min-w-0 truncate">
                    {t.table} — {t.title}
                  </span>
                </span>
                <span className="mt-1.5 line-clamp-2 block text-sm leading-relaxed text-muted">
                  {t.intro}
                </span>
                <span className="mt-2 block text-xs text-faint">{t.clause}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
