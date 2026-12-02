"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { BatchReportExport, type BatchReportItem } from "@/components/compute/BatchReportExport";
import type { UnitPreferences } from "@/lib/units";
import type { ReportBranding } from "@/components/compute/report-doc";
import type { ReportStatus } from "@/lib/data/projects";

/** Light display row — the workspace reports list shape (from fetchWorkspaceReports). */
export type ReportListRow = {
  id: string; // report slug
  title: string;
  project: string;
  projectSlug: string;
  sections: number;
  standards: string[];
  status: ReportStatus;
  updated: string;
  /** Archived (hidden from the reports lists) — orthogonal to status. */
  archived?: boolean;
};

const keyOf = (projectSlug: string, reportSlug: string) => `${projectSlug}::${reportSlug}`;

/**
 * The workspace Reports list, made selectable so several reports can be exported
 * as ONE combined document. Every row still opens its report (via an explicit
 * "Open" link — the row is no longer a single link, so the checkbox is
 * independently clickable); a row with at least one verified section gets a
 * checkbox, and the toolbar's "Export selected" hands the chosen reports to
 * BatchReportExport.
 *
 * A report with nothing renderable (e.g. every section orphaned) has nothing to
 * export, so its checkbox is disabled with a note — honest about what can be
 * combined, never a control that silently does nothing.
 */
export function ReportsSelectList({
  rows,
  bundles,
  branding,
  unitPreferences = null,
}: {
  rows: ReportListRow[];
  bundles: BatchReportItem[];
  branding: ReportBranding;
  unitPreferences?: UnitPreferences | null;
}) {
  const bundleByKey = useMemo(() => {
    const m = new Map<string, BatchReportItem>();
    for (const b of bundles) m.set(keyOf(b.projectSlug, b.reportSlug), b);
    return m;
  }, [bundles]);

  const exportableKeys = useMemo(
    () => rows.map((r) => keyOf(r.projectSlug, r.id)).filter((k) => bundleByKey.has(k)),
    [rows, bundleByKey],
  );

  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Search + status filter (2026-12-01: the workspace list had neither —
  // the project list's Explorer has both). Selection follows the filter:
  // "select all" takes only the rows currently shown.
  const [query, setQuery] = useState("");
  // "Archived" is a separate filter: the default "All" shows only live
  // reports — an archived report is found by choosing Archived, never by
  // accident in the main list.
  const [status, setStatus] = useState<"all" | ReportStatus | "archived">("all");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (status === "archived") {
        if (!r.archived) return false;
      } else {
        if (r.archived) return false;
        if (status !== "all" && r.status !== status) return false;
      }
      if (!q) return true;
      return `${r.title} ${r.project} ${r.standards.join(" ")}`.toLowerCase().includes(q);
    });
  }, [rows, query, status]);
  const visibleExportableKeys = useMemo(
    () => filtered.map((r) => keyOf(r.projectSlug, r.id)).filter((k) => bundleByKey.has(k)),
    [filtered, bundleByKey],
  );

  const selectedBundles = useMemo(
    () => exportableKeys.filter((k) => selected.has(k)).map((k) => bundleByKey.get(k)!),
    [exportableKeys, selected, bundleByKey],
  );

  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const canExportAny = exportableKeys.length > 0;
  const canSelectVisible = visibleExportableKeys.length > 0;
  const allSelected = canSelectVisible && visibleExportableKeys.every((k) => selected.has(k));
  const selectAll = () =>
    setSelected(allSelected ? new Set() : new Set(visibleExportableKeys));

  return (
    <div className="space-y-3">
      {/* Search + status filter — same shape as the project lists' Explorer. */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1">
            <Icon
              name="search"
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reports…"
              className="input h-10 pl-9"
              aria-label="Search reports"
            />
          </div>
          <span className="ml-auto text-xs text-faint">
            <span className="mono">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "result" : "results"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "All"],
              ["Final", "Final"],
              ["In review", "In review"],
              ["Draft", "Draft"],
              ["archived", "Archived"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              className={status === value ? "chip chip-info" : "chip chip-neutral"}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Selection toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
        <div className="flex items-center gap-3 text-sm">
          <label
            className={`inline-flex items-center gap-2 ${canSelectVisible ? "cursor-pointer" : "opacity-50"}`}
          >
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={allSelected}
              disabled={!canSelectVisible}
              onChange={selectAll}
            />
            <span className="text-muted">
              {selected.size > 0 ? (
                <>
                  <span className="font-medium text-text">{selected.size}</span> selected
                </>
              ) : canExportAny ? (
                "Select reports to combine"
              ) : (
                "No reports with verified sections to export yet"
              )}
            </span>
          </label>
          {selected.size > 0 ? (
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="text-xs text-muted transition-colors hover:text-text"
            >
              Clear
            </button>
          ) : null}
        </div>
        <BatchReportExport reports={selectedBundles} branding={branding} unitPreferences={unitPreferences} />
      </div>

      {/* Rows — long workspaces scroll inside the list (~6 rows visible)
          instead of pushing the page ever longer. */}
      <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center justify-center gap-2 p-12 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-faint">
            <Icon name="search" size={20} />
          </span>
          <p className="text-sm text-muted">No reports match — try a different search or filter.</p>
        </div>
      ) : null}
      {filtered.map((r, i) => {
        const key = keyOf(r.projectSlug, r.id);
        const exportable = bundleByKey.has(key);
        const isSel = selected.has(key);
        return (
          <div
            key={r.id}
            className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center fade-in fade-in-${Math.min(
              i + 1,
              3,
            )} ${isSel ? "ring-1 ring-primary/40" : ""}`}
          >
            <label
              className={`flex items-center ${exportable ? "cursor-pointer" : "cursor-not-allowed"}`}
              title={exportable ? "Select for combined export" : "No verified sections to export"}
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary disabled:opacity-40"
                checked={isSel}
                disabled={!exportable}
                onChange={() => toggle(key)}
              />
            </label>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-info-soft text-info">
              <Icon name="reports" size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-medium">{r.title}</h2>
                <Chip
                  variant={r.status === "Final" ? "verified" : r.status === "In review" ? "info" : "assumption"}
                >
                  {r.status}
                </Chip>
                {r.archived ? <Chip variant="neutral">Archived</Chip> : null}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                {r.project ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="projects" size={13} className="text-faint" /> {r.project}
                  </span>
                ) : null}
                <span className="mono">
                  {r.sections} {r.sections === 1 ? "section" : "sections"}
                </span>
                {r.standards.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5">
                    <Icon name="book" size={13} className="text-faint" /> {s}
                  </span>
                ))}
                <span className="text-faint">Updated {r.updated}</span>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link
                href={`/projects/${r.projectSlug}/reports/${r.id}` as Route}
                className="btn btn-soft h-9"
              >
                <Icon name="external" size={15} /> Open
              </Link>
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}
