"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import {
  rerunCalculationReportAction,
  resolveCalculationReportAction,
} from "@/app/(app)/settings/actions";
import {
  REPORT_REASON_LABELS,
  REPORT_STATUSES,
  REPORT_STATUS_LABELS,
  storedRerunToReportRerun,
  type ReportRerun,
  type ReportStatus,
} from "@/lib/calculation-reports";
import type { ReportDetailAdmin } from "@/lib/db/calculation-reports";
import { fmtNum, summarizeInputs } from "@/lib/compute/what-if";

const STATUS_CHIP: Record<ReportStatus, "danger" | "info" | "verified"> = {
  open: "danger",
  investigating: "info",
  resolved: "verified",
};

const MAX_NOTE = 2000;

const VERDICT: Record<ReportRerun["outcome"], { label: string; variant: "verified" | "danger" | "info" | "neutral" }> = {
  match: { label: "Re-run matches the reported calculation", variant: "verified" },
  mismatch: { label: "Re-run differs from the reported calculation", variant: "danger" },
  "engine-unavailable": { label: "Engine unavailable", variant: "info" },
  "no-inputs": { label: "No stored inputs to re-run", variant: "neutral" },
  "no-comparison": { label: "No reported result to compare against", variant: "neutral" },
};

/**
 * Report review — the admin detail view for one flagged calculation
 * (Settings → Calculation reports → Review).
 *
 * The report snapshots the exact calculation (module + engine version,
 * inputs, the result line it concerns), so the admin can reproduce it:
 * the flagged inputs are shown as stored, and "Re-run this calculation"
 * sends those stored inputs to the sandboxed engine and compares the
 * fresh headline results against the originals. A re-run never edits the
 * calculation — it only records its verdict on the report, so the verdict
 * survives a reload and a newer re-run replaces it. Reports are never
 * deleted.
 *
 * `isAdmin` false renders the REPORTER's view of their own report
 * (the analysis-page card links here): the same snapshot, the same
 * stored re-run verdict when the admin has run one, but no re-run
 * button and no resolve form — those are admin-only, re-checked in the
 * lib behind the server actions, so hiding them is presentation, not
 * the security boundary.
 */
export function CalculationReportDetail({
  detail,
  isAdmin = true,
}: {
  detail: ReportDetailAdmin;
  isAdmin?: boolean;
}) {
  const { report, liveAnalysis, analysisState, nextOpenId, lastReRun } = detail;
  const toast = useToast();
  const router = useRouter();

  // The flagged inputs, as filed — the engine's own display rows first
  // (they carry units, e.g. "300 mm"); reports filed before display rows
  // landed fall back to the raw snapshot rendered generically.
  const inputs =
    report.inputsDisplay && report.inputsDisplay.length > 0
      ? report.inputsDisplay
      : report.inputsSnapshot && typeof report.inputsSnapshot === "object" && !Array.isArray(report.inputsSnapshot)
        ? summarizeInputs(report.inputsSnapshot as Record<string, unknown>)
        : null;

  // Re-run state. Seeded from the stored verdict when one exists, so a
  // fresh load shows the last check instead of only the button; a fresh
  // re-run replaces it in-session (the server stored it too).
  const [rerun, setRerun] = useState<ReportRerun | null>(() =>
    lastReRun ? storedRerunToReportRerun(lastReRun, report.moduleVersion, report.engineVersion) : null,
  );
  const [rerunIsStored, setRerunIsStored] = useState(lastReRun !== null);
  const [rerunning, setRerunning] = useState(false);
  const [rerunError, setRerunError] = useState<string | null>(null);
  const [, startRerun] = useTransition();

  function runRerun() {
    setRerunError(null);
    setRerunning(true);
    startRerun(async () => {
      const res = await rerunCalculationReportAction(report.id);
      setRerunning(false);
      if (typeof res === "object" && res !== null && "ok" in res && res.ok === false) {
        setRerunError(res.error);
        return;
      }
      setRerun(res as ReportRerun);
      setRerunIsStored(false);
    });
  }

  // Resolve state (same pattern as the admin list card).
  const [status, setStatus] = useState<ReportStatus>(report.status);
  const [note, setNote] = useState(report.resolutionNote ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [, startSave] = useTransition();

  function save() {
    setSaveError(null);
    setSaving(true);
    startSave(async () => {
      const res = await resolveCalculationReportAction(report.id, status, note.trim() || null);
      setSaving(false);
      if (!res.ok) {
        setSaveError(res.error);
        return;
      }
      toast.success("Report updated", `Marked ${REPORT_STATUS_LABELS[status].toLowerCase()}.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {/* Meta */}
      <section className="card px-4 py-3">
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Chip variant={STATUS_CHIP[report.status]}>{REPORT_STATUS_LABELS[report.status]}</Chip>
          <Chip variant="info">{REPORT_REASON_LABELS[report.reason]}</Chip>
        </p>
        <p className="mt-2 text-sm">
          {liveAnalysis ? (
            <Link href={liveAnalysis.url as Route} className="font-medium text-primary hover:underline">
              {report.analysisTitle}
            </Link>
          ) : analysisState === "deleted" ? (
            <>
              <span className="font-medium">{report.analysisTitle}</span>{" "}
              <span className="text-muted">
                This analysis has been deleted — only the snapshot below survives.
              </span>
            </>
          ) : (
            <>
              <span className="font-medium">{report.analysisTitle}</span>{" "}
              <span className="text-muted">
                This analysis is in another workspace — only the snapshot below survives.
              </span>
            </>
          )}
        </p>
        <p className="mt-1 text-sm text-muted">
          {report.moduleKey}
          {report.moduleVersion ? ` ${report.moduleVersion}` : ""}
          {report.engineVersion ? ` · engine ${report.engineVersion}` : ""}
        </p>
        <p className="mt-0.5 text-xs text-faint">
          {report.reporterName ?? "A member"} ·{" "}
          {new Date(report.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
        </p>
        {report.note ? <p className="mt-2 text-sm text-muted">{report.note}</p> : null}
        {report.resultLabel ? (
          <p className="mt-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
            <span className="font-medium">Flagged result: </span>
            {report.resultLabel}
            {report.resultValue !== null ? (
              <span className="font-mono">
                {" — "}
                {fmtNum(report.resultValue)}
                {report.resultUnit ? ` ${report.resultUnit}` : ""}
              </span>
            ) : null}
          </p>
        ) : null}
        {report.resolutionNote ? (
          <p className="mt-2 text-sm text-muted">
            <span className="font-medium text-foreground">Resolution: </span>
            {report.resolutionNote}
            {report.resolvedByName ? ` — ${report.resolvedByName}` : ""}
          </p>
        ) : null}
      </section>

      {/* Flagged calculation — the stored inputs, as filed */}
      <section className="card">
        <header className="border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="file-text" size={16} className="text-primary" /> Flagged calculation
          </h2>
          <p className="mt-1 text-xs text-muted">
            The inputs exactly as the report was filed — nothing here is re-typed or guessed.
          </p>
        </header>
        {inputs ? (
          <dl className="divide-y divide-border px-4">
            {inputs.map((row) => (
              <div key={row.label} className="py-2">
                <dt className="text-xs text-muted">{row.label}</dt>
                <dd className="mt-0.5 break-words font-mono text-sm">{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="px-4 py-3 text-sm text-muted">
            No stored inputs — this report was filed before inputs were snapshotted.
          </p>
        )}
      </section>

      {/* Engine re-run — the admin's check, shown to the reporter too
          when one exists (the stored verdict is the finding on their
          report); the button itself is admin-only. */}
      <section className="card">
        <header className="border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="cpu" size={16} className="text-primary" />{" "}
            {isAdmin ? "Re-run this calculation" : "Admin's re-run check"}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {isAdmin
              ? "Sends the stored inputs to the compute engine and compares the fresh results against the reported ones. A re-run records its verdict on the report — it never changes the calculation."
              : "The admin's check of this calculation against the engine — the verdict is stored on the report."}
          </p>
        </header>
        <div className="px-4 py-3">
          {isAdmin ? (
            <button
              type="button"
              onClick={runRerun}
              disabled={rerunning}
              className="btn btn-primary h-11 px-4 text-sm disabled:opacity-60"
            >
              <Icon name="refresh" size={16} className={rerunning ? "animate-spin" : undefined} />
              {rerunning ? "Re-running…" : rerun ? "Re-run again" : "Re-run this calculation"}
            </button>
          ) : null}
          {rerunError ? <p className="mt-2 text-sm text-danger">{rerunError}</p> : null}
          {rerun ? (
            <div className="mt-3 space-y-3">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <Chip variant={VERDICT[rerun.outcome].variant}>{VERDICT[rerun.outcome].label}</Chip>
                {rerun.engineVersion ? <span className="text-xs text-muted">engine {rerun.engineVersion}</span> : null}
              </p>
              {rerun.message ? <p className="text-sm text-muted">{rerun.message}</p> : null}
              {rerun.moduleChanged ? (
                <p className="text-sm text-muted">
                  The module has changed since this report was filed (reported{" "}
                  {report.moduleVersion ?? "unknown"}, re-ran on {rerun.freshModuleVersion ?? "unknown"}).
                </p>
              ) : null}
              {rerun.engineChanged ? (
                <p className="text-sm text-muted">
                  The engine has changed since this report was filed (reported{" "}
                  {report.engineVersion ?? "unknown"}, re-ran on {rerun.engineVersion ?? "unknown"}).
                </p>
              ) : null}
              {rerun.checks.length > 0 &&
              (rerun.outcome === "match" || rerun.outcome === "mismatch" || rerun.outcome === "no-comparison") ? (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {rerun.checks.map((c) => (
                    <li key={c.key} className="px-3 py-2">
                      <p className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="font-medium">
                          {c.label}
                          {c.unit ? <span className="font-normal text-muted"> ({c.unit})</span> : null}
                        </span>
                        {c.match === null ? (
                          <Chip variant="neutral">No comparison</Chip>
                        ) : (
                          <Chip variant={c.match ? "verified" : "danger"}>{c.match ? "Match" : "Differs"}</Chip>
                        )}
                      </p>
                      <p className="mt-0.5 font-mono text-sm text-muted">
                        Reported: {c.stored !== null ? `${fmtNum(c.stored)}${c.unit ? ` ${c.unit}` : ""}` : "—"}
                      </p>
                      <p className="font-mono text-sm text-muted">
                        Re-run: {c.fresh !== null ? `${fmtNum(c.fresh)}${c.unit ? ` ${c.unit}` : ""}` : "—"}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="text-xs text-faint">
                {rerunIsStored ? "Checked" : "Re-ran"}{" "}
                {new Date(rerun.ranAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      {/* Resolve — admin-only. The reporter sees the status and the
          resolution note in the Meta section above, read-only. */}
      {isAdmin ? (
        <section className="card">
        <header className="border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="check" size={16} className="text-primary" /> Review
          </h2>
          <p className="mt-1 text-xs text-muted">
            Move the report between open, investigating and resolved. The resolution note is shown
            to the reporter.
          </p>
        </header>
        <div className="space-y-2 px-4 py-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ReportStatus)}
              className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm sm:w-56"
              aria-label={`Status for report on ${report.analysisTitle}`}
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
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, MAX_NOTE))}
              maxLength={MAX_NOTE}
              placeholder="What did you find?"
              className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="btn btn-primary h-11 px-4 text-sm disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save review"}
          </button>
          {saveError ? <p className="text-sm text-danger">{saveError}</p> : null}
        </div>
        </section>
      ) : null}

      {/* Navigation */}
      <nav className="flex flex-col gap-2 pb-2">
        {isAdmin && nextOpenId ? (
          <Link
            href={`/settings/reports/${nextOpenId}` as Route}
            className="flex h-11 items-center justify-between rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary"
          >
            Next open report
            <Icon name="arrow-right" size={16} />
          </Link>
        ) : null}
        <Link
          href="/settings"
          className="flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary"
        >
          <Icon name="arrow-left" size={16} />
          Back to all reports
        </Link>
      </nav>
    </div>
  );
}
