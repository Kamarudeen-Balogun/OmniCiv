"use client";

import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { fmtNum } from "@/lib/compute/what-if";
import {
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  type CalculationReport,
} from "@/lib/calculation-reports";

const STATUS_CHIP: Record<CalculationReport["status"], "danger" | "info" | "verified"> = {
  open: "danger",
  investigating: "info",
  resolved: "verified",
};

/**
 * My calculation reports — the reporter's own list (Settings, everyone).
 *
 * Every calculation the user flagged, newest first, with the admin's
 * status and resolution note. A resolved report shows what the admin
 * found; an open one is still waiting for review. The analysis link goes
 * back to the calculation itself.
 */
export function MyCalculationReportsCard({ initial }: { initial: CalculationReport[] }) {
  return (
    <section className="card">
      <header className="border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="alert-triangle" size={16} className="text-primary" /> My calculation reports
        </h2>
        <p className="mt-1 text-xs text-muted">
          Calculations you flagged as wrong, and what the admin found.
        </p>
      </header>

      {initial.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted">
          You have not reported any calculation. If a number looks wrong on a saved analysis,
          use “Think a number is wrong?” on its page.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {initial.map((r) => {
            const link =
              r.projectSlug && r.analysisSlug
                ? `/projects/${r.projectSlug}/analyses/${r.analysisSlug}`
                : null;
            return (
              <li key={r.id} className="px-4 py-3">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Chip variant={STATUS_CHIP[r.status]}>{REPORT_STATUS_LABELS[r.status]}</Chip>
                  {/* The reason links to the report itself (user,
                      2026-12-04); the analysis title below links to
                      the analysis. */}
                  <Link
                    href={`/settings/reports/${r.id}` as Route}
                    className="font-medium text-primary hover:underline"
                  >
                    {REPORT_REASON_LABELS[r.reason]}
                  </Link>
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
                    <Link href={link as Route} className="font-medium text-primary hover:underline">
                      {r.analysisTitle}
                    </Link>
                  ) : (
                    <span className="font-medium">{r.analysisTitle}</span>
                  )}{" "}
                  <span className="text-muted">
                    · {r.moduleKey}
                    {r.moduleVersion ? ` ${r.moduleVersion}` : ""}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </p>
                {r.note ? <p className="mt-1 text-sm text-muted">{r.note}</p> : null}
                {r.resolutionNote ? (
                  <p className="mt-1 text-sm">
                    <span className="font-medium">Admin: </span>
                    <span className="text-muted">{r.resolutionNote}</span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
