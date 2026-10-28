"use client";

import {
  defaultTrussInputs,
  trussInputError,
  type TrussInputs as InputValue,
} from "@/lib/compute/truss-inputs";

const field =
  "min-h-11 w-full rounded-md border border-border bg-surface px-2 py-2 text-sm text-text";
const button =
  "min-h-11 rounded-md border border-border px-3 py-2 text-sm hover:bg-surface-2";
const display = (n: number | null | undefined) =>
  n != null && Number.isFinite(n) ? n : "";

export function TrussInputs({
  value: v,
  onChange,
}: {
  value: InputValue;
  onChange: (v: InputValue) => void;
}) {
  const update = (patch: Partial<InputValue>) => onChange({ ...v, ...patch });
  const error = trussInputError(v);
  const jointOptions = (
    <>
      <option value="">Choose joint</option>
      {v.trussJoints.map((j, i) => (
        <option key={i} value={j.name}>
          {j.name || `Joint ${i + 1}`}
        </option>
      ))}
    </>
  );
  function rename(index: number, name: string) {
    const old = v.trussJoints[index].name;
    update({
      trussJoints: v.trussJoints.map((j, i) =>
        i === index ? { ...j, name } : j,
      ),
      trussMembers: v.trussMembers.map((m) => ({
        start: m.start === old ? name : m.start,
        end: m.end === old ? name : m.end,
      })),
      trussLoads: v.trussLoads.map((l) => ({
        ...l,
        joint: l.joint === old ? name : l.joint,
      })),
      trussSectionMember:
        (v.trussSectionMember?.map((n) => (n === old ? name : n)) as
          [string, string] | undefined) ?? null,
    });
  }
  return (
    <section className="space-y-6" aria-label="Truss inputs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Joints, members and loads</h2>
        <button
          type="button"
          className={button}
          onClick={() => onChange(defaultTrussInputs())}
        >
          Load worked example
        </button>
      </div>
      <p className="text-sm text-muted">
        Enter a planar pin-jointed truss. Coordinates use x right and y up;
        downward loads have negative Fy. Loads act at joints. This analysis
        reports axial forces and reactions; it does not check member capacity or
        deflection.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-1 text-sm">
          Method
          <select
            className={field}
            value={v.trussMethod}
            onChange={(e) =>
              update({
                trussMethod: e.target.value as InputValue["trussMethod"],
              })
            }
          >
            <option value="joints">Method of joints</option>
            <option value="both">Joints + section check</option>
            <option value="sections">
              Section check (with joint solution)
            </option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          Coordinate unit
          <select
            className={field}
            value={v.trussLengthUnit}
            onChange={(e) => update({ trussLengthUnit: e.target.value })}
          >
            {["m", "mm", "ft", "in"].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          Force unit
          <select
            className={field}
            value={v.trussForceUnit}
            onChange={(e) => update({ trussForceUnit: e.target.value })}
          >
            {["kN", "N", "lbf", "kip"].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-xs text-faint">
        Changing a unit reinterprets the entered numbers; it does not convert
        them.
      </p>
      <fieldset className="space-y-3">
        <legend className="font-medium">Joints</legend>
        {v.trussJoints.map((j, i) => (
          <div
            key={i}
            className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-3 lg:grid-cols-6"
          >
            <label className="text-xs">
              Joint {i + 1}
              <input
                className={field}
                maxLength={16}
                value={j.name}
                onChange={(e) => rename(i, e.target.value.trim())}
              />
            </label>
            {(["x", "y"] as const).map((axis) => (
              <label key={axis} className="text-xs">
                {axis} ({v.trussLengthUnit})
                <input
                  className={field}
                  type="number"
                  step="any"
                  aria-label={`Joint ${i + 1} ${axis}`}
                  value={display(j[axis])}
                  onChange={(e) =>
                    update({
                      trussJoints: v.trussJoints.map((row, k) =>
                        k === i
                          ? { ...row, [axis]: e.target.valueAsNumber }
                          : row,
                      ),
                    })
                  }
                />
              </label>
            ))}
            <label className="text-xs">
              Support
              <select
                className={field}
                aria-label={`Joint ${i + 1} support`}
                value={j.support ?? "free"}
                onChange={(e) =>
                  update({
                    trussJoints: v.trussJoints.map((row, k) =>
                      k === i
                        ? {
                            ...row,
                            support: e.target.value as
                              "free" | "pin" | "roller",
                          }
                        : row,
                    ),
                  })
                }
              >
                <option value="free">Free</option>
                <option value="pin">Pin</option>
                <option value="roller">Roller</option>
              </select>
            </label>
            {j.support === "roller" ? (
              <label className="text-xs">
                Normal (°)
                <input
                  className={field}
                  type="number"
                  min={0}
                  max={360}
                  step="any"
                  aria-label={`Joint ${i + 1} roller normal`}
                  value={display(j.rollerNormalDeg ?? 90)}
                  onChange={(e) =>
                    update({
                      trussJoints: v.trussJoints.map((row, k) =>
                        k === i
                          ? { ...row, rollerNormalDeg: e.target.valueAsNumber }
                          : row,
                      ),
                    })
                  }
                />
              </label>
            ) : (
              <span />
            )}
            <button
              type="button"
              className={`${button} self-end`}
              aria-label={`Remove joint ${i + 1}`}
              onClick={() =>
                update({ trussJoints: v.trussJoints.filter((_, k) => k !== i) })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className={button}
          onClick={() =>
            update({
              trussJoints: [
                ...v.trussJoints,
                { name: "", x: NaN, y: NaN, support: "free" },
              ],
            })
          }
        >
          Add joint
        </button>
        <p className="text-xs text-muted">
          A pin restrains x and y. A roller acts along its normal: 90° means
          vertical. After removing a joint, update any members or loads that
          referenced it.
        </p>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="font-medium">Members</legend>
        <div className="grid gap-3 md:grid-cols-2">
          {v.trussMembers.map((m, i) => (
            <div
              key={i}
              className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 rounded-lg border border-border p-3"
            >
              {(["start", "end"] as const).map((end) => (
                <label key={end} className="text-xs">
                  {end === "start" ? `Member ${i + 1}: from` : "To"}
                  <select
                    className={field}
                    aria-label={`Member ${i + 1} ${end}`}
                    value={m[end]}
                    onChange={(e) =>
                      update({
                        trussMembers: v.trussMembers.map((row, k) =>
                          k === i ? { ...row, [end]: e.target.value } : row,
                        ),
                      })
                    }
                  >
                    {jointOptions}
                  </select>
                </label>
              ))}
              <button
                type="button"
                className={button}
                aria-label={`Remove member ${i + 1}`}
                onClick={() =>
                  update({
                    trussMembers: v.trussMembers.filter((_, k) => k !== i),
                    trussSectionMember: null,
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className={button}
          onClick={() =>
            update({
              trussMembers: [...v.trussMembers, { start: "", end: "" }],
            })
          }
        >
          Add member
        </button>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="font-medium">Joint loads</legend>
        {v.trussLoads.map((l, i) => (
          <div
            key={i}
            className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-4"
          >
            <label className="text-xs">
              Load {i + 1}: joint
              <select
                className={field}
                value={l.joint}
                onChange={(e) =>
                  update({
                    trussLoads: v.trussLoads.map((row, k) =>
                      k === i ? { ...row, joint: e.target.value } : row,
                    ),
                  })
                }
              >
                {jointOptions}
              </select>
            </label>
            {(["fx", "fy"] as const).map((axis) => (
              <label key={axis} className="text-xs">
                {axis === "fx" ? "Fx →" : "Fy ↑"} ({v.trussForceUnit})
                <input
                  className={field}
                  aria-label={`Load ${i + 1} ${axis}`}
                  type="number"
                  step="any"
                  value={display(l[axis])}
                  onChange={(e) =>
                    update({
                      trussLoads: v.trussLoads.map((row, k) =>
                        k === i
                          ? { ...row, [axis]: e.target.valueAsNumber }
                          : row,
                      ),
                    })
                  }
                />
              </label>
            ))}
            <button
              type="button"
              className={`${button} self-end`}
              aria-label={`Remove load ${i + 1}`}
              onClick={() =>
                update({ trussLoads: v.trussLoads.filter((_, k) => k !== i) })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className={button}
          onClick={() =>
            update({
              trussLoads: [...v.trussLoads, { joint: "", fx: 0, fy: 0 }],
            })
          }
        >
          Add load
        </button>
      </fieldset>
      {v.trussMethod !== "joints" && (
        <label className="block space-y-1 text-sm">
          Member for section check
          <select
            className={field}
            value={
              v.trussSectionMember ? JSON.stringify(v.trussSectionMember) : ""
            }
            onChange={(e) =>
              update({
                trussSectionMember: e.target.value
                  ? JSON.parse(e.target.value)
                  : null,
              })
            }
          >
            <option value="">Automatic</option>
            {v.trussMembers.map((m, i) => (
              <option key={i} value={JSON.stringify([m.start, m.end])}>
                {m.start}–{m.end}
              </option>
            ))}
          </select>
          <span className="block text-xs text-muted">
            The engine searches horizontal and vertical cuts. It reports when a
            requested member cannot be isolated by these cuts.
          </span>
        </label>
      )}
      {error ? (
        <p
          role="status"
          className="rounded-md border border-warning/30 bg-warning/5 p-3 text-sm text-warning"
        >
          {error}
        </p>
      ) : (
        <p className="text-sm text-muted">
          Inputs are complete. The engine will check geometric stability before
          solving.
        </p>
      )}
    </section>
  );
}
