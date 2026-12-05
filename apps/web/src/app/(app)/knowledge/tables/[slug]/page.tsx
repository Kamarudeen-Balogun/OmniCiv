import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { TablePageView } from "@/components/knowledge/TablePageView";
import { TABLES, getTable } from "@/lib/data/tables";

/**
 * One structured reference table — fully static (typed data, no DB read),
 * generated at build time like the Guides. The values are the ones the
 * calculations actually use, with the clause citation and a link out to
 * the official source for the full text.
 */
export function generateStaticParams() {
  return TABLES.map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const table = getTable(params.slug);
  if (!table) return { title: "Table not found — OmniCiv" };
  return {
    title: `${table.standard} ${table.table} — ${table.title} — OmniCiv Tables`,
    description: table.intro,
  };
}

export default function TablePage({ params }: { params: { slug: string } }) {
  const table = getTable(params.slug);
  if (!table) notFound();

  const idx = TABLES.findIndex((t) => t.slug === table.slug);
  const prev = idx > 0 ? TABLES[idx - 1] : null;
  const next = idx >= 0 && idx < TABLES.length - 1 ? TABLES[idx + 1] : null;

  return <TablePageView table={table} prev={prev} next={next} />;
}
