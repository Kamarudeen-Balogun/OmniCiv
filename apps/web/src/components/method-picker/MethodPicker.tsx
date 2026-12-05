"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { ClauseText } from "@/components/orchestrator/ClauseText";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import type { WorkedExample } from "@/lib/compute/types";
import type { UnitPreferences } from "@/lib/units";
import type { ComputeBody, ComputeUnavailable } from "@/lib/compute/run";
import { saveAnalysisAction, saveAnalysisToNewProjectAction } from "@/app/(app)/analyses/new/actions";
import {
  photoMethod,
  photoStandard,
  valuesFromExtraction,
  missingRequired,
  missingText,
  type PhotoMethodSpec,
} from "@/lib/solve-from-photo/methods";
import type { PickResponse } from "@/lib/orchestrator/pick";

/**
 * Method picker — describe the problem in plain words.
 *
 * The user describes a real-life problem; the orchestrator picks the right
 * method from the six flat-input calculations, extracts any parameters the
 * description already states, and asks for the missing inputs ONE question
 * at a time, in plain language. It never guesses a missing parameter — it
 * asks — and a problem that matches no method is declined honestly with the
 * reason why. When every required input is known, the user reviews and
 * edits the inputs (same confirmation pattern as "Solve from a photo") and
 * the completed inputs go to the normal engine run. The orchestrator never
 * computes.
 *
 * The confirmation → solve → save tail duplicates the photo-solve
 * component's tail deliberately (same actions, same wording); a shared
 * component is a tidy-up for later, not a behaviour change to risk now.
 */
type Stage = "problem" | "chatting" | "confirm" | "solving" | "solved";

const EXAMPLES = [
  "Size a beam for a 6 m span carrying a wall",
  "What discharge will a 2 m wide rectangular channel carry at 1 m deep?",
  "Design the curve for a road turning 60 degrees with a 300 m radius",
  "How big is the jump when water 0.5 m deep flows at 4 m²/s?",
];

export function MethodPicker({
  projects,
  unitPreferences = null,
}: {
  projects: { slug: string; name: string }[];
  /** The viewer's unit preferences — the solved result is re-expressed in
   *  them (display only; the worked calculation keeps engine units). */
  unitPreferences?: UnitPreferences | null;
}) {
  const [stage, setStage] = useState<Stage>("problem");
  const [problem, setProblem] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [spec, setSpec] = useState<PhotoMethodSpec | null>(null);
  const [reason, setReason] = useState("");
  const [known, setKnown] = useState<Record<string, number | string>>({});
  const [asked, setAsked] = useState<string[]>([]);
  const [history, setHistory] = useState<{ question: string; answer: string }[]>([]);
  const [question, setQuestion] = useState<{ param: string; question: string } | null>(null);
  const [answer, setAnswer] = useState("");
  const [blocked, setBlocked] = useState(false);

  const [values, setValues] = useState<Record<string, number | string>>({});
  const [result, setResult] = useState<WorkedExample | null>(null);
  const [solveError, setSolveError] = useState<ComputeUnavailable | null>(null);
  const [saveState, setSaveState] = useState<
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "saved"; projectSlug: string; analysisSlug: string }
    | { kind: "error"; message: string }
  >({ kind: "idle" });
  const [saveProject, setSaveProject] = useState(projects[0]?.slug ?? "");
  const [newProjectName, setNewProjectName] = useState("");

  const missing = spec ? missingRequired(spec, values) : [];
  const neededText = spec ? missingText(spec, values) : null;
  const extra = spec?.extraCheck?.(values) ?? null;
  const canSolve = spec !== null && missing.length === 0 && extra === null;

  const applyPick = (data: PickResponse) => {
    setBlocked(data.blocked);
    if (data.methodKey && data.methodKey !== "unknown") {
      const found = photoMethod(data.methodKey);
      setSpec(found);
      if (found) {
        const params = Object.entries(data.known).map(([name, value]) => ({ name, value }));
        setValues(valuesFromExtraction(found, params));
        setKnown(data.known);
      }
    } else if (data.methodKey === "unknown") {
      setSpec(null);
      setReason(data.reason);
      setStage("chatting");
    }
    if (data.unclear) setError(data.unclear);
    if (data.nextQuestion) {
      setQuestion(data.nextQuestion);
      setStage("chatting");
    } else if (data.complete) {
      setQuestion(null);
      setStage("confirm");
    }
  };

  const submitProblem = async () => {
    if (!problem.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/method-picker", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ problem }),
      });
      const data = (await res.json().catch(() => ({}))) as PickResponse & { error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? "The problem couldn't be read.");
      applyPick(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The problem couldn't be read.");
    } finally {
      setBusy(false);
    }
  };

  const submitAnswer = async () => {
    if (!question || !answer.trim() || busy || !spec) return;
    const q = question;
    const a = answer.trim();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/method-picker", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          problem,
          methodKey: spec.key,
          known,
          questionParam: q.param,
          answer: a,
          asked,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as PickResponse & { error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? "The answer couldn't be read.");
      setHistory((h) => [...h, { question: q.question, answer: a }]);
      setAsked((list) => (list.includes(q.param) ? list : [...list, q.param]));
      setAnswer("");
      applyPick(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The answer couldn't be read.");
    } finally {
      setBusy(false);
    }
  };

  const setValue = (name: string, raw: string) => {
    const n = Number(raw);
    setValues((v) => ({ ...v, [name]: raw.trim() === "" ? "" : Number.isFinite(n) ? n : v[name] }));
  };

  const solve = async () => {
    if (!spec || !canSolve) return;
    const body = spec.buildBody(values, photoStandard(spec));
    if (!body) {
      setSolveError({
        reason: "insufficient-inputs",
        message: "Those inputs don't form a complete calculation — check the missing values above.",
      });
      return;
    }
    setStage("solving");
    setSolveError(null);
    setResult(null);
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
        setStage("solved");
      } else {
        setSolveError(
          (data.unavailable as ComputeUnavailable | null) ?? {
            reason: "unreachable",
            message: "The compute engine couldn't be reached, so these inputs weren't calculated.",
          },
        );
        setStage("confirm");
      }
    } catch {
      setSolveError({
        reason: "unreachable",
        message: "Couldn't reach OmniCiv to run this calculation. Check your connection and try again.",
      });
      setStage("confirm");
    }
  };

  const save = async () => {
    if (!spec || !result) return;
    const body: ComputeBody | null = spec.buildBody(values, photoStandard(spec));
    if (!body) return;
    setSaveState({ kind: "saving" });
    const res =
      projects.length > 0
        ? await saveAnalysisAction({ projectSlug: saveProject, body })
        : await saveAnalysisToNewProjectAction({ name: newProjectName.trim(), body });
    if (res.ok) {
      setSaveState({ kind: "saved", projectSlug: res.projectSlug, analysisSlug: res.slug });
    } else {
      setSaveState({ kind: "error", message: res.error });
    }
  };

  return (
    <div className="space-y-5">
      {/* Step 1 — the problem, in plain words */}
      <section className="card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">1 · Describe the problem</h2>
        <p className="mt-1 text-sm text-muted">
          Plain words, like you would tell a colleague. State the numbers you already know — the
          rest will be asked, one question at a time. Nothing is guessed.
        </p>
        <textarea
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          rows={3}
          placeholder="e.g. Size a beam for a 6 m span carrying a wall"
          className="mt-3 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setProblem(ex)}
              className="rounded-full border border-border bg-surface-2 px-3 py-1 text-xs text-muted hover:text-text"
            >
              {ex}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={submitProblem}
          disabled={!problem.trim() || busy}
          className="btn btn-primary mt-3 h-11 disabled:opacity-40"
        >
          <Icon name="sparkle" size={16} className={busy ? "animate-spin" : ""} />
          {busy ? "Reading…" : "Find the right calculation"}
        </button>
        {error && stage === "problem" ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </section>

      {/* No method fits */}
      {stage !== "problem" && !spec && !blocked ? (
        <section className="card p-4 sm:p-5">
          <p className="text-sm font-medium">No matching calculation — yet</p>
          <p className="mt-1 text-sm text-muted">
            {reason ||
              "That problem doesn't match a calculation OmniCiv can run right now."}{" "}
            The method picker covers six calculations in this first version (beam, RC beam in
            flexure, Manning channel, circular curve, hydraulic jump, DO sag). For anything else,
            the wizard has the full catalog.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/analyses/new" className="btn btn-primary h-10">
              Open the wizard <Icon name="arrow-right" size={16} />
            </Link>
            <button
              type="button"
              onClick={() => {
                setStage("problem");
                setError(null);
              }}
              className="btn btn-ghost h-10"
            >
              Describe it differently
            </button>
          </div>
        </section>
      ) : null}

      {/* Step 2 — one question at a time */}
      {spec && stage === "chatting" ? (
        <section className="card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">2 · A few questions</h2>
          <p className="mt-1 text-sm text-muted">
            This looks like a <span className="font-medium text-text">{spec.name}</span> —{" "}
            {reason ? reason : <ClauseText text={spec.blurb} />} Answer one at a time; anything you already stated is filled in.
          </p>

          {Object.keys(known).length > 0 ? (
            <div className="mt-3 rounded-lg border border-border bg-surface-2/60 p-3">
              <p className="text-xs font-medium text-muted">Already understood</p>
              <ul className="mt-1 space-y-0.5 text-sm">
                {Object.entries(known).map(([k, v]) => {
                  const param = spec.params.find((p) => p.name === k);
                  return (
                    <li key={k}>
                      {param?.label ?? k}: <span className="font-medium">{String(v)}</span>{" "}
                      <span className="text-faint">{param?.unit}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {history.map((h, i) => (
            <div key={i} className="mt-3 text-sm">
              <p className="text-muted">{h.question}</p>
              <p className="mt-0.5 font-medium">{h.answer}</p>
            </div>
          ))}

          {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
          {blocked ? (
            <div className="mt-3 rounded-lg border border-warning bg-warning-soft/50 p-3">
              <p className="text-sm font-medium">This one can&apos;t be solved as described</p>
              <p className="mt-1 text-sm text-muted">{error}</p>
              <button
                type="button"
                onClick={() => {
                  setStage("problem");
                  setError(null);
                  setBlocked(false);
                  setHistory([]);
                  setAsked([]);
                  setKnown({});
                  setSpec(null);
                }}
                className="btn btn-primary mt-3 h-10"
              >
                Start over
              </button>
            </div>
          ) : question ? (
            <div className="mt-4">
              <label className="block">
                <span className="text-sm font-medium">{question.question}</span>
                <span className="mt-0.5 block text-xs text-faint">
                  Answer in your own words — a number with its unit is enough ("8 m", "10 kN/m",
                  "none").
                </span>
                <input
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void submitAnswer();
                  }}
                  placeholder="Your answer…"
                  className="mt-2 h-11 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                />
              </label>
              <button
                type="button"
                onClick={submitAnswer}
                disabled={!answer.trim() || busy}
                className="btn btn-primary mt-2 h-10 disabled:opacity-40"
              >
                {busy ? "Reading…" : "Send"}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Step 3 — confirm, then solve */}
      {spec && (stage === "confirm" || stage === "solving" || stage === "solved") ? (
        <section className="card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">3 · Check the inputs — then solve</h2>
          <p className="mt-1 text-sm text-muted">
            Everything below came from your description and your answers — please check it. Edit
            anything wrong, then press Solve. Nothing is guessed.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {spec.params.map((p) => (
              <label key={p.name} className="block">
                <span className="text-xs font-medium text-muted">
                  {p.label} <span className="text-faint">({p.unit || "no unit"})</span>
                  {p.required ? <span className="text-danger"> *</span> : null}
                </span>
                {p.kind === "text" ? (
                  <select
                    value={String(values[p.name] ?? "")}
                    onChange={(e) => setValues((v) => ({ ...v, [p.name]: e.target.value }))}
                    className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  >
                    {(p.options ?? []).map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={values[p.name] ?? ""}
                    onChange={(e) => setValue(p.name, e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  />
                )}
                {p.hint ? <span className="mt-0.5 block text-xs text-faint">{p.hint}</span> : null}
              </label>
            ))}
          </div>
          {neededText ? (
            <p className="mt-4 text-sm text-danger">Still needed before solving: {neededText}.</p>
          ) : null}
          {extra ? <p className="mt-4 text-sm text-danger">{extra}</p> : null}
          {solveError ? <p className="mt-4 text-sm text-danger">{solveError.message}</p> : null}
          <button
            type="button"
            onClick={solve}
            disabled={!canSolve || stage === "solving"}
            className="btn btn-primary mt-4 h-11 w-full disabled:opacity-40 sm:w-auto"
          >
            <Icon name="activity" size={16} className={stage === "solving" ? "animate-spin" : ""} />
            {stage === "solving" ? "Solving…" : "Solve these inputs"}
          </button>
        </section>
      ) : null}

      {/* The solved result */}
      {stage === "solved" && result ? (
        <section className="space-y-4">
          <Chip variant="verified" icon="cpu">
            Solved by the Python engine from your confirmed inputs
          </Chip>
          <VerifiablePanel example={result} unitPreferences={unitPreferences} />
          <div className="card p-4">
            <p className="text-sm font-medium">Save this analysis?</p>
            <p className="mt-1 text-sm text-muted">
              Only the confirmed parameters are saved, as a normal analysis.
            </p>
            {saveState.kind === "saved" ? (
              <p className="mt-3 text-sm">
                Saved.{" "}
                <Link
                  href={`/projects/${saveState.projectSlug}/analyses/${saveState.analysisSlug}`}
                  className="font-medium text-primary underline"
                >
                  Open the saved analysis
                </Link>
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                {projects.length > 0 ? (
                  <select
                    value={saveProject}
                    onChange={(e) => setSaveProject(e.target.value)}
                    className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  >
                    {projects.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="New project name"
                    className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  />
                )}
                <button
                  type="button"
                  onClick={save}
                  disabled={saveState.kind === "saving" || (projects.length === 0 && !newProjectName.trim())}
                  className="btn btn-primary h-10 disabled:opacity-40"
                >
                  {saveState.kind === "saving" ? "Saving…" : "Save analysis"}
                </button>
              </div>
            )}
            {saveState.kind === "error" ? (
              <p className="mt-2 text-sm text-danger">{saveState.message}</p>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
