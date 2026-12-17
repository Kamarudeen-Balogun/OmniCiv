"use client";

import { useMemo, useState } from "react";
import { Math } from "@/components/compute/Math";
import { Icon } from "@/components/ui/Icon";
import { ClauseText, MonoTableLinks } from "@/components/orchestrator/ClauseText";
import {
  checkFillValue,
  displayUnit,
  equationSymbol,
  planGuidedSolve,
  resolveTraceCheckpoint,
  type CheckpointData,
  type GuidedQuestion,
} from "@/lib/learn/checkpoints";
import type { CalcStep, WorkedExample } from "@/lib/compute/types";

/**
 * GuidedSolvePanel — the wizard's "solve it yourself" mode. After the engine
 * has run, the worked calculation is walked one step at a time: for each step
 * the user must pick the formula that computes it, or the value it gives, and
 * the engine's own trace is the answer key (±1% for values, same as Learn
 * checkpoints). Steps the trace can't ask about are revealed, not quizzed.
 *
 * Each question teaches the step before it asks about it: the step's own
 * label as a heading ("Step 3 of 7 — Lever arm of the internal couple"), the
 * clause it comes from, and the quantity it finds (symbol + unit) — so the
 * student is never asked to pick a formula for a step they have not been
 * told about. A wrong formula pick is answered with what that formula is
 * actually for, not a bare "try another". Once a step is solved, the solved
 * list shows the full worked step — the substituted line with the real
 * numbers, the value, the note — so the student sees how the numbers went
 * in, not just the formula they picked.
 *
 * The givens stay in view beside every question — the method's input
 * parameters plus the values derived in the steps so far — so the step can be
 * worked out by hand before checking. The current step's own answer is never
 * shown: the substituted line is withheld (it carries the result), and only
 * earlier steps' values are listed.
 *
 * Checking is client-side only: the expected value is already visible in the
 * full worked calculation, so nothing leaks — the point is doing the step,
 * not hiding the number. Nothing is recorded server-side; this is practice,
 * not a lesson gate. The user can leave at any time ("Show the full
 * calculation") and the normal wizard result is right there.
 */
export function GuidedSolvePanel({
  example,
  onExit,
}: {
  example: WorkedExample;
  onExit: () => void;
}) {
  const questions = useMemo(() => {
    return planGuidedSolve(example)
      .map((q) => ({ q, data: resolveTraceCheckpoint(example, q.stepIndex, q.type, q.key) }))
      .filter(
        (x): x is { q: GuidedQuestion; data: CheckpointData } => x.data !== null,
      );
  }, [example]);

  const [current, setCurrent] = useState(0);
  const [passed, setPassed] = useState<string[]>([]);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [firstTry, setFirstTry] = useState<string[]>([]);

  const done = current >= questions.length;
  const currentQ = !done ? questions[current] : null;

  const handlePass = (key: string, attempts: number) => {
    setPassed((p) => (p.includes(key) ? p : [...p, key]));
    if (attempts <= 1) setFirstTry((f) => (f.includes(key) ? f : [...f, key]));
    setCurrent((c) => c + 1);
  };
  const handleReveal = (key: string) => {
    setRevealed((r) => (r.includes(key) ? r : [...r, key]));
    setCurrent((c) => c + 1);
  };

  if (questions.length === 0) {
    return (
      <div className="space-y-3 rounded-lg border border-border p-4">
        <p className="text-sm font-semibold">Nothing to solve step by step here</p>
        <p className="text-sm text-muted">
          This calculation&apos;s worked steps carry no values or formulas the engine can check
          you against, so there is nothing to ask — the full calculation below has everything.
        </p>
        <button type="button" onClick={onExit} className="btn btn-primary h-10">
          Show the full calculation
        </button>
      </div>
    );
  }

  const stepOf = (q: GuidedQuestion) => example.steps[q.stepIndex];

  // Givens for the current step: the method's input parameters, plus the
  // values derived in the steps so far. Steps already asked about show in
  // the solved list above, so only the never-asked earlier steps are listed
  // here — their values are givens now, not answers. The current step's own
  // substituted line is deliberately NOT shown: it carries the result.
  const currentStepIndex = currentQ ? currentQ.q.stepIndex : -1;
  const askedStepIndices = useMemo(
    () => new Set(questions.slice(0, current).map(({ q }) => q.stepIndex)),
    [questions, current],
  );
  const givenParams = useMemo(
    () => (example.parameters ?? []).filter((p) => p.role === "given"),
    [example],
  );
  const earlierValues = useMemo(
    () =>
      example.steps
        .slice(0, currentStepIndex < 0 ? 0 : currentStepIndex)
        .map((step, index) => ({ step, index }))
        .filter(({ step, index }) => typeof step.value === "number" && !askedStepIndices.has(index)),
    [example, currentStepIndex, askedStepIndices],
  );

  return (
    <div className="space-y-4">
      {/* Progress + exit */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="target" size={16} className="text-primary" /> Guided solve
          <span className="font-normal text-muted">
            {done ? (
              <>— all {questions.length} steps done</>
            ) : (
              <>
                — step {current + 1} of {questions.length} · {passed.length} correct
              </>
            )}
          </span>
        </p>
        <button type="button" onClick={onExit} className="btn btn-ghost h-9">
          Show the full calculation
        </button>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuenow={done ? questions.length : current}
        aria-valuemin={0}
        aria-valuemax={questions.length}
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${((done ? questions.length : current) / questions.length) * 100}%` }}
        />
      </div>

      {/* Steps solved so far — the derivation as built */}
      {current > 0 ? (
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-border bg-surface-2/40 p-3">
          {questions.slice(0, current).map(({ q, data }) => {
            const step = stepOf(q);
            const wasRevealed = revealed.includes(q.key);
            return (
              <div key={q.key} className="flex items-start gap-2 text-sm">
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                    wasRevealed ? "bg-surface-2 text-muted" : "bg-accent-soft text-accent"
                  }`}
                >
                  <Icon name="check" size={12} />
                </span>
                <div className="min-w-0">
                  <p className="font-medium leading-snug">
                    <ClauseText
                      text={step.label}
                      standardCode={example.provenance.standard}
                    />
                  </p>
                  {data.kind === "fill-value" ? (
                    <p className="text-muted">
                      <Math>{data.symbol}</Math> = {data.expected}
                      {data.unit ? ` ${data.unit}` : ""}
                      {wasRevealedSuffix(wasRevealed)}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Math className="text-muted">{data.choices[data.answerIndex]}</Math>
                      {wasRevealedSuffix(wasRevealed)}
                    </div>
                  )}
                  {/* The full worked step, now that it is solved: the
                    substituted line with the real numbers, so the student
                    sees how the numbers went in — not just the formula
                    they picked — plus any note the engine attached. */}
                  {step.substituted ? (
                    <div className="mono mt-1 whitespace-normal break-words text-xs text-muted">
                      <MonoTableLinks
                        text={step.substituted}
                        standardCode={example.provenance.standard}
                      />
                    </div>
                  ) : null}
                  {step.note ? (
                    step.advisory ? (
                      <div className="mt-1.5 rounded-md border border-info/40 bg-info-soft px-2.5 py-1.5">
                        <p className="flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-wider text-info">
                          <Icon name="info" size={12} />
                          Design advice
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-text">
                          <ClauseText
                            text={step.note}
                            standardCode={example.provenance.standard}
                          />
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-warning">
                        <ClauseText
                          text={step.note}
                          standardCode={example.provenance.standard}
                        />
                      </p>
                    )
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Givens — what you have to work with for this step */}
      {currentQ ? (
        <GivensCard example={example} givenParams={givenParams} earlierValues={earlierValues} />
      ) : null}

      {/* Current question, or the completion summary */}
      {currentQ ? (
        <GuidedQuestionCard
          key={currentQ.data.key}
          data={currentQ.data}
          step={stepOf(currentQ.q)}
          stepNumber={current + 1}
          total={questions.length}
          standardCode={example.provenance.standard}
          onPass={(attempts) => handlePass(currentQ.data.key, attempts)}
          onReveal={() => handleReveal(currentQ.data.key)}
        />
      ) : (
        <div className="rounded-lg border border-accent/40 bg-accent-soft/40 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-accent">
            <Icon name="check" size={16} /> You worked through all {questions.length} steps
          </p>
          <p className="mt-1.5 text-sm text-muted">
            {firstTry.length} correct on the first try
            {passed.length - firstTry.length > 0
              ? `, ${passed.length - firstTry.length} after a retry`
              : ""}
            {revealed.length > 0 ? `, ${revealed.length} shown` : ""}. Every value above came
            from the engine&apos;s own trace — the full calculation is below if you want to
            check anything again.
          </p>
          <button type="button" onClick={onExit} className="btn btn-primary mt-3 h-10">
            Show the full calculation
          </button>
        </div>
      )}
    </div>
  );
}

function wasRevealedSuffix(wasRevealed: boolean) {
  return wasRevealed ? <span className="text-xs text-faint"> · shown</span> : null;
}

/**
 * Givens — the numbers the current step is worked out from: the method's
 * input rows, the given (never derived) parameters, and the values of earlier
 * steps that were never asked about. Derived parameters are withheld — they
 * can be downstream results — and so is the current step's substituted line,
 * which carries its answer. The box scrolls internally so it never pushes
 * the question off a phone screen.
 */
function GivensCard({
  example,
  givenParams,
  earlierValues,
}: {
  example: WorkedExample;
  givenParams: NonNullable<WorkedExample["parameters"]>;
  earlierValues: { step: CalcStep; index: number }[];
}) {
  if (example.inputs.length === 0 && givenParams.length === 0 && earlierValues.length === 0) {
    return null;
  }
  return (
    <div className="rounded-lg border border-border bg-surface-2/40 p-3">
      <p className="flex items-center gap-2 text-xs font-semibold text-muted">
        <Icon name="book" size={14} /> What you have to work with
      </p>
      <p className="mt-0.5 text-xs text-faint">
        Inputs and values from earlier steps — work this step out from these, then check.
      </p>
      <div className="mt-2 max-h-40 space-y-1 overflow-y-auto text-sm">
        {example.inputs.map((row) => (
          <p key={row.label} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 flex-1 truncate text-muted">{row.label}</span>
            <span className="mono shrink-0 font-medium">{row.value}</span>
          </p>
        ))}
        {givenParams.map((p) => (
          <p key={p.symbol} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 flex-1 truncate">
              <Math>{p.symbol}</Math> <span className="text-muted">— {p.name}</span>
            </span>
            <span className="mono shrink-0 font-medium">
              {p.value ?? "—"}
              {p.unit ? ` ${displayUnit(p.unit)}` : ""}
            </span>
          </p>
        ))}
        {earlierValues.map(({ step, index }) => (
          <p key={index} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 flex-1 truncate text-muted">
              <ClauseText text={step.label} standardCode={example.provenance.standard} />
            </span>
            <span className="mono shrink-0 font-medium">
              {step.value}
              {step.unit ? ` ${displayUnit(step.unit)}` : ""}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

/** One guided question — owns its input/selection state, remounted per step.
 *  The card opens by teaching the step — its label, the clause it comes
 *  from, the quantity it finds — and only then asks. A student who has
 *  never seen the method should still know what this step is about. */
function GuidedQuestionCard({
  data,
  step,
  stepNumber,
  total,
  standardCode,
  onPass,
  onReveal,
}: {
  data: CheckpointData;
  step: CalcStep;
  stepNumber: number;
  total: number;
  standardCode: string;
  onPass: (attempts: number) => void;
  onReveal: () => void;
}) {
  const [input, setInput] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [wrong, setWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);

  // The quantity this step finds — the left-hand side of its first
  // equation. Naming it in the question ("which formula works out f_yd?")
  // is teaching, not leaking: the student still has to know the formula.
  const targetSymbol = equationSymbol(step.expression);

  const checkFill = () => {
    if (data.kind !== "fill-value") return;
    const n = Number(input.trim().replace(",", "."));
    if (input.trim() === "" || !Number.isFinite(n)) return;
    const next = attempts + 1;
    setAttempts(next);
    if (checkFillValue(n, data.expected)) onPass(next);
    else setWrong(true);
  };

  const checkPick = () => {
    if (data.kind !== "pick-formula" || selected === null) return;
    const next = attempts + 1;
    setAttempts(next);
    if (selected === data.answerIndex) onPass(next);
    else setWrong(true);
  };

  // What the wrongly picked formula is actually for — so a wrong guess
  // teaches the difference instead of just failing. Falls back to the
  // generic message when the labels are unavailable.
  const wrongLabel =
    data.kind === "pick-formula" && selected !== null
      ? (data.choiceLabels?.[selected] ?? null)
      : null;

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      {/* What this step is about — before any asking. */}
      <p className="text-sm font-semibold leading-snug">
        Step {stepNumber} of {total} —{" "}
        <ClauseText text={step.label} standardCode={standardCode} />
      </p>
      {step.citation ? (
        <p className="mt-0.5 text-xs text-muted">
          From <ClauseText text={step.citation} standardCode={standardCode} />
        </p>
      ) : null}
      {targetSymbol ? (
        <p className="mt-1.5 text-sm text-muted">
          This step finds <Math>{targetSymbol}</Math>
          {step.unit ? <> ({displayUnit(step.unit)})</> : null}.
        </p>
      ) : null}
      {step.note ? (
        <p className="mt-1 text-xs text-warning">
          <ClauseText text={step.note} standardCode={standardCode} />
        </p>
      ) : null}

      <p className="mt-3 flex items-center gap-2 text-xs font-medium text-faint">
        <Icon name="target" size={14} /> Your turn
      </p>

      {data.kind === "fill-value" ? (
        <>
          <div className="mt-2 overflow-x-auto rounded-md border border-border bg-surface-2/50 px-3 py-2">
            <Math display className="block text-text">
              {data.expression}
            </Math>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm">
              <Math>{data.symbol}</Math> =
            </span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setWrong(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  checkFill();
                }
              }}
              aria-label={`Value for ${data.label}`}
              placeholder="?"
              className="h-10 w-28 rounded-md border border-border bg-surface px-3 text-sm text-text placeholder:text-faint focus:border-primary focus:outline-none"
            />
            {data.unit ? <span className="text-sm text-muted">{data.unit}</span> : null}
            <button type="button" onClick={checkFill} className="btn btn-primary h-10 px-4">
              Check
            </button>
            <button type="button" onClick={onReveal} className="btn btn-ghost h-10 px-3">
              Show answer
            </button>
          </div>
          {wrong ? (
            <p className="mt-2 text-sm text-danger">
              Not quite — check the step and try again. The value comes from the engine&apos;s
              own calculation.
            </p>
          ) : null}
        </>
      ) : (
        <>
          <p className="mt-2 text-sm font-semibold">
            Which formula works out{" "}
            {targetSymbol ? (
              <>
                <Math>{targetSymbol}</Math>?
              </>
            ) : (
              "this step?"
            )}
          </p>
          <div className="mt-3 space-y-2" role="group" aria-label="Formula choices">
            {data.choices.map((latex, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setSelected(i);
                  setWrong(false);
                }}
                aria-pressed={selected === i}
                className={`block w-full overflow-x-auto rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  selected === i
                    ? "border-primary bg-primary-soft/40"
                    : "border-border bg-surface hover:border-primary/50"
                }`}
              >
                <Math className="text-text">{latex}</Math>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={checkPick}
              disabled={selected === null}
              className="btn btn-primary h-10 px-4 disabled:opacity-60"
            >
              Check
            </button>
            <button type="button" onClick={onReveal} className="btn btn-ghost h-10 px-3">
              Show answer
            </button>
          </div>
          {wrong ? (
            <p className="mt-2 text-sm text-danger">
              {wrongLabel ? (
                <>
                  Not that one — that formula finds{" "}
                  <ClauseText text={wrongLabel} standardCode={standardCode} />. This
                  step finds{" "}
                  <ClauseText text={data.label} standardCode={standardCode} /> — try
                  another.
                </>
              ) : (
                "Not that one — try another. Each formula belongs to a different step of this calculation."
              )}
            </p>
          ) : null}
        </>
      )}

      {attempts > 0 ? (
        <p className="mt-2 text-xs text-faint">
          {attempts} {attempts === 1 ? "attempt" : "attempts"} on this step.
        </p>
      ) : null}
    </div>
  );
}
