import { useEffect, useState, type InputHTMLAttributes } from "react";
import { formatNumberValue, parseNumberDraft } from "./numberInput";

/**
 * NumberField — the ONE number input for the wizard (and any later form).
 *
 * Usage:
 *   const [fck, setFck] = useState<number | null>(25);
 *   <NumberField value={fck} onChange={setFck} step="1" min={0}
 *     className="mono mt-1 h-9 w-full ..." />
 *
 * Why not a plain `<input type="number" value={n} onChange={e =>
 * setN(Number(e.target.value))} />`? `Number("")` is 0, so clearing a
 * pre-filled field instantly re-rendered a 0 that would not delete until a
 * digit was typed. NumberField instead:
 * - holds the in-progress text as a STRING draft, so empty stays empty
 *   while typing (and partial input like `"1."` or `"-"` is never clobbered);
 * - commits a number — or null for empty — to the parent on real input
 *   (`parseNumberDraft` in numberInput.ts owns the exact rules);
 * - syncs the draft when the committed value changes from OUTSIDE
 *   (prefill / refill / reset), but only when the draft no longer parses
 *   to that value, so mid-typing text is never overwritten.
 *
 * The input renders as `type="text" inputMode="decimal"` rather than
 * `type="number"`: a controlled number input's `e.target.value` is
 * sanitised by the browser (`"-"` and `"1e"` read back as `""`), which
 * would swallow minus signs and break the draft. `inputMode="decimal"`
 * keeps the numeric keyboard on phones; styling is unchanged (same
 * className as before) and `step` / `min` / `max` still pass through.
 * One trade-off: the native desktop spinner arrows go away (unused on the
 * owner's phone), and iOS's decimal keyboard has no minus key — negative
 * values (curve grades, coordinates) are typed on Android / desktop.
 */
export type NumberFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange" | "defaultValue"
> & {
  /** Committed value: a number, or null when the field is empty. */
  value: number | null;
  /** Fires with the committed number, or null when the field is cleared. */
  onChange: (value: number | null) => void;
};

export function NumberField({ value, onChange, ...rest }: NumberFieldProps) {
  const [draft, setDraft] = useState(() => formatNumberValue(value));

  // Sync the draft when the committed value changes from outside (prefill,
  // refill, reset): only when the draft no longer parses to that value, so
  // mid-typing drafts ("1.", "-") are never clobbered. The draft is
  // intentionally not a dependency — syncing runs only on external change.
  useEffect(() => {
    const parsed = parseNumberDraft(draft);
    if (parsed !== undefined && parsed !== value) {
      setDraft(formatNumberValue(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      value={draft}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const parsed = parseNumberDraft(raw);
        if (parsed !== undefined) onChange(parsed);
      }}
    />
  );
}
