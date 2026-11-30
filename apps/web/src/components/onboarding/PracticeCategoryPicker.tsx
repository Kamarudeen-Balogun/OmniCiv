"use client";

import { Icon } from "@/components/ui/Icon";
import { PRACTICE_CATEGORIES, type PracticeCategoryId } from "@/lib/data/practice-categories";

/**
 * PracticeCategoryPicker — the radio group for choosing a region/standards
 * pack. Shared by the signup form, the dashboard checklist and Settings, so
 * the choice always looks and means the same thing in all three places.
 *
 * Presentational only: the caller owns the value and the save. `allowClear`
 * adds a "No preference" option (Settings only) that clears the stored choice.
 */
export function PracticeCategoryPicker({
  value,
  onChange,
  allowClear = false,
  disabled = false,
  name,
}: {
  value: PracticeCategoryId | null;
  onChange: (id: PracticeCategoryId | null) => void;
  allowClear?: boolean;
  disabled?: boolean;
  /** radio group name — must be unique per page when several pickers render. */
  name: string;
}) {
  return (
    <div className="space-y-2" role="radiogroup" aria-label="Practice category">
      {PRACTICE_CATEGORIES.map((c) => {
        const selected = value === c.id;
        return (
          <label
            key={c.id}
            className={[
              "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors",
              selected
                ? "border-primary bg-primary-soft"
                : "border-border hover:border-border-strong",
              disabled ? "cursor-default opacity-60" : "",
            ].join(" ")}
          >
            <input
              type="radio"
              name={name}
              checked={selected}
              disabled={disabled}
              onChange={() => onChange(c.id)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 font-medium">
                <Icon name="globe" size={14} className="shrink-0 text-faint" />
                {c.name}
              </span>
              <span className="mt-0.5 block text-xs leading-snug text-muted">{c.blurb}</span>
            </span>
          </label>
        );
      })}
      {allowClear ? (
        <label
          className={[
            "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors",
            value === null
              ? "border-primary bg-primary-soft"
              : "border-border hover:border-border-strong",
            disabled ? "cursor-default opacity-60" : "",
          ].join(" ")}
        >
          <input
            type="radio"
            name={name}
            checked={value === null}
            disabled={disabled}
            onChange={() => onChange(null)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
          />
          <span className="min-w-0">
            <span className="font-medium">No preference</span>
            <span className="mt-0.5 block text-xs leading-snug text-muted">
              Show everything in the usual order — no pack highlighted.
            </span>
          </span>
        </label>
      ) : null}
    </div>
  );
}
