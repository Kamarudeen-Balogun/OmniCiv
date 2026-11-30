"use client";

import {
  FRAME_PROFILE_FAMILIES,
  defaultFrameInputs,
  frameInputError,
  type FrameInputs as InputValue,
} from "@/lib/compute/frame-inputs";

const field =
  "min-h-11 w-full rounded-md border border-border bg-surface px-2 py-2 text-sm text-text";
const button =
  "min-h-11 rounded-md border border-border px-3 py-2 text-sm hover:bg-surface-2";
const display = (n: number | null | undefined) =>
  n != null && Number.isFinite(n) ? n : "";

function supportGlyph(support: string): string {
  if (support === "pin") return "△";
  if (support === "roller") return "○";
  if (support === "fixed") return "▣";
  return "";
}

/** Small live preview of the frame as defined (geometry + supports + loads,
 *  no results) so the user sees the structure before running it. */
function FramePreview({ v }: { v: InputValue }) {
  const joints = v.frameJoints.filter((j) => Number.isFinite(j.x) && Number.isFinite(j.y));
  if (joints.length < 2) return null;
  const xs = joints.map((j) => j.x);
  const ys = joints.map((j) => j.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);
  const W = 640;
  const H = 260;
  const pad = 44;
  const sx = (x: number) => pad + ((x - minX) / spanX) * (W - 2 * pad);
  const sy = (y: number) => H - pad - ((y - minY) / spanY) * (H - 2 * pad);
  const byName = new Map(joints.map((j) => [j.name, j]));
  return (
    <figure className="rounded-lg border border-border bg-surface p-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Frame preview">
        {v.frameMembers.map((m, i) => {
          const a = byName.get(m.start);
          const b = byName.get(m.end);
          if (!a || !b) return null;
          return (
            <line
              key={i}
              x1={sx(a.x)}
              y1={sy(a.y)}
              x2={sx(b.x)}
              y2={sy(b.y)}
              stroke="var(--text)"
              strokeWidth={3}
            />
          );
        })}
        {v.frameMemberUDLs.map((u, i) => {
          const a = byName.get(u.member[0]);
          const b = byName.get(u.member[1]);
          if (!a || !b) return null;
          const mx = (sx(a.x) + sx(b.x)) / 2;
          const my = (sy(a.y) + sy(b.y)) / 2;
          return (
            <text key={`u${i}`} x={mx} y={my - 8} textAnchor="middle" fontSize={11} fill="var(--warning)">
              ↓ {u.w_start}
              {u.w_end != null && u.w_end !== u.w_start ? `→${u.w_end}` : ""} {v.frameForceUnit}/m
            </text>
          );
        })}
        {joints.map((j, i) => (
          <g key={i}>
            <circle cx={sx(j.x)} cy={sy(j.y)} r={5} fill="var(--surface)" stroke="var(--text)" strokeWidth={2} />
            <text x={sx(j.x)} y={sy(j.y) - 10} textAnchor="middle" fontSize={12} fill="var(--text)">
              {j.name}
              {supportGlyph(j.support ?? "free") ? ` ${supportGlyph(j.support ?? "free")}` : ""}
            </text>
            <text x={sx(j.x)} y={sy(j.y) + 20} textAnchor="middle" fontSize={10} fill="var(--text-faint)">
              ({j.x}, {j.y})
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="px-1 pb-1 text-xs text-faint">
        Preview — joints, members and supports as entered (△ pin, ○ roller, ▣ fixed). Run the analysis for
        reactions, member forces and the SFD/BMD/deflection diagrams.
      </figcaption>
    </figure>
  );
}

export function FrameInputs({
  value: v,
  onChange,
}: {
  value: InputValue;
  onChange: (v: InputValue) => void;
}) {
  const update = (patch: Partial<InputValue>) => onChange({ ...v, ...patch });
  const error = frameInputError(v);
  const jointOptions = (
    <>
      <option value="">Choose joint</option>
      {v.frameJoints.map((j, i) => (
        <option key={i} value={j.name}>
          {j.name || `Joint ${i + 1}`}
        </option>
      ))}
    </>
  );
  const memberOptions = (
    <>
      <option value="">Choose member</option>
      {v.frameMembers.map((m, i) => (
        <option key={i} value={`${m.start}:${m.end}`}>
          {m.start}–{m.end}
        </option>
      ))}
    </>
  );
  function rename(index: number, name: string) {
    const old = v.frameJoints[index].name;
    const swap = (n: string) => (n === old ? name : n);
    update({
      frameJoints: v.frameJoints.map((j, i) => (i === index ? { ...j, name } : j)),
      frameMembers: v.frameMembers.map((m) => ({ ...m, start: swap(m.start), end: swap(m.end) })),
      frameJointLoads: v.frameJointLoads.map((l) => ({ ...l, joint: swap(l.joint) })),
      frameMemberUDLs: v.frameMemberUDLs.map((u) => ({
        ...u,
        member: [swap(u.member[0]), swap(u.member[1])] as [string, string],
      })),
      frameMemberPointLoads: v.frameMemberPointLoads.map((p) => ({
        ...p,
        member: [swap(p.member[0]), swap(p.member[1])] as [string, string],
      })),
    });
  }
  return (
    <section className="space-y-6" aria-label="Frame inputs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Joints, members and loads</h2>
        <button
          type="button"
          className={button}
          onClick={() => onChange(defaultFrameInputs())}
        >
          Load worked example
        </button>
      </div>
      <p className="text-sm text-muted">
        Enter a planar rigid-jointed frame. Coordinates use x right and y up, in metres; downward
        loads have negative Fy. Members are rigidly jointed — the stiffness method solves
        determinate and indeterminate frames alike. This analysis reports reactions, member
        forces and deflections; it does not check member capacity or buckling.
      </p>
      <FramePreview v={v} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          Coordinate unit
          <select
            className={field}
            value={v.frameLengthUnit}
            onChange={(e) => update({ frameLengthUnit: e.target.value })}
          >
            <option value="m">m</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          Force unit
          <select
            className={field}
            value={v.frameForceUnit}
            onChange={(e) => update({ frameForceUnit: e.target.value })}
          >
            {["kN", "N"].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-xs text-faint">
        Changing a unit reinterprets the entered numbers; it does not convert them. Coordinates
        are in metres in this version.
      </p>

      <fieldset className="space-y-3">
        <legend className="font-medium">Joints</legend>
        {v.frameJoints.map((j, i) => (
          <div
            key={i}
            className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <label className="text-xs">
              Joint {i + 1}
              <input
                className={field}
                value={j.name}
                onChange={(e) => rename(i, e.target.value)}
                aria-label={`Joint ${i + 1} name`}
              />
            </label>
            <label className="text-xs">
              x (m)
              <input
                className={field}
                type="number"
                step="any"
                value={display(j.x)}
                onChange={(e) =>
                  update({
                    frameJoints: v.frameJoints.map((q, k) =>
                      k === i ? { ...q, x: Number(e.target.value) } : q,
                    ),
                  })
                }
              />
            </label>
            <label className="text-xs">
              y (m)
              <input
                className={field}
                type="number"
                step="any"
                value={display(j.y)}
                onChange={(e) =>
                  update({
                    frameJoints: v.frameJoints.map((q, k) =>
                      k === i ? { ...q, y: Number(e.target.value) } : q,
                    ),
                  })
                }
              />
            </label>
            <label className="text-xs">
              Support
              <select
                className={field}
                value={j.support ?? "free"}
                onChange={(e) =>
                  update({
                    frameJoints: v.frameJoints.map((q, k) =>
                      k === i
                        ? { ...q, support: e.target.value as InputValue["frameJoints"][number]["support"] }
                        : q,
                    ),
                  })
                }
              >
                <option value="free">Free</option>
                <option value="pin">Pin (△)</option>
                <option value="roller">Roller (○)</option>
                <option value="fixed">Fixed (▣)</option>
              </select>
            </label>
            {j.support === "roller" ? (
              <label className="text-xs">
                Roller normal (°)
                <input
                  className={field}
                  type="number"
                  step="any"
                  value={display(j.rollerNormalDeg ?? 90)}
                  onChange={(e) =>
                    update({
                      frameJoints: v.frameJoints.map((q, k) =>
                        k === i ? { ...q, rollerNormalDeg: Number(e.target.value) } : q,
                      ),
                    })
                  }
                />
              </label>
            ) : (
              <span className="hidden lg:block" />
            )}
            <div className="flex items-end">
              <button
                type="button"
                className={button}
                onClick={() =>
                  update({ frameJoints: v.frameJoints.filter((_, k) => k !== i) })
                }
                disabled={v.frameJoints.length <= 2}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={button}
          onClick={() =>
            update({
              frameJoints: [
                ...v.frameJoints,
                { name: String.fromCharCode(65 + v.frameJoints.length), x: 0, y: 0, support: "free" },
              ],
            })
          }
        >
          Add joint
        </button>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-medium">Members</legend>
        {v.frameMembers.map((m, i) => {
          const useProfile = m.profileFamily != null || m.profileName != null;
          return (
            <div
              key={i}
              className="space-y-3 rounded-lg border border-border p-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs">
                  Start joint
                  <select
                    className={field}
                    value={m.start}
                    onChange={(e) =>
                      update({
                        frameMembers: v.frameMembers.map((q, k) =>
                          k === i ? { ...q, start: e.target.value } : q,
                        ),
                      })
                    }
                  >
                    {jointOptions}
                  </select>
                </label>
                <label className="text-xs">
                  End joint
                  <select
                    className={field}
                    value={m.end}
                    onChange={(e) =>
                      update({
                        frameMembers: v.frameMembers.map((q, k) =>
                          k === i ? { ...q, end: e.target.value } : q,
                        ),
                      })
                    }
                  >
                    {jointOptions}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Section source">
                <button
                  type="button"
                  className={`${button} ${!useProfile ? "bg-surface-2 font-medium" : ""}`}
                  onClick={() =>
                    update({
                      frameMembers: v.frameMembers.map((q, k) =>
                        k === i
                          ? { ...q, profileFamily: null, profileName: null, E: q.E ?? 200, A: q.A ?? 0.08, I: q.I ?? 0.001 }
                          : q,
                      ),
                    })
                  }
                >
                  Explicit section
                </button>
                <button
                  type="button"
                  className={`${button} ${useProfile ? "bg-surface-2 font-medium" : ""}`}
                  onClick={() =>
                    update({
                      frameMembers: v.frameMembers.map((q, k) =>
                        k === i
                          ? { ...q, A: null, I: null, profileFamily: "IPE", profileName: "IPE 300" }
                          : q,
                      ),
                    })
                  }
                >
                  Steel profile (Blueprints)
                </button>
              </div>
              {useProfile ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-xs">
                    Profile family
                    <select
                      className={field}
                      value={m.profileFamily ?? "IPE"}
                      onChange={(e) =>
                        update({
                          frameMembers: v.frameMembers.map((q, k) =>
                            k === i ? { ...q, profileFamily: e.target.value } : q,
                          ),
                        })
                      }
                    >
                      {FRAME_PROFILE_FAMILIES.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs">
                    Profile size
                    <input
                      className={field}
                      value={m.profileName ?? ""}
                      placeholder="IPE 300"
                      onChange={(e) =>
                        update({
                          frameMembers: v.frameMembers.map((q, k) =>
                            k === i ? { ...q, profileName: e.target.value } : q,
                          ),
                        })
                      }
                    />
                  </label>
                  <label className="text-xs">
                    E (GPa, optional — 200 for steel)
                    <input
                      className={field}
                      type="number"
                      step="any"
                      value={display(m.E)}
                      onChange={(e) =>
                        update({
                          frameMembers: v.frameMembers.map((q, k) =>
                            k === i ? { ...q, E: e.target.value === "" ? null : Number(e.target.value) } : q,
                          ),
                        })
                      }
                    />
                  </label>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-xs">
                    E (GPa)
                    <input
                      className={field}
                      type="number"
                      step="any"
                      value={display(m.E)}
                      onChange={(e) =>
                        update({
                          frameMembers: v.frameMembers.map((q, k) =>
                            k === i ? { ...q, E: Number(e.target.value) } : q,
                          ),
                        })
                      }
                    />
                  </label>
                  <label className="text-xs">
                    A (m²)
                    <input
                      className={field}
                      type="number"
                      step="any"
                      value={display(m.A)}
                      onChange={(e) =>
                        update({
                          frameMembers: v.frameMembers.map((q, k) =>
                            k === i ? { ...q, A: Number(e.target.value) } : q,
                          ),
                        })
                      }
                    />
                  </label>
                  <label className="text-xs">
                    I (m⁴, in-plane)
                    <input
                      className={field}
                      type="number"
                      step="any"
                      value={display(m.I)}
                      onChange={(e) =>
                        update({
                          frameMembers: v.frameMembers.map((q, k) =>
                            k === i ? { ...q, I: Number(e.target.value) } : q,
                          ),
                        })
                      }
                    />
                  </label>
                </div>
              )}
              <p className="text-xs text-faint">
                {useProfile
                  ? "Area and inertias come from the Blueprints steel profile database (EN 1993) — never typed in. The strong axis is the in-plane one."
                  : "Give the in-plane second moment I (strong axis). For a rectangular section, I = b·h³/12."}
              </p>
              <button
                type="button"
                className={button}
                onClick={() =>
                  update({ frameMembers: v.frameMembers.filter((_, k) => k !== i) })
                }
                disabled={v.frameMembers.length <= 1}
              >
                Remove member
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className={button}
          onClick={() =>
            update({
              frameMembers: [
                ...v.frameMembers,
                {
                  start: v.frameJoints[0]?.name ?? "",
                  end: v.frameJoints[1]?.name ?? "",
                  E: 200,
                  A: 0.08,
                  I: 0.001,
                },
              ],
            })
          }
        >
          Add member
        </button>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-medium">Joint loads</legend>
        {v.frameJointLoads.map((l, i) => (
          <div key={i} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs">
              Joint
              <select
                className={field}
                value={l.joint}
                onChange={(e) =>
                  update({
                    frameJointLoads: v.frameJointLoads.map((q, k) =>
                      k === i ? { ...q, joint: e.target.value } : q,
                    ),
                  })
                }
              >
                {jointOptions}
              </select>
            </label>
            <label className="text-xs">
              Fx ({v.frameForceUnit})
              <input
                className={field}
                type="number"
                step="any"
                value={display(l.fx ?? 0)}
                onChange={(e) =>
                  update({
                    frameJointLoads: v.frameJointLoads.map((q, k) =>
                      k === i ? { ...q, fx: Number(e.target.value) } : q,
                    ),
                  })
                }
              />
            </label>
            <label className="text-xs">
              Fy ({v.frameForceUnit})
              <input
                className={field}
                type="number"
                step="any"
                value={display(l.fy ?? 0)}
                onChange={(e) =>
                  update({
                    frameJointLoads: v.frameJointLoads.map((q, k) =>
                      k === i ? { ...q, fy: Number(e.target.value) } : q,
                    ),
                  })
                }
              />
            </label>
            <label className="text-xs">
              Mz ({v.frameForceUnit}·m)
              <input
                className={field}
                type="number"
                step="any"
                value={display(l.mz ?? 0)}
                onChange={(e) =>
                  update({
                    frameJointLoads: v.frameJointLoads.map((q, k) =>
                      k === i ? { ...q, mz: Number(e.target.value) } : q,
                    ),
                  })
                }
              />
            </label>
            <div className="flex items-end">
              <button
                type="button"
                className={button}
                onClick={() =>
                  update({ frameJointLoads: v.frameJointLoads.filter((_, k) => k !== i) })
                }
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={button}
          onClick={() =>
            update({
              frameJointLoads: [
                ...v.frameJointLoads,
                { joint: v.frameJoints[0]?.name ?? "", fx: 0, fy: 0, mz: 0 },
              ],
            })
          }
        >
          Add joint load
        </button>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-medium">Distributed loads on members</legend>
        {v.frameMemberUDLs.map((u, i) => (
          <div key={i} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs">
              Member
              <select
                className={field}
                value={`${u.member[0]}:${u.member[1]}`}
                onChange={(e) => {
                  const [a, b] = e.target.value.split(":");
                  update({
                    frameMemberUDLs: v.frameMemberUDLs.map((q, k) =>
                      k === i ? { ...q, member: [a, b] as [string, string] } : q,
                    ),
                  });
                }}
              >
                {memberOptions}
              </select>
            </label>
            <label className="text-xs">
              w at start ({v.frameForceUnit}/m)
              <input
                className={field}
                type="number"
                step="any"
                value={display(u.w_start)}
                onChange={(e) =>
                  update({
                    frameMemberUDLs: v.frameMemberUDLs.map((q, k) =>
                      k === i ? { ...q, w_start: Number(e.target.value) } : q,
                    ),
                  })
                }
              />
            </label>
            <label className="text-xs">
              w at end (optional — trapezoidal)
              <input
                className={field}
                type="number"
                step="any"
                value={display(u.w_end)}
                placeholder="same as start"
                onChange={(e) =>
                  update({
                    frameMemberUDLs: v.frameMemberUDLs.map((q, k) =>
                      k === i
                        ? { ...q, w_end: e.target.value === "" ? null : Number(e.target.value) }
                        : q,
                    ),
                  })
                }
              />
            </label>
            <label className="text-xs">
              Direction
              <select
                className={field}
                value={u.direction ?? "Fy"}
                onChange={(e) =>
                  update({
                    frameMemberUDLs: v.frameMemberUDLs.map((q, k) =>
                      k === i
                        ? { ...q, direction: e.target.value as "Fy" | "Fx" }
                        : q,
                    ),
                  })
                }
              >
                <option value="Fy">Transverse (Fy)</option>
                <option value="Fx">Axial (Fx)</option>
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="button"
                className={button}
                onClick={() =>
                  update({ frameMemberUDLs: v.frameMemberUDLs.filter((_, k) => k !== i) })
                }
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={button}
          onClick={() =>
            update({
              frameMemberUDLs: [
                ...v.frameMemberUDLs,
                {
                  member: [
                    v.frameMembers[0]?.start ?? "",
                    v.frameMembers[0]?.end ?? "",
                  ] as [string, string],
                  w_start: -10,
                  direction: "Fy",
                },
              ],
            })
          }
        >
          Add distributed load
        </button>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-medium">Point loads on members</legend>
        {v.frameMemberPointLoads.map((p, i) => (
          <div key={i} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs">
              Member
              <select
                className={field}
                value={`${p.member[0]}:${p.member[1]}`}
                onChange={(e) => {
                  const [a, b] = e.target.value.split(":");
                  update({
                    frameMemberPointLoads: v.frameMemberPointLoads.map((q, k) =>
                      k === i ? { ...q, member: [a, b] as [string, string] } : q,
                    ),
                  });
                }}
              >
                {memberOptions}
              </select>
            </label>
            <label className="text-xs">
              Magnitude ({v.frameForceUnit})
              <input
                className={field}
                type="number"
                step="any"
                value={display(p.magnitude)}
                onChange={(e) =>
                  update({
                    frameMemberPointLoads: v.frameMemberPointLoads.map((q, k) =>
                      k === i ? { ...q, magnitude: Number(e.target.value) } : q,
                    ),
                  })
                }
              />
            </label>
            <label className="text-xs">
              Position from start (m)
              <input
                className={field}
                type="number"
                step="any"
                value={display(p.position)}
                onChange={(e) =>
                  update({
                    frameMemberPointLoads: v.frameMemberPointLoads.map((q, k) =>
                      k === i ? { ...q, position: Number(e.target.value) } : q,
                    ),
                  })
                }
              />
            </label>
            <label className="text-xs">
              Direction
              <select
                className={field}
                value={p.direction ?? "Fy"}
                onChange={(e) =>
                  update({
                    frameMemberPointLoads: v.frameMemberPointLoads.map((q, k) =>
                      k === i
                        ? { ...q, direction: e.target.value as "Fy" | "Fx" }
                        : q,
                    ),
                  })
                }
              >
                <option value="Fy">Transverse (Fy)</option>
                <option value="Fx">Axial (Fx)</option>
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="button"
                className={button}
                onClick={() =>
                  update({
                    frameMemberPointLoads: v.frameMemberPointLoads.filter((_, k) => k !== i),
                  })
                }
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={button}
          onClick={() =>
            update({
              frameMemberPointLoads: [
                ...v.frameMemberPointLoads,
                {
                  member: [
                    v.frameMembers[0]?.start ?? "",
                    v.frameMembers[0]?.end ?? "",
                  ] as [string, string],
                  magnitude: -10,
                  position: 0,
                  direction: "Fy",
                },
              ],
            })
          }
        >
          Add point load
        </button>
      </fieldset>

      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-sm text-muted">
          The frame is well-posed: every joint is attached, supports give at least three reaction
          components, and at least one load is entered.
        </p>
      )}
    </section>
  );
}
