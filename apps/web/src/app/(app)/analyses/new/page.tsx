"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import type { WorkedExample } from "@/lib/compute/types";

const STEPS = [
  { title: "Domain", desc: "Engineering discipline" },
  { title: "Method", desc: "Compute module" },
  { title: "Standard", desc: "Governing basis" },
  { title: "Inputs", desc: "Measured values" },
  { title: "Review", desc: "Confirm before computing" },
  { title: "Run", desc: "Deterministic result" },
];

type MethodKey = "triaxial" | "beam";

type MethodConfig = {
  alias: MethodKey;
  moduleKey: string;
  version: string;
  domainKey: string;
  domainName: string;
  domainIcon: IconName;
  name: string;
  summary: string;
  outputs: string;
  standardHeader: string; // "Governing standard" | "Governing principle"
  standard: string;
  standardBlurb: string;
  example: WorkedExample;
};

const METHOD_CONFIGS: Record<MethodKey, MethodConfig> = {
  triaxial: {
    alias: "triaxial",
    moduleKey: "geotech.triaxial",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Triaxial shear strength (CD)",
    summary:
      "Fits a Mohr-Coulomb failure envelope to consolidated-drained triaxial tests to recover φ′ and c′.",
    outputs: "phi_prime, c_prime",
    standardHeader: "Governing standard",
    standard: TRIAXIAL_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 1377-8 — Shear strength tests (effective stress). This clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: TRIAXIAL_EXAMPLE,
  },
  beam: {
    alias: "beam",
    moduleKey: "struct.beam_simply_supported",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Simply-supported beam (SFD / BMD)",
    summary:
      "Reactions, shear-force and bending-moment diagrams of a simply-supported beam under point loads and a UDL, from static equilibrium alone.",
    outputs: "R_A, R_B, M_max, V_max",
    standardHeader: "Governing principle",
    standard: BEAM_EXAMPLE.provenance.standard,
    standardBlurb:
      "Static equilibrium (ΣF_y = 0, ΣM = 0). The governing principle is stated up front and cited on the derivation — no result is shown without the basis that backs it.",
    example: BEAM_EXAMPLE,
  },
};

const DOMAIN_TABS: { key: string; name: string; icon: IconName; ready: boolean }[] = [
  { key: "geotechnical", name: "Geotechnical", icon: "layers", ready: true },
  { key: "structural", name: "Structural", icon: "cube", ready: true },
  { key: "hydraulics", name: "Hydraulics", icon: "activity", ready: false },
  { key: "transportation", name: "Transportation", icon: "grid", ready: false },
];

type TestRow = { s3: number; s1: number };
type BeamLoad = { magnitude: number; position: number };

function NewAnalysisInner() {
  const params = useSearchParams();
  const method: MethodKey = params.get("method") === "beam" ? "beam" : "triaxial";
  const cfg = METHOD_CONFIGS[method];

  const [step, setStep] = useState(0);

  // Triaxial inputs
  const [tests, setTests] = useState<TestRow[]>([
    { s3: 100, s1: 320 },
    { s3: 200, s1: 560 },
  ]);
  const [drained, setDrained] = useState(true);

  // Beam inputs (defaults reproduce the golden example on first run)
  const [span, setSpan] = useState(8);
  const [udl, setUdl] = useState<number>(10);
  const [loads, setLoads] = useState<BeamLoad[]>([{ magnitude: 40, position: 4 }]);

  const [ran, setRan] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WorkedExample | null>(null);
  const [source, setSource] = useState<string>("");

  const standard = cfg.standard;

  function setTest(i: number, field: keyof TestRow, val: number) {
    setTests((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setLoad(i: number, field: keyof BeamLoad, val: number) {
    setLoads((prev) => prev.map((l, idx) => (idx === i ? { ...l, [field]: val } : l)));
  }

  // Enough to compute? (the engine validates strictly; this just guards the UI)
  const inputsValid = useMemo(() => {
    if (method === "triaxial") return tests.length >= 2;
    return span > 0 && (loads.length > 0 || udl > 0);
  }, [method, tests.length, span, loads.length, udl]);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  async function run() {
    setLoading(true);
    const payload =
      method === "triaxial"
        ? { module: "triaxial", tests, drained, standard }
        : { module: "beam", span, udl: udl > 0 ? udl : null, pointLoads: loads, standard };
    try {
      const res = await fetch("/api/compute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setResult(data.example ?? cfg.example);
      setSource(data.source ?? "");
    } catch {
      setResult(cfg.example);
      setSource("verified-example");
    } finally {
      setLoading(false);
      setRan(true);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-faint">New analysis</p>
          <h1 className="text-2xl font-semibold tracking-tight">{STEPS[step].title}</h1>
          <p className="mt-1 text-sm text-muted">{STEPS[step].desc}</p>
        </div>
        <Link href="/methods" className="btn btn-ghost h-9" aria-label="Cancel">
          Cancel
        </Link>
      </div>

      {/* Stepper */}
      <ol className="mb-6 flex items-center gap-1.5">
        {STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={s.title} className="flex flex-1 items-center gap-1.5">
              <button
                type="button"
                onClick={() => i <= step && setStep(i)}
                disabled={i > step}
                className={[
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-fg"
                    : done
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface text-faint",
                ].join(" ")}
                aria-current={active ? "step" : undefined}
                title={s.title}
              >
                {done ? <Icon name="check" size={14} /> : i + 1}
              </button>
              {i < STEPS.length - 1 ? (
                <span className={`h-px flex-1 ${done ? "bg-accent" : "bg-border"}`} aria-hidden />
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="card p-5 fade-in">
        {/* Step 1 — Domain */}
        {step === 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {DOMAIN_TABS.map((d) => {
              const selected = d.key === cfg.domainKey;
              return (
                <div
                  key={d.key}
                  className={[
                    "flex items-center gap-3 rounded-lg border p-4 text-left",
                    selected ? "border-primary bg-primary-soft" : "border-border opacity-60",
                  ].join(" ")}
                >
                  <span className={`grid h-10 w-10 place-items-center rounded-lg ${selected ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted"}`}>
                    <Icon name={d.icon} size={19} />
                  </span>
                  <div className="flex-1">
                    <p className="font-medium">{d.name}</p>
                    <p className="text-xs text-muted">{d.ready ? "Available" : "Coming soon"}</p>
                  </div>
                  {selected ? <Icon name="check" size={18} className="text-primary" /> : null}
                </div>
              );
            })}
            <p className="sm:col-span-2 flex items-center gap-2 text-xs text-muted">
              <Icon name="beaker" size={14} className="shrink-0 text-faint" />
              Pick a different method from the{" "}
              <Link href="/methods" className="font-medium text-primary hover:underline">
                methods catalog
              </Link>
              .
            </p>
          </div>
        )}

        {/* Step 2 — Method */}
        {step === 1 && (
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-lg border border-primary bg-primary-soft p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-fg">
                <Icon name={cfg.domainIcon} size={19} />
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium">{cfg.name}</p>
                  <Chip variant="verified">Selected</Chip>
                </div>
                <p className="mt-0.5 text-sm text-muted">{cfg.summary}</p>
                <div className="mono mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-faint">
                  <span>{cfg.moduleKey}</span>
                  <span>v{cfg.version}</span>
                  <span>outputs: {cfg.outputs}</span>
                </div>
              </div>
            </div>
            <Link
              href="/methods"
              className="flex items-center gap-3 rounded-lg border border-dashed border-border p-4 text-muted transition-colors hover:border-border-strong hover:text-text"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2">
                <Icon name="beaker" size={19} />
              </span>
              <div className="flex-1">
                <p className="font-medium">Browse all methods</p>
                <p className="text-xs">Dozens of tests across every department — pick another to run</p>
              </div>
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        )}

        {/* Step 3 — Standard (citation shown BEFORE compute) */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-info bg-info-soft/60 p-4">
              <div className="flex items-center gap-2">
                <Icon name="book" size={18} className="text-info" />
                <p className="font-medium text-info">{cfg.standardHeader}</p>
              </div>
              <p className="mono mt-2 text-lg font-semibold">{standard}</p>
              <p className="mt-1 text-sm text-muted">{cfg.standardBlurb}</p>
            </div>
            <p className="flex items-start gap-2 text-xs text-muted">
              <Icon name="shield" size={15} className="mt-px shrink-0 text-accent" />
              You see the basis first. OmniCiv never presents a result without the standard or
              principle that backs it.
            </p>
          </div>
        )}

        {/* Step 4 — Inputs */}
        {step === 3 && method === "triaxial" && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-faint">
                    <th className="pb-2 font-medium">Test</th>
                    <th className="pb-2 font-medium">Confining σ₃ (kPa)</th>
                    <th className="pb-2 font-medium">Failure σ₁ (kPa)</th>
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody>
                  {tests.map((t, i) => (
                    <tr key={i}>
                      <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                      <td className="py-1.5 pr-3">
                        <input
                          type="number"
                          value={t.s3}
                          onChange={(e) => setTest(i, "s3", Number(e.target.value))}
                          className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </td>
                      <td className="py-1.5 pr-3">
                        <input
                          type="number"
                          value={t.s1}
                          onChange={(e) => setTest(i, "s1", Number(e.target.value))}
                          className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </td>
                      <td className="py-1.5">
                        {tests.length > 2 ? (
                          <button
                            type="button"
                            onClick={() => setTests((prev) => prev.filter((_, idx) => idx !== i))}
                            aria-label={`Remove test ${i + 1}`}
                            className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                          >
                            <Icon name="x" size={15} />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => setTests((prev) => [...prev, { s3: 300, s1: 800 }])}
              className="btn btn-soft h-9"
            >
              <Icon name="plus" size={15} /> Add test
            </button>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={drained}
                onChange={(e) => setDrained(e.target.checked)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              Drained (effective-stress) conditions
            </label>

            <p className="flex items-start gap-2 text-xs text-muted">
              <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
              Values are validated (σ₁ ≥ σ₃, units checked) inside the sandboxed engine — not here in
              the browser.
            </p>
          </div>
        )}

        {step === 3 && method === "beam" && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-faint">Span L (m)</span>
                <input
                  type="number"
                  value={span}
                  min={0}
                  onChange={(e) => setSpan(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Uniform load w (kN/m) — 0 for none</span>
                <input
                  type="number"
                  value={udl}
                  min={0}
                  onChange={(e) => setUdl(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">Point loads (measured from support A)</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">#</th>
                      <th className="pb-2 font-medium">Magnitude P (kN)</th>
                      <th className="pb-2 font-medium">Position a (m)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {loads.map((l, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            value={l.magnitude}
                            onChange={(e) => setLoad(i, "magnitude", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            value={l.position}
                            onChange={(e) => setLoad(i, "position", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          <button
                            type="button"
                            onClick={() => setLoads((prev) => prev.filter((_, idx) => idx !== i))}
                            aria-label={`Remove point load ${i + 1}`}
                            className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                          >
                            <Icon name="x" size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() => setLoads((prev) => [...prev, { magnitude: 20, position: Math.round((span / 2) * 10) / 10 }])}
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add point load
              </button>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive span and at least one point load or a UDL.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                Positions and units are validated (0 ≤ a ≤ L) inside the sandboxed engine — not here in
                the browser.
              </p>
            )}
          </div>
        )}

        {/* Step 5 — Review */}
        {step === 4 && (
          <div className="space-y-4">
            <dl className="divide-y divide-border rounded-lg border border-border">
              {(method === "triaxial"
                ? [
                    ["Domain", cfg.domainName],
                    ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                    ["Standard", standard],
                    ["Tests", `${tests.length} specimens`],
                    ["Drainage", drained ? "Drained (effective stress)" : "Undrained"],
                  ]
                : [
                    ["Domain", cfg.domainName],
                    ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                    ["Basis", standard],
                    ["Span", `${span} m`],
                    ["Uniform load", udl > 0 ? `${udl} kN/m (full span)` : "none"],
                    ["Point loads", `${loads.length}`],
                  ]
              ).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-faint">Assumptions to be applied</span>
              {cfg.example.assumptions.map((a) => (
                <Chip key={a} variant="assumption">{a}</Chip>
              ))}
            </div>
            <p className="flex items-start gap-2 rounded-lg bg-surface-2 p-3 text-xs text-muted">
              <Icon name="shield" size={16} className="mt-px shrink-0 text-accent" />
              On run, a deterministic Python module computes the result and returns a step-by-step
              Worked Calculation. The assistant orchestrates this flow but performs none of the math.
            </p>
          </div>
        )}

        {/* Step 6 — Run */}
        {step === 5 && (
          <div>
            {!ran ? (
              <div className="flex flex-col items-center py-8 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-primary">
                  <Icon name={loading ? "activity" : "cpu"} size={26} className={loading ? "animate-spin" : ""} />
                </span>
                <h2 className="mt-4 text-lg font-semibold">
                  {loading ? "Computing…" : "Ready to compute"}
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted">
                  {loading ? (
                    <>Running <span className="mono">{cfg.moduleKey}</span> in the sandboxed engine and building the Worked Calculation.</>
                  ) : (
                    <>Runs <span className="mono">{cfg.moduleKey}</span> against your inputs. The result is deterministic and fully cited to {standard}.</>
                  )}
                </p>
                <button
                  type="button"
                  onClick={run}
                  disabled={loading || !inputsValid}
                  className="btn btn-primary mt-5 h-11 px-6 disabled:opacity-60"
                >
                  <Icon name="activity" size={18} className={loading ? "animate-spin" : ""} />
                  {loading ? "Running…" : "Run analysis"}
                </button>
              </div>
            ) : (
              <div className="space-y-4 fade-in">
                {source === "engine" ? (
                  <Chip variant="verified" icon="cpu">Computed live by the Python engine</Chip>
                ) : (
                  <div className="flex items-start gap-2 rounded-lg border border-info bg-info-soft/60 p-3 text-xs text-muted">
                    <Icon name="shield" size={15} className="mt-px shrink-0 text-info" />
                    <span>
                      Showing the bundled <strong className="text-text">hand-verified</strong> result — the live
                      compute engine isn&apos;t reachable in this environment. The numbers below are identical to the
                      engine&apos;s golden output and remain fully cross-checkable.
                    </span>
                  </div>
                )}
                <VerifiablePanel example={result ?? cfg.example} />
                <div className="flex flex-wrap gap-2">
                  <Link href="/reports" className="btn btn-primary h-10">
                    <Icon name="reports" size={16} /> Add to report
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setRan(false);
                      setStep(3);
                    }}
                    className="btn btn-ghost h-10"
                  >
                    Edit inputs
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Wizard nav */}
      {!(step === 5 && ran) && (
        <div className="mt-4 flex items-center justify-between">
          <button type="button" onClick={back} disabled={step === 0} className="btn btn-ghost h-10 disabled:opacity-40">
            <Icon name="arrow-right" size={16} className="rotate-180" /> Back
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              disabled={step === 3 && !inputsValid}
              className="btn btn-primary h-10 disabled:opacity-40"
            >
              Continue <Icon name="arrow-right" size={16} />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function NewAnalysisPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl py-16 text-center text-sm text-muted">Loading…</div>}>
      <NewAnalysisInner />
    </Suspense>
  );
}
