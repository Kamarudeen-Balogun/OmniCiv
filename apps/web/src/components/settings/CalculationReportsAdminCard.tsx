"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { listCalculationReportsAction } from "@/app/(app)/settings/actions";
import { fmtNum } from "@/lib/compute/what-if";
import {
  REPORT_REASON_LABELS,
  REPORT_STATUSES,
  REPORT_STATUS_LABELS,
  type AdminReportsPage,
  type ReportStatus,
} from "@/lib/calculation-reports";

const STATUS_CHIP: Record<ReportStatus, "danger" | "info" | "verified"> = {
  open: "danger",
  investigating: "info",
  resolved: "verified",
};

/**
 * Calculation reports — the admin review surface (Settings, admin only).
 *
 * The list is paged (20 per page) with status chips that carry their
 * counts and a search that matches the analysis title, the module key or
 * the reporter's name — built to stay usable at ~100 reports a day on a
 * phone. Each row links to the report's review page, where the admin
 * re-runs the calculation against the engine and resolves it with a note
 * the reporter can read. Reports are never deleted — a resolved report
 * stays on the list as the record.
 */
export function CalculationReportsAdminCard({ initialPage }: { initialPage: AdminReportsPage }) {
  const [filter, setFilter] = useState<ReportStatus | "all">("all");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [live, setLive] = useState<AdminReportsPage>(initialPage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setLive(initialPage), [initialPage]);
  // The first render already has the server page — only fetch when the
  // admin actually changes a filter, the search or the page.
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    listCalculationReportsAction({ status: filter, search: appliedSearch, page })
      .then((res) => {
        if (!cancelled) setLive(res);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the reports.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filter, appliedSearch, page]);

  const counts = live.counts;
  const chips: { key: ReportStatus | "all"; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "open", label: "Open", count: counts.open },
    { key: "investigating", label: "Investigating", count: counts.investigating },
    { key: "resolved", label: "Resolved", count: counts.resolved },
  ];

  function applySearch() {
    setAppliedSearch(searchInput.trim());
    setPage(1);
  }

  function clearSearch() {
    setSearchInput("");
    setAppliedSearch("");
    setPage(1);
  }

  return (
    <section className="card">
      <header className="border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="alert-triangle" size={16} className="text-primary" /> Calculation reports
          {counts.open > 0 ? <Chip variant="danger">{counts.open} open</Chip> : null}
        </h2>
        <p className="mt-1 text-xs text-muted">
          Users flag calculations they think are wrong. Each report keeps the exact module,
          engine version and inputs, so it can be reproduced.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 px-4 py-3">
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            disabled={loading}
            onClick={() => {
              setFilter(c.key);
              setPage(1);
            }}
            className={`h-11 rounded-full border px-3 text-sm disabled:opacity-60 ${filter === c.key ? "border-primary bg-primary/10 font-medium text-primary" : "border-border text-muted"}`}
            aria-pressed={filter === c.key}
          >
            {c.label} {c.count}
          </button>
        ))}
      </div>

      <form
        className="flex gap-2 px-4 pb-3"
        onSubmit={(e) => {
          e.preventDefault();
          applySearch();
        }}
      >
        <label className="sr-only" htmlFor="admin-reports-search">
          Search reports
        </label>
        <input
          id="admin-reports-search"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          disabled={loading}
          placeholder="Search reports…"
          className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-sm placeholder:truncate disabled:opacity-60"
        />
        <button type="submit" disabled={loading} className="btn btn-primary h-11 px-4 text-sm disabled:opacity-60">
          {loading ? (
            <>
              <Icon name="activity" size={15} className="animate-spin" /> Searching…
            </>
          ) : (
            "Search"
          )}
        </button>
        {appliedSearch ? (
          <button
            type="button"
            onClick={clearSearch}
            disabled={loading}
            className="btn h-11 px-3 text-sm disabled:opacity-60"
          >
            Clear
          </button>
        ) : null}
      </form>

      {loading ? (
        <p className="px-4 pb-4 text-sm text-muted">Loading…</p>
      ) : error ? (
        <p className="px-4 pb-4 text-sm text-danger">{error}</p>
      ) : live.reports.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-muted">
          {appliedSearch
            ? `No reports match “${appliedSearch}”.`
            : filter === "all"
              ? "No calculation reports yet."
              : `No ${REPORT_STATUS_LABELS[filter].toLowerCase()} reports.`}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {live.reports.map((r) => {
            const link =
              r.projectSlug && r.analysisSlug
                ? `/projects/${r.projectSlug}/analyses/${r.analysisSlug}`
                : null;
            return (
              <li key={r.id} className="px-4 py-3">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Chip variant={STATUS_CHIP[r.status]}>{REPORT_STATUS_LABELS[r.status]}</Chip>
                  <span className="font-medium">{REPORT_REASON_LABELS[r.reason]}</span>
                  {r.resultLabel ? (
                    <span className="text-muted">
                      · {r.resultLabel}
                      {r.resultValue !== null
                        ? ` — ${fmtNum(r.resultValue)}${r.resultUnit ? ` ${r.resultUnit}` : ""}`
                        : ""}
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 text-sm">
                  {link ? (
                    <Link
                      href={link as Route}
                      className="inline-flex min-h-11 items-center font-medium break-words text-primary hover:underline"
                    >
                      {r.analysisTitle}
                    </Link>
                  ) : (
                    <span className="font-medium break-words">{r.analysisTitle}</span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  {r.reporterName ?? "A member"} ·{" "}
                  {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}{" "}
                  · {r.moduleKey}
                  {r.moduleVersion ? ` ${r.moduleVersion}` : ""}
                </p>
                <p className="mt-2">
                  <Link
                    href={`/settings/reports/${r.id}` as Route}
                    className="inline-flex h-11 min-w-11 items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary"
                  >
                    Review
                  </Link>
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
        <p className="text-xs text-muted">
          Page {live.page} of {live.totalPages} · {live.total} report{live.total === 1 ? "" : "s"}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={loading || live.page <= 1}
            className="btn h-11 px-4 text-sm disabled:opacity-60"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(live.totalPages, p + 1))}
            disabled={loading || live.page >= live.totalPages}
            className="btn h-11 px-4 text-sm disabled:opacity-60"
          >
            Next
          </button>
        </div>
      </div>

      <p className="px-4 pb-3 text-xs text-faint">
        Reports are never deleted — resolving one keeps it on the list as the record.
      </p>
    </section>
  );
}
