"use client";

import { ReportExport } from "@/components/compute/ReportExport";
import { AddToReportMenu } from "./AddToReportMenu";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { publicAppUrl } from "@/lib/app-url";
import type { WorkedExample } from "@/lib/compute/types";
import type { UnitPreferences } from "@/lib/units";

/**
 * AnalysisReportBar — the export/report toolbar shown above a saved analysis.
 * Three actions: download THIS analysis as a branded PDF, an Excel spreadsheet
 * (the engine re-runs its stored inputs) or a Word document (a one-section
 * report), or add it to a project report (new or existing). This is what makes
 * "generate a report when viewing each analysis" true for every analysis, not
 * only at first-calculation time.
 *
 * The PDF and Word documents re-express headline results in the viewer's
 * units (display only — the worked calculation inside them keeps the engine's
 * units); the Excel workbook is built by the engine and stays canonical.
 */
export function AnalysisReportBar({
  projectSlug,
  analysisSlug,
  projectName,
  standards,
  example,
  unitPreferences,
}: {
  projectSlug: string;
  analysisSlug: string;
  projectName: string;
  standards: string[];
  example: WorkedExample;
  unitPreferences?: UnitPreferences | null;
}) {
  const label = MODULE_NAMES[example.provenance.moduleKey] ?? example.title;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ReportExport
        meta={{
          reportTitle: example.title,
          projectName,
          statusLabel: "Draft",
          standards,
          verifyUrl: `${publicAppUrl()}/projects/${projectSlug}/analyses/${analysisSlug}`,
        }}
        sections={[{ label, example }]}
        buttonLabel="Download"
        size="sm"
        excel={{ projectSlug, analysisSlug }}
        unitPreferences={unitPreferences}
      />
      <AddToReportMenu projectSlug={projectSlug} analysisSlug={analysisSlug} label={label} size="sm" />
    </div>
  );
}
