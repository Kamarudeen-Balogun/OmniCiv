"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { Explorer, type FilterSpec, type SortSpec } from "@/components/ui/Explorer";
import {
  ValidateDatasetButton,
  type DatasetValidationOutcome,
} from "@/components/projects/ValidateDatasetButton";
import { DeleteDatasetButton } from "@/components/projects/DeleteDatasetButton";
import type { Dataset, Analysis, Report } from "@/lib/data/projects";
import { isSampleDataset } from "@/lib/data/sample-datasets";

const DATASET_STATUS_VARIANT = {
  Validated: "verified",
  Pending: "assumption",
  Failed: "danger",
} as const;
const ANALYSIS_STATUS_VARIANT = {
  Verified: "verified",
  Review: "danger",
  Draft: "assumption",
} as const;
const REPORT_STATUS_VARIANT = { Final: "verified", Draft: "assumption", "In review": "info" } as const;

const byRecent = <T extends { order: number }>(a: T, b: T) => b.order - a.order;
const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);

function Row({
  icon,
  title,
  sub,
  chip,
  when,
  action,
}: {
  icon: "table" | "beaker" | "reports";
  title: string;
  sub: React.ReactNode;
  chip: React.ReactNode;
  when: string;
  action?: React.ReactNode;
}) {
  // Mobile layout: the title owns the first line (icon + name + detail) and
  // the chips + actions wrap to a second line under it (pl-12 lines them up
  // with the title). A single line could never fit a name beside two chips
  // and three buttons at phone width — the buttons took the whole space and
  // the name showed nothing — so on small screens the actions live below,
  // and on sm+ the row is one line exactly as before.
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-muted">
        <Icon name={icon} size={17} />
      </span>
      <div className="min-w-0 flex-1">
        {/* title + sub wrap to two lines at phone width so the part that
            distinguishes one row from another (BH-03 vs BH-06, the two
            Manning runs) is always readable without opening the row. No
            break-words: it split names mid-word ("Sampl e",
            "consolidati on") — a long token clips with an ellipsis
            instead, and the full name is on the title attribute. */}
        <p className="line-clamp-2 text-sm font-medium leading-snug" title={title}>
          {title}
        </p>
        <p className="mono line-clamp-2 text-xs leading-relaxed text-faint">{sub}</p>
      </div>
      <span className="flex shrink-0 basis-full flex-wrap items-center gap-1.5 pl-12 sm:basis-auto sm:pl-0">
        {chip}
        {action}
      </span>
      <span className="hidden w-20 text-right text-xs text-faint sm:block">{when}</span>
    </div>
  );
}

/* ── Datasets ─────────────────────────────────────────────── */
export function DatasetsExplorer({ items, projectSlug }: { items: Dataset[]; projectSlug: string }) {
  const filters: FilterSpec<Dataset>[] = [
    { value: "all", label: "All", predicate: () => true },
    { value: "validated", label: "Validated", predicate: (d) => d.status === "Validated" },
    { value: "pending", label: "Pending", predicate: (d) => d.status === "Pending" },
    { value: "failed", label: "Failed", predicate: (d) => d.status === "Failed" },
  ];
  const sorts: SortSpec<Dataset>[] = [
    { value: "recent", label: "Most recent", compare: byRecent },
    { value: "name", label: "Name (A–Z)", compare: byName },
  ];
  // Latest Validate outcome per dataset, so the chip and the summary render
  // at once from the run — router.refresh() in the button re-seeds the list
  // from the server afterwards, and this state survives the refresh.
  const [results, setResults] = useState<Record<string, DatasetValidationOutcome>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Explorer<Dataset>
      items={items}
      layout="list"
      pageSize={12}
      getKey={(d) => d.id}
      getSearchText={(d) => `${d.name} ${d.kind} ${d.standard}`}
      filters={filters}
      sorts={sorts}
      defaultSort="recent"
      searchPlaceholder="Search datasets…"
      emptyLabel="No datasets yet. Upload test data to get started."
      renderItem={(d) => {
        const outcome = results[d.id];
        const error = errors[d.id];
        return (
          <div>
            <Row
              icon="table"
              title={d.name}
              sub={`${d.kind} · ${d.rows} rows · ${d.standard}`}
              when={d.updated}
              chip={
                <span className="flex shrink-0 items-center gap-1.5">
                  {isSampleDataset(d.name) ? <Chip variant="info">Sample</Chip> : null}
                  <Chip variant={DATASET_STATUS_VARIANT[outcome?.status ?? d.status]}>
                    {outcome?.status ?? d.status}
                  </Chip>
                </span>
              }
              action={
                <span className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
                  <ValidateDatasetButton
                    projectSlug={projectSlug}
                    datasetSlug={d.id}
                    datasetName={d.name}
                    onResult={(next, nextError) => {
                      setResults((prev) => ({ ...prev, [d.id]: next ?? prev[d.id] }));
                      setErrors((prev) => ({ ...prev, [d.id]: nextError ?? "" }));
                    }}
                  />
                  {d.hasData && d.loadMethod ? (
                    <Link
                      href={
                        `/analyses/new?method=${d.loadMethod}&dataset=${d.id}&project=${projectSlug}` as Route
                      }
                      className="btn btn-soft h-8 w-8 shrink-0 p-0"
                      title="Load into wizard"
                      aria-label={`Load ${d.name} into wizard`}
                    >
                      <Icon name="upload" size={14} />
                    </Link>
                  ) : undefined}
                  <DeleteDatasetButton
                    projectSlug={projectSlug}
                    datasetSlug={d.id}
                    datasetName={d.name}
                  />
                </span>
              }
            />
            {outcome ? (
              <p className="px-4 pb-3 pl-16 text-xs leading-relaxed text-muted">
                {outcome.status === "Validated"
                  ? `Validated — ${outcome.rowsValid} of ${outcome.rowsChecked} rows fit the ${
                      outcome.method ?? "method"
                    } schema${
                      outcome.rowsSkipped > 0 ? `, ${outcome.rowsSkipped} skipped` : ""
                    }${outcome.warnings.length > 0 ? ` · ${outcome.warnings[0]}` : ""}`
                  : `Failed — ${outcome.reason ?? "the rows don't fit the method."}`}
              </p>
            ) : error ? (
              <p className="px-4 pb-3 pl-16 text-xs leading-relaxed text-danger">{error}</p>
            ) : null}
          </div>
        );
      }}
    />
  );
}

/* ── Analyses ─────────────────────────────────────────────── */
export function AnalysesExplorer({ items, projectSlug }: { items: Analysis[]; projectSlug: string }) {
  // No Draft filter: no code path ever writes a queued/running analysis —
  // persistAnalysis writes complete or failed only — so a Draft filter could
  // never match and an empty list would read as "nothing in flight". "Needs
  // review" is the failed runs only (the "Review" status): nothing in flight
  // is invented here.
  const filters: FilterSpec<Analysis>[] = [
    { value: "all", label: "All", predicate: () => true },
    { value: "verified", label: "Verified", predicate: (a) => a.status === "Verified" },
    { value: "review", label: "Needs review", predicate: (a) => a.status === "Review" },
  ];
  const sorts: SortSpec<Analysis>[] = [
    { value: "recent", label: "Most recent", compare: byRecent },
    { value: "name", label: "Name (A–Z)", compare: byName },
  ];
  return (
    <Explorer<Analysis>
      items={items}
      layout="list"
      pageSize={12}
      getKey={(a) => a.id}
      getSearchText={(a) => `${a.name} ${a.module} ${a.result}`}
      filters={filters}
      sorts={sorts}
      defaultSort="recent"
      searchPlaceholder="Search analyses…"
      emptyLabel="No analyses yet. Run a verified computation to begin."
      renderItem={(a) => (
        <Link
          href={`/projects/${projectSlug}/analyses/${a.id}` as Route}
          className="group flex items-center transition-colors hover:bg-surface-2/60"
        >
          <div className="min-w-0 flex-1">
            <Row
              icon="beaker"
              title={a.name}
              sub={`${a.module} · ${a.result}`}
              when={a.updated}
              chip={<Chip variant={ANALYSIS_STATUS_VARIANT[a.status]}>{a.status}</Chip>}
            />
          </div>
          <Icon
            name="chevron-right"
            size={16}
            className="mr-3 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-muted"
          />
        </Link>
      )}
    />
  );
}

/* ── Reports ──────────────────────────────────────────────── */
export function ReportsExplorer({ items, projectSlug }: { items: Report[]; projectSlug: string }) {
  // "All" and the status filters show live reports only — an archived
  // report is found by choosing Archived, never by accident in the main list.
  const filters: FilterSpec<Report>[] = [
    { value: "all", label: "All", predicate: (r) => !r.archived },
    { value: "final", label: "Final", predicate: (r) => r.status === "Final" && !r.archived },
    // "In review" is its own status — it used to collapse into Draft, so a
    // report already sent for review read as never started.
    { value: "in-review", label: "In review", predicate: (r) => r.status === "In review" && !r.archived },
    { value: "draft", label: "Draft", predicate: (r) => r.status === "Draft" && !r.archived },
    { value: "archived", label: "Archived", predicate: (r) => r.archived === true },
  ];
  const sorts: SortSpec<Report>[] = [
    { value: "recent", label: "Most recent", compare: byRecent },
    { value: "name", label: "Name (A–Z)", compare: byName },
  ];
  return (
    <Explorer<Report>
      items={items}
      layout="list"
      pageSize={12}
      getKey={(r) => r.id}
      getSearchText={(r) => r.name}
      filters={filters}
      sorts={sorts}
      defaultSort="recent"
      searchPlaceholder="Search reports…"
      emptyLabel="No reports yet. Compile verified analyses into a report."
      renderItem={(r) => (
        <Link
          href={`/projects/${projectSlug}/reports/${r.id}` as Route}
          className="group flex items-center transition-colors hover:bg-surface-2/60"
        >
          <div className="min-w-0 flex-1">
            <Row
              icon="reports"
              title={r.name}
              sub={`${r.pages} ${r.pages === 1 ? "section" : "sections"}`}
              when={r.updated}
              chip={
                <>
                  {r.archived ? <Chip variant="neutral">Archived</Chip> : null}
                  <Chip variant={REPORT_STATUS_VARIANT[r.status]}>{r.status}</Chip>
                </>
              }
            />
          </div>
          <Icon
            name="chevron-right"
            size={16}
            className="mr-3 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-muted"
          />
        </Link>
      )}
    />
  );
}
