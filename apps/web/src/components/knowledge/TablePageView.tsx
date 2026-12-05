import Link from "next/link";
import type { Route } from "next";
import type { TableGrid, TablePage } from "@/lib/data/tables";
import { Chip } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { TableBookmarkButton } from "@/components/knowledge/TableBookmarkButton";

/**
 * TablePage — one structured reference table.
 *
 * Mobile rule (Phase 2): a table never pushes the page sideways. Every grid
 * sits in its own `overflow-x-auto` container, so a wide table scrolls
 * INSIDE its card; the page itself never gains a horizontal scrollbar at
 * 390px. Grids with more than four columns also pin the first column, so
 * the row label stays visible while the values scroll.
 */
function GridTable({ grid }: { grid: TableGrid }) {
  const pinFirst = grid.columns.length > 4;
  return (
    <div className="card mb-4 overflow-hidden">
      {grid.caption ? (
        <p className="border-b border-border px-4 py-2.5 text-sm font-semibold">
          {grid.caption}
        </p>
      ) : null}
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label={`${grid.caption ?? "Table"} — scroll sideways for more columns`}
      >
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="bg-surface-2/60 text-left">
              {grid.columns.map((c, i) => (
                <th
                  key={i}
                  scope="col"
                  className={`whitespace-nowrap px-3 py-2 font-semibold text-muted ${
                    pinFirst && i === 0
                      ? "sticky left-0 bg-surface-2 shadow-[1px_0_0_var(--color-border)]"
                      : ""
                  }`}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((row, i) => (
              <tr key={i} className="border-t border-border">
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className={`whitespace-nowrap px-3 py-2 ${
                      j === 0 ? "font-medium" : "mono"
                    } ${
                      pinFirst && j === 0
                        ? "sticky left-0 bg-surface shadow-[1px_0_0_var(--color-border)]"
                        : ""
                    }`}
                  >
                    {cell === null ? "—" : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TablePageView({
  table,
  prev,
  next,
}: {
  table: TablePage;
  prev: TablePage | null;
  next: TablePage | null;
}) {
  return (
    <>
      <Link
        href="/knowledge/tables"
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
      >
        <Icon name="arrow-left" size={14} /> All tables
      </Link>

      <header className="fade-in mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Chip variant="citation" icon="table">
            {table.standard}
          </Chip>
          <Chip variant="neutral">{table.table}</Chip>
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">{table.title}</h1>
        {table.clause ? (
          <p className="mt-1 text-sm text-muted">{table.clause}</p>
        ) : null}
        <p className="mt-3 max-w-2xl text-[0.95rem] leading-relaxed text-muted">
          {table.intro}
        </p>
        <div className="mt-4 print:hidden">
          <TableBookmarkButton slug={table.slug} />
        </div>
      </header>

      {table.formula ? (
        <div
          className="mb-4 overflow-x-auto rounded-md border border-border bg-surface-2/60 px-3 py-2 [mask-image:linear-gradient(to_right,#000_80%,transparent_100%)]"
          tabIndex={0}
          role="region"
          aria-label="Formula — scroll sideways if the full expression does not fit"
        >
          <p className="mono whitespace-nowrap text-sm text-text">{table.formula}</p>
        </div>
      ) : null}

      {table.grids.map((grid, i) => (
        <GridTable key={i} grid={grid} />
      ))}

      {table.notes.length > 0 ? (
        <section className="card mb-5 p-4">
          <h2 className="text-sm font-semibold">How to read it</h2>
          <ul className="mt-2 space-y-1.5">
            {table.notes.map((n, i) => (
              <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-muted">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {table.usedBy.length > 0 ? (
        <section className="mb-5">
          <h2 className="mb-2 text-sm font-semibold">Used by these calculations</h2>
          <div className="flex flex-wrap gap-2">
            {table.usedBy.map((m) => (
              <span key={m} className="chip chip-neutral mono">
                {m}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      <section className="card mb-6 p-4">
        <h2 className="text-sm font-semibold">Get the full standard</h2>
        <p className="mt-1 text-sm text-muted">{table.source.note}</p>
        {table.source.links.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {table.source.links.map((l) => (
              <Link
                key={l.url}
                href={l.url as Route}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:border-primary/50 hover:text-primary"
              >
                {l.label} <Icon name="external" size={12} />
              </Link>
            ))}
          </div>
        ) : null}
        <p className="mt-3 border-t border-border pt-3 text-xs text-faint">
          OmniCiv shows the values its calculations use, with the clause
          citation. The standard&apos;s full text is copyrighted and lives
          with its publisher — follow the links above for it.
        </p>
      </section>

      <nav className="flex items-stretch justify-between gap-3" aria-label="More tables">
        {prev ? (
          <Link
            href={`/knowledge/tables/${prev.slug}` as Route}
            className="card min-w-0 flex-1 p-3 hover:border-primary/50"
          >
            <span className="block text-xs text-faint">Previous table</span>
            <span className="mt-0.5 block truncate text-sm font-medium">
              {prev.table} — {prev.title}
            </span>
          </Link>
        ) : (
          <span className="flex-1" aria-hidden />
        )}
        {next ? (
          <Link
            href={`/knowledge/tables/${next.slug}` as Route}
            className="card min-w-0 flex-1 p-3 text-right hover:border-primary/50"
          >
            <span className="block text-xs text-faint">Next table</span>
            <span className="mt-0.5 block truncate text-sm font-medium">
              {next.table} — {next.title}
            </span>
          </Link>
        ) : (
          <span className="flex-1" aria-hidden />
        )}
      </nav>
    </>
  );
}
