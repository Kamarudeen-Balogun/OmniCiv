"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { runUncertaintyAction } from "@/app/(app)/projects/[id]/analyses/[analysisId]/actions";
import type { VaryableInput } from "@/lib/compute/what-if";
import {
  UNCERTAINTY_SAMPLES,
  type UncertaintyOutcome,
  type UncertaintySpec,
} from "@/lib/compute/uncertainty";

/**
 * Uncertainty propagation — how much can this result be trusted, given how
 * precisely the inputs were measured? State ± for the inputs you measured
 * (a span taped to ±20 mm, a load estimated ±10%), and the engine re-runs
 * the method 1,000 times with seeded samples of those inputs. Each result
 * comes back as nominal, mean ± sd and a p5–p95 range, plus which input
 * drives it most (Spearman rank correlation).
 *
 * Only top-level numeric inputs are offered — the same scope as what-if:
 * specimen rows and load lists need the wizard's full input UI. Nothing
 * here is saved: this explores the saved run, it never becomes a new
 * analysis. The seed makes a run reproducible — the same ± always draws
 * the same samples.
 */
export function UncertaintyPanel({
  projectSlug,
  analysisSlug,
  inputs,
}: {
  projectSlug: string;
  analysisSlug: string;
  inputs: VaryableInput[];
}) {
  const toast = useToast();
  const [plusminus, setPlusminus] = useState<Record<string, string>>({});
  const [distribution, setDistribution] = useState<"normal" | "uniform">("normal");
  const [running, setRunning] = useState(false);
  const [outcome, setOutcome] = useState<UncertaintyOutcome | null>(null);

  const labelFor = (key: string) => inputs.find((i) => i.key === key)?.label ?? key;

  const run = async () => {
    if (running) return;
    const uncertainties: Record<string, UncertaintySpec> = {};
    for (const [key, raw] of Object.entries(plusminus)) {
      const text = raw.trim();
      if (!text) continue;
      const n = Number(text.replace(",", "."));
      if (!Number.isFinite(n) || n <= 0) {
        toast.error(`± for ${labelFor(key)} must be a positive number.`);
        return;
      }
      uncertainties[key] = { plusminus: n, distribution };
    }
    if (Object.keys(uncertainties).length === 0) {
      toast.error("Give at least one input an uncertainty (±) first.");
      return;
    }
    setRunning(true);
    try {
      const res = await runUncertaintyAction({ projectSlug, analysisSlug, uncertainties });
      if (!res.ok) {
        toast.error("Uncertainty didn't run", res.error);
        return;
      }
      setOutcome(res.outcome);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-lg border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="target" size={16} className="text-primary" /> How certain is this result?
      </p>
      <p className="mt-1 text-xs text-muted">
        State how precisely each input was measured (± in its own units). The engine re-runs this
        method {UNCERTAINTY_SAMPLES.toLocaleString()} times with sampled inputs and shows each
        result as a range — plus which input drives it most. This explores the saved run; nothing
        is saved.
      </p>

      {inputs.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          No single numeric input can carry an uncertainty for this analysis — its inputs are rows
          and lists, which need the wizard&apos;s full input form.
        </p>
      ) : (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {inputs.map((inp) => (
              <label key={inp.key} className="block">
                <span className="mb-1 block text-xs font-medium text-muted">
                  {inp.label} — now {inp.value}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={plusminus[inp.key] ?? ""}
                  onChange={(e) => setPlusminus((p) => ({ ...p, [inp.key]: e.target.value }))}
                  placeholder="± (leave blank if exact)"
                  aria-label={`Uncertainty for ${inp.label}`}
                  className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                />
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="sm:w-64">
              <span className="mb-1 block text-xs font-medium text-muted">What ± means</span>
              <select
                value={distribution}
                onChange={(e) => setDistribution(e.target.value as "normal" | "uniform")}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                aria-label="What the plus-minus means"
              >
                <option value="normal">95% range</option>
                <option value="uniform">Anywhere in the range</option>
              </select>
              <span className="mt-1 block text-xs text-faint">
                {distribution === "normal"
                  ? "± is the 95% expanded uncertainty (σ = ±/2)."
                  : "± is the half-width — the true value lies anywhere inside."}
              </span>
            </label>
            <button
              type="button"
              onClick={() => void run()}
              disabled={running}
              className="btn btn-primary min-h-10 disabled:opacity-60"
            >
              {running ? "Running 1,000 samples…" : "Propagate uncertainty"}
            </button>
          </div>
        </>
      )}

      {outcome && (
        <div className="mt-4 space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="py-2 pr-3 font-medium">Result</th>
                  <th className="py-2 pr-3 font-medium">Nominal</th>
                  <th className="py-2 pr-3 font-medium">Mean ± sd</th>
                  <th className="py-2 pr-3 font-medium">p5 – p95</th>
                  <th className="py-2 font-medium">Driven most by</th>
                </tr>
              </thead>
              <tbody>
                {outcome.results.map((r) => {
                  const driver = outcome.drivers.find((d) => d.result === r.key)?.top[0];
                  return (
                    <tr key={r.key} className="border-b border-border/60 align-top">
                      <td className="py-2 pr-3 font-medium">
                        {r.label}
                        {r.unit ? <span className="text-muted"> ({r.unit})</span> : null}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(r.nominal)}</td>
                      <td className="py-2 pr-3 tabular-nums">
                        {fmt(r.mean)} ± {fmt(r.sd)}
                        {r.relative_sd !== null && (
                          <span className="block text-xs text-muted">
                            ±{(r.relative_sd * 100).toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        {fmt(r.p5)} – {fmt(r.p95)}
                      </td>
                      <td className="py-2">
                        {driver
                          ? `${labelFor(driver.input)} (ρ ${driver.rho.toFixed(2)})`
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {outcome.overallDrivers.length > 0 && (
            <p className="text-xs text-muted">
              Biggest driver overall: <span className="font-medium text-foreground">{labelFor(outcome.overallDrivers[0].input)}</span>
              {outcome.overallDrivers.length > 1 && (
                <>
                  {" "}— then {labelFor(outcome.overallDrivers[1].input)}
                </>
              )}
              . Tighten that measurement first if the spread is too wide.
            </p>
          )}
          <p className="text-xs text-faint">
            {outcome.samplesSucceeded.toLocaleString()} of {outcome.samplesRequested.toLocaleString()} samples ran
            {outcome.samplesFailed > 0 ? ` — ${outcome.samplesFailed} failed (inputs outside the method's valid range) and were excluded` : ""}
            {""} · seed {outcome.seed} · {distribution === "normal" ? "± is the 95% expanded uncertainty (σ = ±/2)" : "± is the uniform half-width"}.
          </p>
        </div>
      )}
    </div>
  );
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  if (abs !== 0 && (abs >= 10000 || abs < 0.01)) return n.toExponential(2);
  return String(Math.round(n * 1000) / 1000);
}
