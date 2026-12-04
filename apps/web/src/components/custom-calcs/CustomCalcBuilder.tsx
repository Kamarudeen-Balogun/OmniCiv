"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  SAMPLE_CUSTOM_DEFINITION,
  validateDefinition,
  type CustomCheck,
  type CustomDefinition,
  type CustomInput,
  type CustomStep,
} from "@/lib/compute/custom-formula";
import { NumberField } from "@/components/analyses/NumberField";
import { saveCustomCalcAction } from "@/app/(app)/custom-calcs/actions";
import { CustomCalcActions } from "@/components/custom-calcs/CustomCalcActions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Icon } from "@/components/ui/Icon";

/**
 * CustomCalcBuilder — the form for a user-defined formula. Named inputs
 * (value + unit), steps (one expression each, over the inputs and earlier
 * steps, with a declared result unit) and optional boolean checks.
 *
 * Nothing here computes: Save validates the shape, stores the definition,
 * and the detail page runs it through the Python engine. A bad formula
 * (wrong units, unknown name, division by zero) is refused by the engine
 * with a named error — never answered wrong.
 *
 * Mobile-first: every row stacks, inputs are full-width, add/remove are
 * thumb-sized buttons.
 */

function newInput(n: number): CustomInput {
  return { key: `x${n}`, label: "", value: 0, unit: "" };
}
function newStep(n: number): CustomStep {
  return { key: `y${n}`, label: "", expression: "", unit: "" };
}
function newCheck(): CustomCheck {
  return { name: "", expression: "", message: "" };
}

export function CustomCalcBuilder({
  calcId,
  initialName,
  initialDescription,
  initialDefinition,
  projects,
}: {
  calcId?: string;
  initialName: string;
  initialDescription: string;
  initialDefinition: CustomDefinition;
  projects?: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [definition, setDefinition] = useState<CustomDefinition>(initialDefinition);
  // The values this calc was saved with, captured once on mount — the
  // "range it was built for" is derived from them (shutdown re-run
  // improvement, Zainab): an input edited to 2× or more, or half or less,
  // of its saved value warns inline. No invented range: the calc carries
  // no range of its own, so the saved value is the honest baseline, and a
  // saved 0 has no meaningful ratio and never warns.
  const savedValuesRef = useRef<(number | null)[]>(initialDefinition.inputs.map((i) => i.value));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  // Synchronous double-submit guard: the Save button's disabled={saving}
  // only takes effect after a re-render, so two clicks in the same tick
  // could both fire save(). The ref flips synchronously, so the second
  // click returns before any work starts (ChatThread's sendingRef pattern).
  const savingRef = useRef(false);
  const [sampleConfirmOpen, setSampleConfirmOpen] = useState(false);

  /**
   * Read the values the fields actually show right now. A field's value can
   * reach the DOM without React's onChange firing — browser autofill,
   * accessibility fill and scripted input all set the value directly, and
   * React's input-value tracker then sees no change on the input event, so
   * the handler never runs. State then still holds the old value while the
   * field shows the new one, and saving state alone would silently persist
   * the stale value (an edit that displayed 10 was saved as −8, and the
   * engine re-ran on −8). The save reads the live DOM values and syncs
   * state to them first, so what is saved is what is shown. Fields that
   * cannot be found in the DOM fall back to state, so a normal typed edit
   * (where state and DOM agree) behaves exactly as before.
   */
  function readLive(): { name: string; description: string; definition: CustomDefinition } {
    const root = rootRef.current;
    const field = (label: string): string | null => {
      const el = root?.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
      return el ? el.value : null;
    };
    const byId = (id: string): string | null => {
      const el = root?.querySelector<HTMLInputElement>(`#${id}`);
      return el ? el.value : null;
    };
    const str = (raw: string | null, fallback: string): string => raw ?? fallback;
    // A live DOM value for a NumberField is its draft text: "" means the
    // field is empty (null, never a silent 0); junk or a lone "-" is not a
    // number either, so it reads as null and validation says so.
    const num = (raw: string | null, fallback: number | null): number | null => {
      if (raw == null) return fallback;
      if (raw.trim() === "") return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : null;
    };
    return {
      name: str(byId("cc-name"), name),
      description: str(byId("cc-desc"), description),
      definition: {
        title: str(byId("cc-title"), definition.title),
        inputs: definition.inputs.map((inp, i) => ({
          key: str(field(`Input ${i + 1} key`), inp.key),
          label: str(field(`Input ${i + 1} label`), inp.label),
          value: num(field(`Input ${i + 1} value`), inp.value),
          unit: str(field(`Input ${i + 1} unit`), inp.unit),
        })),
        steps: definition.steps.map((step, i) => ({
          key: str(field(`Step ${i + 1} key`), step.key),
          label: str(field(`Step ${i + 1} label`), step.label),
          expression: str(field(`Step ${i + 1} expression`), step.expression),
          unit: str(field(`Step ${i + 1} unit`), step.unit),
        })),
        checks: definition.checks.map((check, i) => ({
          name: str(field(`Check ${i + 1} name`), check.name),
          expression: str(field(`Check ${i + 1} expression`), check.expression),
          message: str(field(`Check ${i + 1} message`), check.message),
        })),
      },
    };
  }

  const setInputs = (inputs: CustomInput[]) => setDefinition((d) => ({ ...d, inputs }));
  const setSteps = (steps: CustomStep[]) => setDefinition((d) => ({ ...d, steps }));
  const setChecks = (checks: CustomCheck[]) => setDefinition((d) => ({ ...d, checks }));

  /**
   * Is the builder holding anything the user typed that isn't saved yet?
   * Compared against the props the builder opened with, using the live DOM
   * values (see readLive) so a typed-but-unflushed field still counts.
   * The definition is normalised field-by-field first: the stored JSON's
   * key order can differ from the form's, and that alone must not read
   * as a draft.
   */
  function normalizeDefinition(d: CustomDefinition): CustomDefinition {
    return {
      title: d.title,
      inputs: d.inputs.map((i) => ({ key: i.key, label: i.label, value: i.value, unit: i.unit })),
      steps: d.steps.map((s) => ({
        key: s.key,
        label: s.label,
        expression: s.expression,
        unit: s.unit,
      })),
      checks: d.checks.map((c) => ({ name: c.name, expression: c.expression, message: c.message })),
    };
  }

  function isDirty(): boolean {
    const live = readLive();
    if (live.name.trim() !== initialName.trim()) return true;
    if (live.description.trim() !== initialDescription.trim()) return true;
    return (
      JSON.stringify(normalizeDefinition(live.definition)) !==
      JSON.stringify(normalizeDefinition(initialDefinition))
    );
  }

  function loadSample() {
    setDefinition(SAMPLE_CUSTOM_DEFINITION);
    setError(null);
  }

  /** "Load sample" replaces the whole definition, so a dirty draft gets a
   *  ConfirmDialog first; a blank/pristine builder loads it straight away. */
  function trySample() {
    if (isDirty()) setSampleConfirmOpen(true);
    else loadSample();
  }

  async function save() {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      setError(null);
      setSaved(false);
      // Read the live field values (see readLive) and sync state to them, so
      // the definition being validated and saved is the one on screen.
      const live = readLive();
      setName(live.name);
      setDescription(live.description);
      setDefinition(live.definition);
      const problems = validateDefinition(live.definition);
      if (!live.name.trim()) problems.unshift("Give the calculation a name.");
      if (problems.length > 0) {
        setError(problems[0]);
        return;
      }
      setSaving(true);
      const res = await saveCustomCalcAction({
        id: calcId,
        name: live.name.trim(),
        description: live.description.trim(),
        definition: live.definition,
      });
      setSaving(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
      if (!calcId) router.push(`/custom-calcs/${res.id}`);
      else router.refresh();
    } finally {
      savingRef.current = false;
    }
  }

  return (
    <div className="space-y-5" ref={rootRef}>
      {calcId && projects && (
        <CustomCalcActions
          calcId={calcId}
          calcName={name}
          definition={definition}
          projects={projects}
          getLiveDefinition={() => readLive().definition}
        />
      )}
      {calcId && <h2 className="text-lg font-semibold">Edit the definition</h2>}
      <div className="card space-y-3 p-4">
        <div>
          <label htmlFor="cc-name" className="mb-1 block text-sm font-medium">Name</label>
          <input
            id="cc-name"
            className="input h-10 w-full"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Retaining wall — overturning check"
          />
        </div>
        <div>
          <label htmlFor="cc-desc" className="mb-1 block text-sm font-medium">Description <span className="text-muted">(optional)</span></label>
          <input
            id="cc-desc"
            className="input h-10 w-full"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What this formula is for"
          />
        </div>
        <div>
          <label htmlFor="cc-title" className="mb-1 block text-sm font-medium">Calculation title</label>
          <input
            id="cc-title"
            className="input h-10 w-full"
            value={definition.title}
            onChange={(e) => setDefinition((d) => ({ ...d, title: e.target.value }))}
            placeholder="e.g. Beam moment — wL²/8"
          />
        </div>
      </div>

      <section className="card space-y-3 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-medium">Inputs</h2>
          <p className="text-xs text-muted">Named values with units — the only names a step can use.</p>
        </div>
        {definition.inputs.map((inp, i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-subtle p-3 sm:grid-cols-[1fr_2fr_1fr_1fr_auto]">
            <input
              className="input h-10 w-full font-mono"
              value={inp.key}
              aria-label={`Input ${i + 1} key`}
              placeholder="key"
              onChange={(e) => setInputs(definition.inputs.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))}
            />
            <input
              className="input h-10 w-full"
              value={inp.label}
              aria-label={`Input ${i + 1} label`}
              placeholder="Label"
              onChange={(e) => setInputs(definition.inputs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
            />
            <NumberField
              className="input h-10 w-full"
              step="any"
              value={inp.value}
              aria-label={`Input ${i + 1} value`}
              placeholder="Value"
              onChange={(n) =>
                setInputs(
                  definition.inputs.map((x, j) =>
                    j === i ? { ...x, value: n } : x,
                  ),
                )
              }
            />
            <input
              className="input h-10 w-full font-mono"
              value={inp.unit}
              aria-label={`Input ${i + 1} unit`}
              placeholder="Unit, e.g. kN/m"
              onChange={(e) => setInputs(definition.inputs.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)))}
            />
            <button
              type="button"
              className="btn btn-ghost h-10 text-danger disabled:opacity-40"
              disabled={definition.inputs.length <= 1}
              onClick={() => setInputs(definition.inputs.filter((_, j) => j !== i))}
              aria-label={`Remove input ${i + 1}`}
            >
              <Icon name="x" size={17} />
            </button>
            {(() => {
              const saved = savedValuesRef.current[i];
              if (saved == null || saved === 0 || inp.value == null) return null;
              if (!Number.isFinite(saved) || !Number.isFinite(inp.value)) return null;
              const ratio = inp.value / saved;
              if (ratio < 2 && ratio > 0.5) return null;
              return (
                <p className="text-xs text-warning sm:col-span-5" role="alert">
                  Outside the range this calc was built for — {inp.label || inp.key} was saved as{" "}
                  {saved} {inp.unit}, now {inp.value} {inp.unit} ({ratio.toFixed(1)}×). The formula
                  still runs, but check the result still applies at this size.
                </p>
              );
            })()}
          </div>
        ))}
        <button
          type="button"
          className="btn btn-ghost h-10"
          onClick={() => setInputs([...definition.inputs, newInput(definition.inputs.length + 1)])}
        >
          <Icon name="plus" size={16} /> Add input
        </button>
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-medium">Steps</h2>
          <p className="text-xs text-muted">One expression each — inputs and earlier steps only.</p>
        </div>
        <p className="text-xs text-muted">
          Use + − × ÷, powers (L ** 2), parentheses and sqrt, log, sin, cos, abs, min, max. A bare number in a
          check is read in the compared quantity&apos;s units. The engine refuses a step whose units don&apos;t
          work — it never guesses.
        </p>
        {definition.steps.map((step, i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-subtle p-3 sm:grid-cols-[1fr_2fr_2fr_1fr_auto]">
            <input
              className="input h-10 w-full font-mono"
              value={step.key}
              aria-label={`Step ${i + 1} key`}
              placeholder="key"
              onChange={(e) => setSteps(definition.steps.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))}
            />
            <input
              className="input h-10 w-full"
              value={step.label}
              aria-label={`Step ${i + 1} label`}
              placeholder="Label"
              onChange={(e) => setSteps(definition.steps.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
            />
            <input
              className="input h-10 w-full font-mono"
              value={step.expression}
              aria-label={`Step ${i + 1} expression`}
              placeholder="e.g. w * L ** 2 / 8"
              onChange={(e) => setSteps(definition.steps.map((x, j) => (j === i ? { ...x, expression: e.target.value } : x)))}
            />
            <input
              className="input h-10 w-full font-mono"
              value={step.unit}
              aria-label={`Step ${i + 1} result unit`}
              placeholder="Result unit"
              onChange={(e) => setSteps(definition.steps.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)))}
            />
            <button
              type="button"
              className="btn btn-ghost h-10 text-danger disabled:opacity-40"
              disabled={definition.steps.length <= 1}
              onClick={() => setSteps(definition.steps.filter((_, j) => j !== i))}
              aria-label={`Remove step ${i + 1}`}
            >
              <Icon name="x" size={17} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-ghost h-10"
          onClick={() => setSteps([...definition.steps, newStep(definition.steps.length + 1)])}
        >
          <Icon name="plus" size={16} /> Add step
        </button>
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-medium">Checks <span className="text-muted">(optional)</span></h2>
          <p className="text-xs text-muted">True/false comparisons on the results.</p>
        </div>
        {definition.checks.map((check, i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-subtle p-3 sm:grid-cols-[2fr_2fr_2fr_auto]">
            <input
              className="input h-10 w-full"
              value={check.name}
              aria-label={`Check ${i + 1} name`}
              placeholder="Name"
              onChange={(e) => setChecks(definition.checks.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
            />
            <input
              className="input h-10 w-full font-mono"
              value={check.expression}
              aria-label={`Check ${i + 1} expression`}
              placeholder="e.g. M <= 100"
              onChange={(e) => setChecks(definition.checks.map((x, j) => (j === i ? { ...x, expression: e.target.value } : x)))}
            />
            <input
              className="input h-10 w-full"
              value={check.message}
              aria-label={`Check ${i + 1} message`}
              placeholder="What it means when it fails"
              onChange={(e) => setChecks(definition.checks.map((x, j) => (j === i ? { ...x, message: e.target.value } : x)))}
            />
            <button
              type="button"
              className="btn btn-ghost h-10 text-danger"
              onClick={() => setChecks(definition.checks.filter((_, j) => j !== i))}
              aria-label={`Remove check ${i + 1}`}
            >
              <Icon name="x" size={17} />
            </button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost h-10" onClick={() => setChecks([...definition.checks, newCheck()])}>
          <Icon name="plus" size={16} /> Add check
        </button>
      </section>

      {error && (
        <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm">
          Saved — the result above is the engine&apos;s fresh run of this definition.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary min-h-10 disabled:opacity-60" disabled={saving} onClick={save}>
          {saving ? "Saving…" : calcId ? "Save & re-run" : "Save & run"}
        </button>
        <button type="button" className="btn btn-ghost min-h-10" onClick={trySample}>
          Load sample
        </button>
      </div>
      <ConfirmDialog
        open={sampleConfirmOpen}
        onClose={() => setSampleConfirmOpen(false)}
        onConfirm={() => {
          setSampleConfirmOpen(false);
          loadSample();
        }}
        title="Replace your draft with the sample?"
        description="Your current calculation will be replaced by the sample beam moment (wL²/8). Anything you typed will be lost."
        confirmLabel="Load sample"
        tone="danger"
      />
    </div>
  );
}
