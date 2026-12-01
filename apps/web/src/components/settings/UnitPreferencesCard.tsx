"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import {
  UNIT_KINDS,
  UNIT_KIND_IDS,
  resolvedUnits,
  type UnitKindId,
  type UnitPreferences,
  type UnitSystem,
} from "@/lib/units";
import { updateUnitPreferencesAction } from "@/app/(app)/settings/actions";

const INPUT =
  "mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary";

/**
 * Unit preferences card in Settings — the system picker (Metric / Imperial)
 * plus a per-quantity default for every kind the engine emits. A kind left
 * on "System default" follows the system at the same scale (mm → in, m →
 * ft, kPa → psi — never mm → ft); picking a unit forces the whole kind
 * into it, and the card says so.
 *
 * Honest scope, stated on the card: headline results and the report
 * documents built from them show these units. The worked calculation keeps
 * the engine's units so every number stays checkable by hand, and wizard
 * inputs that offer a unit choice (truss, frame, horizontal curve, load
 * combinations) default to these — inputs typed in metres stay in metres.
 * When the database column isn't there yet (migration pending) the save
 * fails honestly with the error instead of pretending it stuck.
 */
export function UnitPreferencesCard({ initial }: { initial: UnitPreferences }) {
  const router = useRouter();
  const toast = useToast();
  const [system, setSystem] = useState<UnitSystem>(initial.system);
  const [overrides, setOverrides] = useState<Partial<Record<UnitKindId, string>>>(
    initial.overrides,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const dirty =
    system !== initial.system ||
    UNIT_KIND_IDS.some((k) => (overrides[k] ?? undefined) !== (initial.overrides[k] ?? undefined));

  // What each kind currently resolves to, for the "System default (…)" labels.
  const effective = resolvedUnits({ system, overrides });

  function setOverride(kind: UnitKindId, value: string) {
    setOverrides((prev) => {
      const next = { ...prev };
      if (value === "") delete next[kind];
      else next[kind] = value;
      return next;
    });
  }

  function save() {
    if (!dirty || pending) return;
    setError(null);
    start(async () => {
      const res = await updateUnitPreferencesAction({ system, overrides });
      if (res.ok) {
        toast.success("Unit preferences saved", system === "metric" ? "Metric (SI)" : "Imperial (US)");
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-sm font-semibold">Units</h2>
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
            <Icon name="ruler" size={14} />
            {system === "metric" ? "Metric (SI)" : "Imperial (US)"}
          </span>
          <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="border-t border-border p-4">
        <p className="text-sm text-muted">
          How headline results and report documents show units. The worked calculation keeps the
          engine&apos;s units so every number stays checkable by hand, and wizard inputs that
          offer a unit choice default to these — inputs typed in metres stay in metres.
        </p>

        <div className="mt-3 flex gap-2" role="group" aria-label="Unit system">
          {(["metric", "imperial"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSystem(s)}
              disabled={pending}
              aria-pressed={system === s}
              className={`btn h-9 flex-1 ${system === s ? "btn-primary" : "btn-soft"}`}
            >
              {s === "metric" ? "Metric (SI)" : "Imperial (US)"}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {UNIT_KIND_IDS.map((kind) => {
            const def = UNIT_KINDS[kind];
            const options = [...def.metric, ...def.imperial];
            return (
              <label key={kind} className="block text-sm">
                <span className="text-xs font-medium text-faint">{def.label}</span>
                <select
                  className={INPUT}
                  value={overrides[kind] ?? ""}
                  onChange={(e) => setOverride(kind, e.target.value)}
                  disabled={pending}
                  aria-label={`${def.label} unit`}
                >
                  <option value="">System default ({effective[kind]})</option>
                  {options.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>

        <p className="mt-3 text-xs text-faint">
          A per-quantity pick forces the whole kind into that unit — a length of 0.791&nbsp;mm
          shows as 0.0026&nbsp;ft if you pick feet. Leave it on System default to keep the
          scale the engine chose (mm → in, m → ft).
        </p>

        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={save}
            disabled={!dirty || pending}
            className="btn btn-primary h-9 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save units"}
          </button>
          {dirty ? (
            <span className="text-xs text-muted">Unsaved changes</span>
          ) : (
            <span className="text-xs text-faint">Saved</span>
          )}
        </div>
      </div>
    </details>
  );
}
