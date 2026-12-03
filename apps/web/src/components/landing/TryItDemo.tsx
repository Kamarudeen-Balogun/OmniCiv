"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { NumberField } from "@/components/analyses/NumberField";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import type { WorkedExample } from "@/lib/compute/types";
import type { ComputeBody, ComputeUnavailable } from "@/lib/compute/run";
import {
  TRY_BEAM_PREFILL,
  TRY_BEAM_TYPES,
  buildTryBeamBody,
  cleanDecimal,
  tryBeamDeterminacy,
  tryBeamFullDeterminacy,
  tryBeamStiffness,
  tryBeamSupports,
  validateTryBeam,
  type TryBandRow,
  type TryBeamInput,
  type TryBeamType,
  type TryPointRow,
  type TrySupportRow,
} from "@/lib/compute/try-beam";

/**
 * The public Try It demo (no account, nothing saved): a beam the visitor
 * builds themselves — beam type, supports, as many point and distributed
 * loads as they want — run live on the engine through the public
 * `/api/compute` route. E and the section are optional: blank means statics
 * only (reactions, shear, moment); given, the run also returns the deflected
 * shape. Never invents a default E or section.
 *
 * Layout is one numbered flow, top to bottom, so it is findable at a glance:
 * 1 beam → 2 loads → 3 stiffness (optional) → run. Every input and button is
 * at least 44px tall, rows are stacked cards on phones (no horizontal scroll,
 * nothing clipped), and the result shows one view at a time behind the shared
 * 2D/3D switch (2D by default) — GUARDRAILS.md §9, one view at a time, never
 * stacked.
 *
 * Honesty rules, same as the wizard: when the engine can't compute, the
 * bundled worked example is NEVER shown as the visitor's result — the
 * failure reason is shown with a retry. The demo runs the beam method
 * only; everything else needs an account.
 */
function freshPrefill(): TryBeamInput {
  return {
    ...TRY_BEAM_PREFILL,
    supports: TRY_BEAM_PREFILL.supports.map((s) => ({ ...s })),
    points: TRY_BEAM_PREFILL.points.map((p) => ({ ...p })),
    bands: TRY_BEAM_PREFILL.bands.map((b) => ({ ...b })),
  };
}

/** The prefill span (8 m) as a plain number — the fallback when the span
 *  field is empty and a new load/support still needs a position. */
const PREFILL_SPAN = TRY_BEAM_PREFILL.span ?? 8;

/** How many load-builder changes Undo can step back through. */
const HISTORY_LIMIT = 20;

/**
 * The load-builder state Undo restores: loads + supports (+ beam type,
 * which picks the supports). Span, E and the section are not load-builder
 * state and are never recorded or undone.
 */
type LoadSupportSnapshot = {
  beamType: TryBeamType;
  supports: TrySupportRow[];
  points: TryPointRow[];
  bands: TryBandRow[];
};

function snapshotLoadSupport(input: TryBeamInput): LoadSupportSnapshot {
  return {
    beamType: input.beamType,
    supports: input.supports.map((s) => ({ ...s })),
    points: input.points.map((p) => ({ ...p })),
    bands: input.bands.map((b) => ({ ...b })),
  };
}

function NumField({
  label,
  value,
  onChange,
  min,
  step = "any",
}: {
  label: string;
  value: number | null;
  onChange: (n: number | null) => void;
  min?: number;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm text-muted">{label}</span>
      <NumberField
        className="input mt-1"
        value={value}
        min={min}
        step={step}
        onChange={onChange}
      />
    </label>
  );
}

function fmtNum(n: number): string {
  return Math.abs(n) >= 10000
    ? Math.round(n).toLocaleString("en-US")
    : Number(n.toPrecision(4)).toString();
}

export function TryItDemo({ highlightRun = false }: { highlightRun?: boolean }) {
  const [input, setInput] = useState<TryBeamInput>(freshPrefill);
  /** Past load/support states, oldest first — Undo pops the most recent. */
  const [history, setHistory] = useState<LoadSupportSnapshot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  /** Seconds the current run has been waiting — the visible progress
   *  while the engine wakes (re-run improvement, Chinedu on a slow
   *  connection: a frozen spinner with no note reads as a dead page). */
  const [runElapsedS, setRunElapsedS] = useState(0);
  const [hasRun, setHasRun] = useState(false);
  const [result, setResult] = useState<WorkedExample | null>(null);
  const [unavailable, setUnavailable] = useState<ComputeUnavailable | null>(null);
  /** Whether the run that produced the shown result had no stiffness. */
  const [lastRunStaticsOnly, setLastRunStaticsOnly] = useState(false);

  const supports = tryBeamSupports(input);
  const det = tryBeamDeterminacy(supports);
  const detFull = tryBeamFullDeterminacy(supports);
  const stiffness = tryBeamStiffness(input);
  /** The Run button, scrolled into view when the guided first step links here. */
  const runButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (highlightRun) {
      runButtonRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [highlightRun]);
  const hasInteriorFixed = supports.some(
    (s) =>
      s.kind === "fixed" &&
      s.position != null &&
      input.span != null &&
      s.position > 1e-6 &&
      s.position < input.span - 1e-6,
  );

  /**
   * Apply a load-builder change (add / edit / remove a load, change a
   * support or the beam type) and remember the state before it, so Undo
   * can restore it exactly. Span, E and the section are not load-builder
   * state: their edits go through setInput directly and are never recorded
   * or undone. One entry per change, oldest dropped past HISTORY_LIMIT.
   */
  function changeLoads(updater: (prev: TryBeamInput) => TryBeamInput) {
    setHistory((h) => [...h.slice(-(HISTORY_LIMIT - 1)), snapshotLoadSupport(input)]);
    setInput(updater);
  }

  /**
   * Step back one load-builder change. Results are never touched — the
   * shown result (if any) stays until the user re-runs, and the button
   * copy says so.
   */
  function undoLastChange() {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory(history.slice(0, -1));
    setInput((cur) => ({
      ...cur,
      beamType: prev.beamType,
      supports: prev.supports.map((s) => ({ ...s })),
      points: prev.points.map((p) => ({ ...p })),
      bands: prev.bands.map((b) => ({ ...b })),
    }));
  }

  /**
   * Collapse a pasted float32 artefact in a stiffness field to the clean
   * decimal (0.20000000298023224 → "0.2") when the field loses focus.
   * Done on blur, not on change, so typing is never fought; the parse-time
   * rounding in tryBeamStiffness is what the engine-bound values always
   * go through.
   */
  function healStiffnessField(raw: string): string {
    const t = raw.trim();
    if (t === "") return raw;
    const n = Number(t);
    if (!Number.isFinite(n) || n <= 0) return raw;
    const clean = cleanDecimal(n);
    return clean > 0 ? String(clean) : raw;
  }

  function chooseType(t: TryBeamType) {
    changeLoads((prev) => ({
      ...prev,
      beamType: t,
      // Custom opens with a sensible simply-supported pair to adjust, not a blank.
      supports:
        t === "custom" && prev.supports.length === 0
          ? [
              { position: 0, kind: "pin" as const },
              { position: prev.span ?? PREFILL_SPAN, kind: "roller" as const },
            ]
          : prev.supports,
    }));
  }

  function setSupport(i: number, patch: Partial<TrySupportRow>) {
    changeLoads((prev) => ({
      ...prev,
      supports: prev.supports.map((s, idx) => (idx === i ? { ...s, ...patch } : s)),
    }));
  }
  function setPoint(i: number, patch: Partial<TryPointRow>) {
    changeLoads((prev) => ({
      ...prev,
      points: prev.points.map((p, idx) => (idx === i ? { ...p, ...patch } : p)),
    }));
  }
  function setBand(i: number, patch: Partial<TryBandRow>) {
    changeLoads((prev) => ({
      ...prev,
      bands: prev.bands.map((b, idx) => (idx === i ? { ...b, ...patch } : b)),
    }));
  }

  function reset() {
    setInput(freshPrefill());
    setHistory([]);
    setError(null);
    setResult(null);
    setUnavailable(null);
    setLastRunStaticsOnly(false);
  }

  const run = async () => {
    const problem = validateTryBeam(input);
    if (problem || running) {
      if (problem) setError(problem);
      return;
    }
    setError(null);
    setRunning(true);
    setRunElapsedS(0);
    setUnavailable(null);
    setResult(null);
    const startedAt = Date.now();
    const elapsedTimer = window.setInterval(() => {
      setRunElapsedS(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    const body: ComputeBody = buildTryBeamBody(input);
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
        setLastRunStaticsOnly(!stiffness.complete);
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
      window.clearInterval(elapsedTimer);
      setHasRun(true);
      setRunning(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-lg border border-border bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Chip variant="info">Computed live</Chip>
          <Chip variant="neutral">Nothing is saved</Chip>
          <Chip variant="neutral">No account needed</Chip>
        </div>
        <p className="mt-3 text-sm text-muted">
          Prefilled with the verified worked example — a simply-supported beam, pin + roller, 10 kN/m
          over 8 m and a 40 kN point load at midspan. Pick a different beam, add your own loads, and
          run it. E and the section are optional: leave them blank for reactions, shear and moment
          only.
        </p>

        {/* 1 — Beam */}
        <h3 className="mt-6 text-sm font-semibold">1 · Beam</h3>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3" role="group" aria-label="Beam type">
          {TRY_BEAM_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={input.beamType === t.value}
              onClick={() => chooseType(t.value)}
              className={`min-h-11 rounded-md border p-3 text-left ${
                input.beamType === t.value
                  ? "border-primary bg-primary-soft"
                  : "border-border bg-surface hover:border-border-strong"
              }`}
            >
              <span className="block text-sm font-semibold">{t.label}</span>
              <span className="block text-xs text-muted">{t.hint}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 max-w-xs">
          <NumField label="Span (m)" value={input.span} min={0.01} onChange={(n) => setInput((p) => ({ ...p, span: n }))} />
        </div>
        {input.beamType === "custom" && (
          <div className="mt-3 space-y-2">
            {input.supports.map((s, i) => (
              <div key={i} className="rounded-md border border-border p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">Support {String.fromCharCode(65 + i)}</span>
                  <button
                    type="button"
                    className="btn btn-ghost h-11 px-3"
                    onClick={() =>
                      changeLoads((prev) => ({ ...prev, supports: prev.supports.filter((_, idx) => idx !== i) }))
                    }
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <NumField label="Position (m)" value={s.position} onChange={(n) => setSupport(i, { position: n })} />
                  <label className="block">
                    <span className="text-sm text-muted">Type</span>
                    <select
                      className="input mt-1"
                      value={s.kind}
                      onChange={(e) => setSupport(i, { kind: e.target.value as TrySupportRow["kind"] })}
                    >
                      <option value="pin">Pin (r = 1 transverse)</option>
                      <option value="roller">Roller (r = 1 transverse)</option>
                      <option value="fixed">Fixed (r = 2 transverse — 3 in full 2-D)</option>
                    </select>
                  </label>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-soft h-11 w-full sm:w-auto"
              onClick={() =>
                changeLoads((prev) => ({
                  ...prev,
                  supports: [...prev.supports, { position: (prev.span ?? PREFILL_SPAN) / 2, kind: "roller" as const }],
                }))
              }
            >
              <Icon name="plus" size={16} /> Add support
            </button>
            <p className="text-sm text-muted">
              These are the only support kinds the beam model offers — pin, roller and fixed. A
              guided roller, an elastic support or a hinge inside the span is not modelled.
            </p>
          </div>
        )}
        <p className={`mt-2 text-sm ${det.state === "mechanism" ? "text-danger" : "text-muted"}`}>
          {det.state === "determinate"
            ? `Statically determinate — r = ${det.r} transverse restraints (fixed 2, pin/roller 1) against the 2 transverse equilibrium equations (ΣF_y = 0, ΣM = 0), so reactions come from equilibrium alone. In full 2-D a fixed end has a third, horizontal restraint — counted in full (pin 2, roller 1, fixed 3) the restraints are ${detFull.rFull} against the 3 equilibrium equations, degree ${detFull.rFull} - 3 = ${detFull.degreeFull}${detFull.degreeFull === 0 ? " — still determinate." : detFull.degreeFull > 0 ? " — indeterminate in full 2-D." : " — a mechanism in full 2-D (no horizontal restraint)."}`
            : det.state === "indeterminate"
              ? `Statically indeterminate to degree ${det.r - 2} (r = ${det.r} transverse restraints against 2 equilibrium equations) — the engine solves it by direct stiffness; reactions are not from equilibrium alone. In full 2-D a fixed end has a third, horizontal restraint — counted in full (pin 2, roller 1, fixed 3) the restraints are ${detFull.rFull} against the 3 equilibrium equations, degree ${detFull.rFull} - 3 = ${detFull.degreeFull}.`
              : `A mechanism (r = ${det.r} transverse restraints against 2 equilibrium equations) — it would collapse. Add a support. In full 2-D a fixed end has a third, horizontal restraint — counted in full (pin 2, roller 1, fixed 3) the restraints are ${detFull.rFull} against the 3 equilibrium equations, still a mechanism.`}
        </p>
        {hasInteriorFixed && (
          <p className="mt-1 text-sm text-muted">
            A fixed support away from an end clamps the rotation there and splits the beam into
            independent spans.
          </p>
        )}

        {/* 2 — Loads */}
        <h3 className="mt-6 text-sm font-semibold">2 · Loads</h3>
        <p className="mt-1 text-sm text-muted">
          Add as many as you want. Positions are measured from the left end (0 to L); downward loads
          are positive.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            className="btn btn-soft h-11 shrink-0 px-4 disabled:opacity-60"
            onClick={undoLastChange}
            disabled={history.length === 0 || running}
          >
            Undo last change
          </button>
          <p className="text-sm text-muted">
            {history.length === 0
              ? "Nothing to undo yet — change a load or a support and Undo will bring it back."
              : "Undoes the last load or support change. Run the calculation again to update the results."}
          </p>
        </div>
        <div className="mt-3 space-y-2">
          {input.points.map((p, i) => (
            <div key={i} className="rounded-md border border-border p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">Point load {i + 1}</span>
                <button
                  type="button"
                  className="btn btn-ghost h-11 px-3"
                  onClick={() =>
                    changeLoads((prev) => ({ ...prev, points: prev.points.filter((_, idx) => idx !== i) }))
                  }
                >
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <NumField label="Magnitude (kN)" value={p.magnitude} min={0} onChange={(n) => setPoint(i, { magnitude: n })} />
                <NumField label="Position (m)" value={p.position} onChange={(n) => setPoint(i, { position: n })} />
              </div>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-soft h-11 w-full sm:w-auto"
            onClick={() =>
              changeLoads((prev) => ({
                ...prev,
                points: [...prev.points, { magnitude: 20, position: (prev.span ?? PREFILL_SPAN) / 2 }],
              }))
            }
          >
            <Icon name="plus" size={16} /> Add point load
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {input.bands.map((b, i) => (
            <div key={i} className="rounded-md border border-border p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">Distributed load {i + 1}</span>
                <button
                  type="button"
                  className="btn btn-ghost h-11 px-3"
                  onClick={() =>
                    changeLoads((prev) => ({ ...prev, bands: prev.bands.filter((_, idx) => idx !== i) }))
                  }
                >
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <NumField label="Start (m)" value={b.start} onChange={(n) => setBand(i, { start: n })} />
                <NumField label="End (m)" value={b.end} onChange={(n) => setBand(i, { end: n })} />
                <NumField label="w at start (kN/m)" value={b.wStart} min={0} onChange={(n) => setBand(i, { wStart: n })} />
                <label className="block">
                  <span className="text-sm text-muted">w at end (kN/m)</span>
                  <NumberField
                    className="input mt-1"
                    value={b.wEnd}
                    min={0}
                    step="any"
                    placeholder="Uniform"
                    onChange={(n) => setBand(i, { wEnd: n })}
                  />
                </label>
              </div>
              <p className="mt-1 text-xs text-faint">Leave “w at end” blank for a uniform load.</p>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-soft h-11 w-full sm:w-auto"
            onClick={() =>
              changeLoads((prev) => ({
                ...prev,
                bands: [...prev.bands, { start: 0, end: (prev.span ?? PREFILL_SPAN) / 2, wStart: 10, wEnd: null }],
              }))
            }
          >
            <Icon name="plus" size={16} /> Add distributed load
          </button>
        </div>

        {/* 3 — Stiffness, optional */}
        <h3 className="mt-6 text-sm font-semibold">3 · Stiffness — optional</h3>
        <p className="mt-1 text-sm text-muted">
          Leave all three blank and the run gives reactions, shear and moment only. Fill all three
          to also see the deflected shape — nothing is assumed for you.
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <label className="block">
            <span className="text-sm text-muted">E (GPa)</span>
            <input
              type="number"
              className="input mt-1"
              value={input.e}
              min={0}
              step="any"
              placeholder="e.g. 200"
              onChange={(e) => setInput((p) => ({ ...p, e: e.target.value }))}
              onBlur={(e) => setInput((p) => ({ ...p, e: healStiffnessField(e.target.value) }))}
            />
          </label>
          <label className="block">
            <span className="text-sm text-muted">b (m)</span>
            <input
              type="number"
              className="input mt-1"
              value={input.b}
              min={0}
              step="any"
              placeholder="e.g. 0.2"
              onChange={(e) => setInput((p) => ({ ...p, b: e.target.value }))}
              onBlur={(e) => setInput((p) => ({ ...p, b: healStiffnessField(e.target.value) }))}
            />
          </label>
          <label className="block">
            <span className="text-sm text-muted">h (m)</span>
            <input
              type="number"
              className="input mt-1"
              value={input.h}
              min={0}
              step="any"
              placeholder="e.g. 0.4"
              onChange={(e) => setInput((p) => ({ ...p, h: e.target.value }))}
              onBlur={(e) => setInput((p) => ({ ...p, h: healStiffnessField(e.target.value) }))}
            />
          </label>
        </div>
        {stiffness.complete && stiffness.e != null && stiffness.b != null && stiffness.h != null && (
          <p className="mt-2 text-sm text-muted">
            I = bh³/12 = {fmtNum((stiffness.b * stiffness.h ** 3) / 12)} m⁴ · EI ={" "}
            {fmtNum(stiffness.e * 1e6 * ((stiffness.b * stiffness.h ** 3) / 12))} kN·m² — sent to the
            engine with the run.
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            ref={runButtonRef}
            className={`btn btn-primary h-11 px-6 disabled:opacity-60${
              highlightRun ? " ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""
            }`}
            onClick={run}
            disabled={running}
          >
            <Icon name="activity" size={18} /> {running ? "Running…" : "Run the calculation"}
          </button>
          <button type="button" className="btn btn-soft h-11 px-6" onClick={reset} disabled={running}>
            Reset to the worked example
          </button>
        </div>
        {highlightRun ? (
          <p className="mt-2 text-sm font-medium">
            Start here — the beam above is already filled in. Press Run the calculation.
          </p>
        ) : null}

        {error && (
          <p role="alert" className="mt-3 rounded-md border border-danger bg-danger-soft p-3 text-sm text-danger">
            {error}
          </p>
        )}
        {running && (
          <div
            className="mt-3 rounded-md border border-border bg-surface-2 p-3"
            role="status"
            aria-live="polite"
          >
            <p className="text-sm font-medium">
              Engine waking up — {runElapsedS}s elapsed, usually about 60 s the first time.
            </p>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-border"
              role="progressbar"
              aria-valuenow={Math.min(60, runElapsedS)}
              aria-valuemin={0}
              aria-valuemax={60}
              aria-label="Engine wake-up progress"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-1000 ease-linear"
                style={{ width: `${Math.min(100, Math.round((runElapsedS / 60) * 100))}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted">
              {runElapsedS < 60
                ? "The engine sleeps after 15 minutes idle on the free tier — this wait is the container starting, not a stuck page. Your inputs are kept."
                : "Still waking after a minute — the container can take up to about 90 s. Please wait a little longer."}
            </p>
          </div>
        )}

        {hasRun && result ? (
          <div className="mt-4 space-y-4 fade-in">
            <Chip variant="verified" icon="cpu">
              Computed live by the Python engine
            </Chip>
            {lastRunStaticsOnly && (
              <p className="rounded-md border border-border bg-surface-2 p-3 text-sm text-muted">
                Reactions, shear and moment only — no deflection is shown because E and the section
                were left blank. Add E, b and h and run again to see the deflected shape.
              </p>
            )}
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
                <Link href="/login" className="btn btn-primary h-11">
                  Create a free account <Icon name="arrow-right" size={16} />
                </Link>
                <Link href="/learn" className="btn btn-soft h-11">
                  <Icon name="learn" size={16} /> Explore Learn
                </Link>
              </div>
            </div>
          </div>
        ) : null}

        {hasRun && !running && !result && unavailable ? (
          <div className="mt-4 rounded-lg border border-danger bg-danger-soft/50 p-4">
            <p className="text-sm font-medium">This run didn&apos;t compute</p>
            <p className="mt-1 text-sm text-muted">{unavailable.message}</p>
            <p className="mt-2 text-sm text-muted">
              No result is shown from the example — the worked example above is only the prefill.
            </p>
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="btn btn-primary mt-3 h-11 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon name="activity" size={16} className={running ? "animate-spin" : ""} />
              {running ? "Running…" : "Try again"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
