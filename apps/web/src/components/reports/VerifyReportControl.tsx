"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { verifySharedReportAction } from "@/app/r/[token]/actions";
import type { ReportVerification } from "@/lib/db/reports";
import { fmtNum } from "@/lib/compute/what-if";
import { Math as Tex } from "@/components/compute/Math";

/**
 * Verify this report — the trust demo on a public share page.
 *
 * Anyone with the link can re-run every section's stored inputs against the
 * engine and compare the headline results with what the report shows
 * (±1e-6 relative — float noise only). The engine is the authority: a
 * section that can't be re-run (engine asleep, or no stored inputs) is
 * reported as such, never as a pass. Verification never changes the report,
 * and the visitor's identity is never collected.
 */
export function VerifyReportControl({ token }: { token: string }) {
  const [result, setResult] = useState<ReportVerification | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const run = () => {
    setError(null);
    startTransition(async () => {
      const res = await verifySharedReportAction(token);
      if (!res) {
        setError("Verification failed — the report could not be loaded.");
        toast.error("Verification failed", "The report could not be loaded.");
        return;
      }
      setResult(res);
      if (res.allMatch) {
        toast.success("All sections check out", "The re-run matches the report exactly.");
      } else if (res.engineAvailable) {
        toast.error("Verification found differences", "At least one section did not match the re-run.");
      }
    });
  };

  if (!result) {
    return (
      <div className="card p-4 sm:p-5">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="shield" size={16} className="text-primary" /> Verify this report
        </p>
        <p className="mt-1.5 text-sm text-muted">
          Don&apos;t take our word for it — re-run every calculation against the engine and compare
          the numbers with what this report shows.
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={run}
          className="btn btn-primary mt-3 h-9 text-xs disabled:opacity-50"
        >
          <Icon name="shield" size={14} /> {pending ? "Re-running the engine…" : "Verify against the engine"}
        </button>
        {error ? <p className="mt-2 text-xs text-danger">{error}</p> : null}
        <p className="mt-3 text-xs text-faint">
          Verification re-runs the stored inputs live. It never changes the report, and nothing
          about you is recorded.
        </p>
      </div>
    );
  }

  const matched = result.sections.filter((s) => s.outcome === "match").length;
  const mismatched = result.sections.filter((s) => s.outcome === "mismatch").length;
  const unrun = result.sections.filter((s) => s.outcome === "engine-unavailable" || s.outcome === "no-inputs").length;
  const verifiedAt = new Date(result.verifiedAtISO).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="shield" size={16} className="text-primary" /> Verification
        </p>
        <Chip variant={result.allMatch ? "verified" : "assumption"}>
          {result.allMatch ? "All sections check out" : "Needs attention"}
        </Chip>
      </div>

      <p className="mt-2 text-sm text-muted">
        {result.allMatch
          ? `Every re-runnable section matched the report exactly (${matched} of ${result.sections.length}).`
          : mismatched > 0
            ? `${mismatched} section${mismatched === 1 ? "" : "s"} produced different numbers on the re-run — see the rows below.`
            : "The engine could not re-run every section — nothing below is presented as a pass."}{" "}
        <span className="text-faint">
          Verified {verifiedAt}
          {result.engineVersion ? ` · engine ${result.engineVersion}` : ""}
        </span>
      </p>

      <ul className="mt-3 space-y-3">
        {result.sections.map((s) => (
          <li key={s.label} className="rounded-md border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">{s.label}</p>
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  s.outcome === "match"
                    ? "text-accent"
                    : s.outcome === "mismatch"
                      ? "text-danger"
                      : "text-muted"
                }`}
              >
                <Icon
                  name={s.outcome === "match" ? "check" : s.outcome === "mismatch" ? "x" : "alert-triangle"}
                  size={14}
                />
                {s.outcome === "match"
                  ? "Matches"
                  : s.outcome === "mismatch"
                    ? "Differs"
                    : s.outcome === "engine-unavailable"
                      ? "Engine unavailable"
                      : "Nothing to re-run"}
              </span>
            </div>
            {s.message ? <p className="mt-1 text-xs text-muted">{s.message}</p> : null}
            {s.inputHashMatch !== null ? (
              <p className="mt-1 text-xs text-faint">
                {s.inputHashMatch ? "Inputs identical to the stored run." : "Input hash differs from the stored run."}
              </p>
            ) : null}
            {s.checks.length > 0 ? (
              <table className="mt-2 w-full text-xs">
                <thead>
                  <tr className="text-left text-faint">
                    <th className="py-1 pr-2 font-medium">Result</th>
                    <th className="py-1 pr-2 font-medium">In the report</th>
                    <th className="py-1 pr-2 font-medium">Re-run now</th>
                    <th className="py-1 font-medium" aria-label="Match" />
                  </tr>
                </thead>
                <tbody>
                  {s.checks.map((c) => (
                    <tr key={c.key} className="border-t border-border">
                      <td className="py-1 pr-2">
                        <Tex>{c.symbol}</Tex> {c.unit ? <span className="text-faint">{c.unit}</span> : null}
                      </td>
                      <td className="py-1 pr-2 mono">{c.stored === null ? "—" : fmtNum(c.stored)}</td>
                      <td className="py-1 pr-2 mono">{c.fresh === null ? "—" : fmtNum(c.fresh)}</td>
                      <td className="py-1">
                        <Icon
                          name={c.match ? "check" : "x"}
                          size={14}
                          className={c.match ? "text-accent" : "text-danger"}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={run}
          className="btn btn-soft h-9 text-xs disabled:opacity-50"
        >
          <Icon name="refresh" size={14} /> {pending ? "Re-running…" : "Verify again"}
        </button>
        <span className="text-xs text-faint">
          {matched} matched · {mismatched} differ · {unrun} not re-run
        </span>
      </div>
    </div>
  );
}
