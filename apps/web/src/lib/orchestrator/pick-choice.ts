/**
 * Choice-shape normalisation — the trust boundary for the method
 * picker's `choice` object.
 *
 * The orchestrator's /pick-method builds a family choice in code
 * (_build_choice in services/orchestrator/src/pick.py) and each option
 * carries ONLY methodKey, name, recommended, reason and code — NO
 * `fits` and NO `blurb`. The chat renders a choice turn with
 * `<ClauseText text={o.fits} />`, and ClauseText does
 * `text.split("\n")` — so an orchestrator-built choice threw a
 * TypeError during render, straight into the "Something went wrong"
 * error page. Live crash 2026-12-06 ~06:11 WAT: the flexure question
 * ("Design the tension steel for a singly reinforced concrete beam…")
 * took the confident route, the orchestrator answered with the beam
 * family choice, and the first render threw; the retry took the
 * low-confidence path, whose locally built choice carries `fits`, and
 * passed. A live /pick-method call with the exact question confirmed
 * it: all three options came back with keys
 * [methodKey,name,recommended,reason,code], fits undefined.
 *
 * The pick response is untrusted input, so it is normalised HERE, at
 * the single entry point (callPickMethod in pick.ts) — no malformed
 * choice can ever reach a render. An option with no methodKey is
 * dropped; a choice with no usable options is dropped (the caller
 * then declines honestly); `fits` falls back to the option's own
 * blurb, then its reason — the family text the orchestrator already
 * puts there — so the display keeps the method description instead
 * of a blank line. `factors` defaults to [] (the renderer reads
 * .length on it), `code` falls back to the request code.
 *
 * Pure — no server-only import, so the smoke runs under plain tsx.
 */

/** One option in a "which type?" choice — the shape the chat renders. */
export type PickChoiceOption = {
  methodKey: string;
  name: string;
  blurb: string;
  fits: string;
  code: string;
  recommended: boolean;
  reason: string;
  /** Wizard link, when the option is a catalog method with no
   *  bulk-form spec — the caller opens it instead of a form. */
  href?: string | null;
};

/** One choice-changing factor — the values the user already stated. */
export type PickChoiceFactor = {
  name: string;
  label: string;
  unit: string;
  param?: string;
  value?: number | string;
};

export type PickChoice = {
  family: string;
  question: string;
  options: PickChoiceOption[];
  factors: PickChoiceFactor[];
};

function asNonEmptyString(v: unknown): string | null {
  return typeof v === "string" && v ? v : null;
}

/** Normalise an untrusted orchestrator `choice` into the shape the
 *  chat renders, or null when nothing usable survives. Never throws. */
export function normalizeChoice(raw: unknown, code: string): PickChoice | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const c = raw as Record<string, unknown>;
  const options: PickChoiceOption[] = [];
  if (Array.isArray(c.options)) {
    for (const item of c.options) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const o = item as Record<string, unknown>;
      if (typeof o.methodKey !== "string" || !o.methodKey) continue;
      const reason = asNonEmptyString(o.reason) ?? "";
      const blurb = asNonEmptyString(o.blurb) ?? "";
      // The orchestrator sends no `fits`: fall back to its blurb,
      // then its reason (which _build_choice fills from the family
      // option's own fits text), so the option always has a line.
      // (blurb is "" when absent — `||`, not `??`, so an empty
      // blurb still falls through to the reason.)
      const fits = asNonEmptyString(o.fits) ?? (blurb || reason);
      options.push({
        methodKey: o.methodKey,
        name: asNonEmptyString(o.name) ?? o.methodKey,
        blurb,
        fits,
        code: asNonEmptyString(o.code) ?? code,
        recommended: o.recommended === true,
        reason,
        ...(typeof o.href === "string" || o.href === null ? { href: o.href as string | null } : {}),
      });
    }
  }
  if (options.length === 0) return null;
  const factors: PickChoiceFactor[] = [];
  if (Array.isArray(c.factors)) {
    for (const item of c.factors) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const f = item as Record<string, unknown>;
      const name = asNonEmptyString(f.name) ?? "";
      factors.push({
        name,
        label: asNonEmptyString(f.label) ?? name,
        unit: asNonEmptyString(f.unit) ?? "",
        ...(typeof f.param === "string" ? { param: f.param } : {}),
        ...(typeof f.value === "number" ||
        (typeof f.value === "string" && f.value)
          ? { value: f.value }
          : {}),
      });
    }
  }
  return {
    family: asNonEmptyString(c.family) ?? "",
    question: asNonEmptyString(c.question) ?? "Which calculation did you mean?",
    options,
    factors,
  };
}

/** The choice list is ranked: the recommended option first, the rest
 *  in their given order (live 2026-12-04 18:30: a family choice kept
 *  family order, so the recommendation sat 2nd and the owner read the
 *  LAST item as the recommendation). The render numbers the options
 *  in this order and the ranking answer counts positions in it, so
 *  stored order must be display order. A choice with no recommendation
 *  keeps its given order — the sort is a no-op there. Total: a
 *  non-array options list (untrusted input) sorts to []. */
export function sortChoiceRecommendedFirst(choice: PickChoice): PickChoice {
  return {
    ...choice,
    options: Array.isArray(choice.options)
      ? [...choice.options].sort((a, b) => Number(b.recommended) - Number(a.recommended))
      : [],
  };
}
