"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { resolveCalculationReportAction } from "@/app/(app)/settings/actions";
import {
  REPORT_REASON_LABELS,
  REPORT_STATUSES,
  REPORT_STATUS_LABELS,
  type CalculationReport,
  type ReportStatus,
} from "@/lib/calculation-reports";

const STATUS_CHIP: Record<ReportStatus, "danger" | "info" | "verified"> = {
  open: "danger",
  investigating: "info",
  resolved: "verified",
};

const MAX_NOTE = 2000;

/**
 * Calculation reports — the admin review surface (Settings, admin only).
 *
 * Every report a user files on a calculation lands here, newest first, with
 * the exact calculation snapshotted (module + engine version, analysis
 * title, the result line it concerns) so the reviewer can reproduce it
 * without guessing. The admin moves a report between open / investigating /
 * resolved and leaves a resolution note the reporter can read on the
 * analysis page and in their own list. Reports are never deleted — a
 * resolved report stays on the list as the record.
 */
export function CalculationReportsAdminCard({ initial }: { initial: CalculationReport[] }) {
  const toast = useToast();
  const router = useRouter();
  const [filter, setFilter] = useState<ReportStatus | "all">("all");
  const [liveReports, setLiveReports] = useState<CalculationReport[]>(initial);
  useEffect(() => setLiveReports(initial), [initial]);
  // Per-report resolve draft: the status + note the admin is about to save.
  const [drafts, setDrafts] = useState<Record<string, { status: ReportStatus; note: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const visible = liveReports.filter((r) => filter === "all" || r.status === filter);
  const openCount = liveReports.filter((r) => r.status === "open").length;

  function draftFor(r: CalculationReport) {
    return drafts[r.id] ?? { status: r.status, note: r.resolutionNote ?? "" };
  }

  function save(r: CalculationReport) {
    const draft = draftFor(r);
    setError(null);
    setSavingId(r.id);
    startTransition(async () => {
      const res = await resolveCalculationReportAction(r.id, draft.status, draft.note.trim() || null);
      setSavingId(null);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setLiveReports((rs) =>
        rs.map((x) =>
          x.id === r.id
            ? {
                ...x,
                status: draft.status,
                resolutionNote: draft.note.trim() || null,
                resolvedAt: draft.status === "resolved" ? new Date().toISOString() : null,
              }
            : x,
        ),
      );
      toast.success("Report updated", `Marked ${REPORT_STATUS_LABELS[draft.status].toLowerCase()}.`);
      router.refresh();
    });
  }

  return (
    <section className="card">
      <header className="border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="alert-triangle" size={16} className="text-primary" /> Calculation reports
          {openCount > 0 ? <Chip variant="danger">{openCount} open</Chip> : null}
        </h2>
        <p className="mt-1 text-xs text-muted">
          Users flag calculations they think are wrong. Each report keeps the exact module,
          engine version and inputs, so it can be reproduced.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 px-4 py-3">
        {(["all", ...REPORT_STATUSES] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`h-9 rounded-full border px-3 text-sm ${filter === f ? "border-primary bg-primary/10 font-medium text-primary" : "border-border text-muted"}`}
            aria-pressed={filter === f}
          >
            {f === "all" ? "All" : REPORT_STATUS_LABELS[f]}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-muted">
          {filter === "all" ? "No calculation reports yet." : `No ${REPORT_STATUS_LABELS[filter].toLowerCase()} reports.`}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {visible.map((r) => {
            const draft = draftFor(r);
            const link =
              r.projectSlug && r.analysisSlug
                ? `/projects/${r.projectSlug}/analyses/${r.analysisSlug}`
                : null;
            return (
              <li key={r.id} className="px-4 py-3">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Chip variant={STATUS_CHIP[r.status]}>{REPORT_STATUS_LABELS[r.status]}</Chip>
                  <span className="font-medium">{REPORT_REASON_LABELS[r.reason]}</span>
                  {r.resultLabel ? <span className="text-muted">· {r.resultLabel}</span> : null}
                </p>
                <p className="mt-1 text-sm">
                  {link ? (
                    <Link href={link as Route} className="font-medium text-primary hover:underline">
                      {r.analysisTitle}
                    </Link>
                  ) : (
                    <span className="font-medium">{r.analysisTitle}</span>
                  )}{" "}
                  <span className="text-muted">
                    · {r.moduleKey}
                    {r.moduleVersion ? ` ${r.moduleVersion}` : ""}
                    {r.engineVersion ? ` · engine ${r.engineVersion}` : ""}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  {r.reporterName ?? "A member"} ·{" "}
                  {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </p>
                {r.note ? <p className="mt-1 text-sm text-muted">{r.note}</p> : null}

                <div className="mt-2 space-y-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-muted">Status</span>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDrafts((d) => ({ ...d, [r.id]: { ...draft, status: e.target.value as ReportStatus } }))
                      }
                      className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm sm:w-56"
                      aria-label={`Status for report on ${r.analysisTitle}`}
                    >
                      {REPORT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {REPORT_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-muted">
                      Resolution note <span className="font-normal">(shown to the reporter)</span>
                    </span>
                    <input
                      type="text"
                      value={draft.note}
                      onChange={(e) =>
                        setDrafts((d) => ({ ...d, [r.id]: { ...draft, note: e.target.value.slice(0, MAX_NOTE) } }))
                      }
                      maxLength={MAX_NOTE}
                      placeholder="What did you find?"
                      className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => save(r)}
                    disabled={savingId === r.id}
                    className="btn btn-primary h-11 px-4 text-sm disabled:opacity-60"
                  >
                    {savingId === r.id ? "Saving…" : "Save review"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {error ? <p className="px-4 pb-3 text-sm text-danger">{error}</p> : null}
      <p className="px-4 pb-3 text-xs text-faint">
        Reports are never deleted — resolving one keeps it on the list as the record.
      </p>
    </section>
  );
}
