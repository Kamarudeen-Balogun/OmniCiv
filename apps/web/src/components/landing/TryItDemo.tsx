"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import type { WorkedExample } from "@/lib/compute/types";
import type { ComputeBody, ComputeUnavailable } from "@/lib/compute/run";

/**
 * Try-it demo — the public try-it page's one real calculation, no account needed.
 *
 * A simply-supported beam, prefilled with the verified worked example's
 * inputs (8 m span, 10 kN/m UDL, 40 kN at midspan, E 200 GPa, 200×400 mm
 * section). The visitor can change any value and run it: the run goes to
 * the same public `/api/compute` route the wizard uses, and the result is
 * the engine's own — rendered with its full worked calculation, SFD/BMD
 * and citations. Nothing is saved and no account is created; after a run
 * the sign-up prompt is the only next step.
 *
 * Honesty rules, same as the wizard: when the engine can't compute, the
 * bundled worked example is NEVER shown as the visitor's result — the
 * failure reason is shown with a retry. The demo runs the beam method
 * only; everything else needs an account.
 */
const PREFILL = {
  span: 8,
  udl: 10,
  pointLoad: 40,
  pointAt: 4,
  e: 200,
  b: 0.2,
  h: 0.4,
};

type Field = keyof typeof PREFILL;

const FIELD_META: { key: Field; label: string; unit: string; step: string }[] = [
  { key: "span", label: "Span L", unit: "m", step: "0.5" },
  { key: "udl", label: "Uniform load w", unit: "kN/m", step: "1" },
  { key: "pointLoad", label: "Point load P", unit: "kN", step: "5" },
  { key: "pointAt", label: "Point load at x", unit: "m", step: "0.5" },
  { key: "e", label: "Elastic modulus E", unit: "GPa", step: "5" },
  { key: "b", label: "Section width b", unit: "m", step: "0.05" },
  { key: "h", label: "Section depth h", unit: "m", step: "0.05" },
];

function validate(v: typeof PREFILL): string | null {
  if (!(v.span > 0)) return "Span must be greater than 0.";
  if (v.udl < 0 || v.pointLoad < 0) return "Loads can't be negative.";
  if (v.udl === 0 && v.pointLoad === 0) return "Give the beam at least one load.";
  if (v.pointAt < 0 || v.pointAt > v.span) return "The point load must sit on the span (0 – L).";
  if (!(v.e > 0)) return "E must be greater than 0.";
  if (!(v.b > 0) || !(v.h > 0)) return "Section width and depth must be greater than 0.";
  return null;
}

export function TryItDemo() {
  const [values, setValues] = useState({ ...PREFILL });
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [result, setResult] = useState<WorkedExample | null>(null);
  const [unavailable, setUnavailable] = useState<ComputeUnavailable | null>(null);

  const error = validate(values);

  const set = (key: Field, raw: string) => {
    const n = Number(raw);
    setValues((v) => ({ ...v, [key]: Number.isFinite(n) ? n : v[key] }));
  };

  const run = async () => {
    if (error || running) return;
    setRunning(true);
    setUnavailable(null);
    setResult(null);
    const body: ComputeBody = {
      module: "beam",
      span: values.span,
      udl: values.udl > 0 ? values.udl : null,
      pointLoads:
        values.pointLoad > 0
          ? [{ magnitude: values.pointLoad, position: values.pointAt }]
          : [],
      supports: [
        { position: 0, kind: "pin" },
        { position: values.span, kind: "roller" },
      ],
      distributedLoads: [],
      appliedMoments: [],
      standard: BEAM_EXAMPLE.provenance.standard,
      beamE: values.e,
      beamSection: { shape: "rectangular", b: values.b, h: values.h },
    };
    try {
      const res = await fetch("/api/compute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`compute route ${res.status}`);
      const data = await res.json();
      if (data.source === "engine" && data.example) {
        setResult(data.example as WorkedExample);
      } else {
        setUnavailable(
          (data.unavailable as ComputeUnavailable | null) ?? {
            reason: "unreachable",
            message: "The compute engine couldn't be reached, so these inputs weren't calculated.",
          },
        );
      }
    } catch {
      setUnavailable({
        reason: "unreachable",
        message: "Couldn't reach OmniCiv to run this calculation. Check your connection and try again.",
      });
    } finally {
      setHasRun(true);
      setRunning(false);
    }
  };

  return (
    <div id="try-it" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FIELD_META.map((f) => (
          <label key={f.key} className="block">
            <span className="text-xs font-medium text-muted">
              {f.label} <span className="text-faint">({f.unit})</span>
            </span>
            <input
              type="number"
              inputMode="decimal"
              step={f.step}
              min={0}
              value={values[f.key]}
              onChange={(e) => set(f.key, e.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            />
          </label>
        ))}
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
          <button
            type="button"
            onClick={run}
            disabled={running || error !== null}
            className="btn btn-primary h-10 flex-1 disabled:opacity-40"
          >
            <Icon name="activity" size={16} className={running ? "animate-spin" : ""} />
            {running ? "Running…" : "Run this beam"}
          </button>
          <button
            type="button"
            onClick={() => setValues({ ...PREFILL })}
            className="btn btn-ghost h-10"
          >
            Reset
          </button>
        </div>
      </div>

      <p className="text-xs text-faint">
        Prefilled with the verified worked example — a simply-supported beam, pin + roller. The
        result below is computed live by the Python engine, with the full working shown. Nothing
        you enter here is saved.
      </p>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {running ? (
        <p className="text-sm text-muted">
          Running the engine… on the free tier the engine may be waking up, which can take about a
          minute the first time.
        </p>
      ) : null}

      {hasRun && result ? (
        <div className="space-y-4 fade-in">
          <Chip variant="verified" icon="cpu">
            Computed live by the Python engine
          </Chip>
          <VerifiablePanel example={result} />
          <div className="flex flex-col gap-3 rounded-lg border border-accent bg-accent-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">
              <span className="font-medium">Want to keep results like this?</span>{" "}
              <span className="text-muted">
                Create a free account to save analyses into projects, compile reports, and keep the
                full worked calculation.
              </span>
            </p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link href="/login" className="btn btn-primary h-10">
                Create a free account <Icon name="arrow-right" size={16} />
              </Link>
              <Link href="/learn" className="btn btn-soft h-10">
                <Icon name="learn" size={16} /> Explore Learn
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {hasRun && !running && !result && unavailable ? (
        <div className="rounded-lg border border-danger bg-danger-soft/50 p-4">
          <p className="text-sm font-medium">This run didn&apos;t compute</p>
          <p className="mt-1 text-sm text-muted">{unavailable.message}</p>
          <button
            type="button"
            onClick={run}
            disabled={running}
            className="btn btn-primary mt-3 h-10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon name="activity" size={16} className={running ? "animate-spin" : ""} />
            {running ? "Running…" : "Try again"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
