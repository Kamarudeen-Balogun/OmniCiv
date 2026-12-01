"use client";

/**
 * Frame3DView — an interactive 3D view of a planar rigid-jointed frame
 * (module struct.frame_2d), drawn as a dependency-free SVG isometric
 * projection. No WebGL, no new dependency: the same engine data the 2D
 * FrameDiagram draws, extruded into depth and projected orthographically,
 * so it works on a low-end phone exactly like the 2D figures.
 *
 * What it shows (all of it the engine's numbers, nothing derived here):
 * - the frame as extruded members, with supports, applied loads and solved
 *   reactions as arrows (direction shown by the arrow, never a bare sign);
 * - a colour-contour mode: each member coloured by the selected result —
 *   bending moment, shear, axial or deflection — red highest, blue lowest,
 *   grey at zero, with a legend carrying the engine's min/max;
 * - a deflection mode that draws the displaced shape, exaggerated by a
 *   stated scale (true / auto / x2 / x3 / x5);
 * - click a member to isolate it (click again, or "Show all", to restore).
 *
 * Controls are on-screen buttons (preset views, zoom, result picker, layer
 * toggles) plus drag-to-orbit — no keyboard shortcuts to remember, so the
 * same controls work on a phone and a desktop.
 */
import { useMemo, useRef, useState } from "react";
import type { FramePlot } from "@/lib/compute/types";

type V3 = [number, number, number];

const MONO = "JetBrains Mono, monospace";

type ResultMode = "geometry" | "moment" | "shear" | "axial" | "deflection";
type DeflScale = "true" | "auto" | "x2" | "x3" | "x5";

const RESULT_OPTIONS: { value: ResultMode; label: string }[] = [
  { value: "geometry", label: "Geometry" },
  { value: "moment", label: "Bending moment" },
  { value: "shear", label: "Shear force" },
  { value: "axial", label: "Axial force" },
  { value: "deflection", label: "Deflection" },
];

const VIEW_PRESETS: { label: string; yaw: number; pitch: number }[] = [
  { label: "Front", yaw: 0, pitch: 0 },
  { label: "Iso", yaw: -35, pitch: 28 },
  { label: "Top", yaw: 0, pitch: 88 },
  { label: "Side", yaw: 90, pitch: 0 },
];

const deg = (d: number) => (d * Math.PI) / 180;

/** Rotate a point (or a direction) by yaw about Y, then pitch about X. */
function rot(p: V3, yaw: number, pitch: number): V3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const [x, y, z] = p;
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const y2 = y * cp - z1 * sp;
  const z2 = y * sp + z1 * cp;
  return [x1, y2, z2];
}

function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

/** Diverging contour colour: blue (negative) -> grey (zero) -> red (positive). t in [-1, 1]. */
function contourColor(t: number): string {
  const neg: V3 = [37, 99, 235];
  const zero: V3 = [156, 163, 175];
  const pos: V3 = [220, 38, 38];
  const c = t >= 0 ? [lerp(zero[0], pos[0], t), lerp(zero[1], pos[1], t), lerp(zero[2], pos[2], t)] : [lerp(zero[0], neg[0], -t), lerp(zero[1], neg[1], -t), lerp(zero[2], neg[2], -t)];
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Darken an rgb() colour string by a factor (face shading). */
function shade(rgb: string, f: number): string {
  const m = rgb.match(/rgb\((\d+),(\d+),(\d+)\)/);
  if (!m) return rgb;
  return `rgb(${Math.round(+m[1] * f)},${Math.round(+m[2] * f)},${Math.round(+m[3] * f)})`;
}

function fmt(v: number): string {
  const a = Math.abs(v);
  if (a === 0) return "0";
  return a < 10 ? v.toFixed(2) : a < 100 ? v.toFixed(1) : v.toFixed(0);
}

type Face = {
  pts: V3[]; // model-space corners, in order
  normal: V3; // model-space outward normal
  member: number; // member index, or -1 for a support block
  shade: number; // face brightness factor once the normal is known
};

export function Frame3DView({ plot, className }: { plot: FramePlot; className?: string }) {
  const [yawDeg, setYawDeg] = useState(-35);
  const [pitchDeg, setPitchDeg] = useState(28);
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState<ResultMode>("geometry");
  const [deflScale, setDeflScale] = useState<DeflScale>("auto");
  const [diagramScale, setDiagramScale] = useState(1);
  const [showSupports, setShowSupports] = useState(true);
  const [showLoads, setShowLoads] = useState(true);
  const [showReactions, setShowReactions] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [isolated, setIsolated] = useState<number | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const { joints, members } = plot;
  const yaw = deg(yawDeg);
  const pitch = deg(pitchDeg);

  const geometry = useMemo(() => {
    if (!joints.length || !members.length) return null;
    const xs = joints.map((j) => j.x);
    const ys = joints.map((j) => j.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(maxX - minX, 1e-6);
    const spanY = Math.max(maxY - minY, 1e-6);
    const maxDim = Math.max(spanX, spanY);
    // Member cross-section, as a fraction of the frame size so the extrusion
    // reads at any scale. Depth (z) is a little larger than the in-plane
    // thickness so the 3D read survives the front view.
    const thick = 0.045 * maxDim;
    const depth = 0.09 * maxDim;
    const byName = new Map(joints.map((j) => [j.name, j]));

    // Per-member signed value for the active contour mode, and the global
    // max that normalises it — both straight from the engine's plot data.
    const signedValue = (m: FramePlot["members"][number]): number => {
      const atMax = (vals: number[]) => {
        let bi = 0;
        for (let k = 1; k < vals.length; k++) if (Math.abs(vals[k]) > Math.abs(vals[bi])) bi = k;
        return vals[bi] ?? 0;
      };
      if (mode === "moment") return atMax(m.M);
      if (mode === "shear") return atMax(m.V);
      if (mode === "axial") return Math.abs(m.N_i) >= Math.abs(m.N_j) ? m.N_i : m.N_j;
      if (mode === "deflection") return atMax(m.d);
      return 0;
    };
    const globalMax =
      mode === "moment"
        ? plot.maxMoment
        : mode === "shear"
          ? plot.maxShear
          : mode === "deflection"
            ? plot.maxDeflection
            : mode === "axial"
              ? Math.max(0, ...members.map((m) => Math.max(Math.abs(m.N_i), Math.abs(m.N_j))))
              : 1;
    const values = members.map((m) => signedValue(m));

    // Build every box face in model space, then rotate and keep the visible
    // ones (outward normal facing the camera).
    const faces: (Face & { color: string })[] = [];
    const pushBox = (
      corners: V3[],
      normals: V3[],
      member: number,
      baseColor: string,
    ) => {
      // corners: 8 in the order [A--, A+-, A++, A-+, B--, B+-, B++, B-+]
      // (a = in-plane normal side, b = z side). Faces: back, front, a-, a+,
      // s=0 end, s=1 end.
      const quads: [number[], V3][] = [
        [[0, 1, 5, 4], normals[0]],
        [[3, 7, 6, 2], normals[1]],
        [[0, 4, 7, 3], normals[2]],
        [[1, 2, 6, 5], normals[3]],
        [[0, 3, 2, 1], normals[4]],
        [[4, 5, 6, 7], normals[5]],
      ];
      for (const [idx, n] of quads) {
        const rn = rot(n, yaw, pitch);
        if (rn[2] <= 0.02) continue; // facing away from the camera
        const shadeF = rn[2] > 0.85 ? 1 : rn[2] > 0.4 ? 0.82 : 0.66;
        faces.push({
          pts: idx.map((k) => corners[k]),
          normal: rn,
          member,
          shade: shadeF,
          color: shade(baseColor, shadeF),
        });
      }
    };

    members.forEach((m, i) => {
      const a = byName.get(m.start);
      const b = byName.get(m.end);
      if (!a || !b) return;
      const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / L;
      const uy = (b.y - a.y) / L;
      const vx = m.ny[0];
      const vy = m.ny[1];
      const corner = (s: number, av: number, bz: number): V3 => [
        a.x + ux * L * s + vx * av * (thick / 2),
        a.y + uy * L * s + vy * av * (thick / 2),
        bz * (depth / 2),
      ];
      const corners: V3[] = [
        corner(0, -1, -1), corner(0, 1, -1), corner(0, 1, 1), corner(0, -1, 1),
        corner(1, -1, -1), corner(1, 1, -1), corner(1, 1, 1), corner(1, -1, 1),
      ];
      const normals: V3[] = [
        [0, 0, -1], [0, 0, 1], [-vx, -vy, 0], [vx, vy, 0], [-ux, -uy, 0], [ux, uy, 0],
      ];
      const base =
        mode === "geometry"
          ? "rgb(107,114,128)"
          : contourColor(globalMax > 1e-12 ? values[i] / globalMax : 0);
      pushBox(corners, normals, i, base);
    });

    // Support blocks: a small box under each supported joint.
    if (showSupports) {
      const supW = 0.11 * maxDim;
      const supH = 0.07 * maxDim;
      joints.forEach((j) => {
        if (j.support === "free") return;
        const cx = j.x;
        const cy = j.y - supH / 2;
        const hw = supW / 2;
        const hh = supH / 2;
        const hd = depth / 2;
        const corners: V3[] = [
          [cx - hw, cy - hh, -hd], [cx + hw, cy - hh, -hd], [cx + hw, cy - hh, hd], [cx - hw, cy - hh, hd],
          [cx - hw, cy + hh, -hd], [cx + hw, cy + hh, -hd], [cx + hw, cy + hh, hd], [cx - hw, cy + hh, hd],
        ];
        // Same face layout as members, but the box axes are global x/y.
        const normals: V3[] = [
          [0, 0, -1], [0, 0, 1], [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0],
        ];
        pushBox(corners, normals, -1, "rgb(148,163,184)");
      });
    }

    // Project everything to screen space and fit the viewBox.
    const W = 640;
    const H = 420;
    const pad = 48;
    const proj = (p: V3): [number, number, number] => {
      const r = rot(p, yaw, pitch);
      return [r[0], r[1], r[2]];
    };
    const all: [number, number][] = [];
    faces.forEach((f) => f.pts.forEach((p) => {
      const r = proj(p);
      all.push([r[0], r[1]]);
    }));
    joints.forEach((j) => {
      const r = proj([j.x, j.y, depth / 2]);
      all.push([r[0], r[1]]);
    });
    if (!all.length) return null;
    const xs2 = all.map((p) => p[0]);
    const ys2 = all.map((p) => p[1]);
    const loX = Math.min(...xs2);
    const hiX = Math.max(...xs2);
    const loY = Math.min(...ys2);
    const hiY = Math.max(...ys2);
    const scale = Math.min((W - 2 * pad) / Math.max(hiX - loX, 1e-6), (H - 2 * pad) / Math.max(hiY - loY, 1e-6)) * zoom;
    const ox = (W - (hiX - loX) * scale) / 2 - loX * scale;
    const oy = (H - (hiY - loY) * scale) / 2 + hiY * scale;
    const toScreen = (p: V3): { x: number; y: number; z: number } => {
      const r = proj(p);
      return { x: ox + r[0] * scale, y: oy - r[1] * scale, z: r[2] };
    };

    // Painter's order: far faces first.
    const drawn = faces
      .map((f) => ({
        ...f,
        screen: f.pts.map(toScreen),
        avgZ: f.pts.reduce((s, p) => s + proj(p)[2], 0) / f.pts.length,
      }))
      .sort((a, b) => a.avgZ - b.avgZ);

    // Joint screen positions (front plane) for dots, labels and arrows.
    const jointScreen = new Map(
      joints.map((j) => [j.name, toScreen([j.x, j.y, depth / 2])]),
    );

    // Arrow endpoints in screen space: project the joint and the joint
    // offset along the force direction, then draw a fixed-length arrow
    // along the projected direction (so arrows read at any view angle).
    const arrowFor = (joint: string, fx: number, fy: number, len = 30) => {
      const j = byName.get(joint);
      const s = jointScreen.get(joint);
      if (!j || !s) return null;
      const mag = Math.hypot(fx, fy);
      if (mag < 1e-9) return null;
      const tip3 = toScreen([j.x, j.y, depth / 2]);
      const tail3 = toScreen([j.x - (fx / mag) * (len / Math.max(scale, 1e-6)) * 0.5, j.y - (fy / mag) * (len / Math.max(scale, 1e-6)) * 0.5, depth / 2]);
      const dx = tip3.x - tail3.x;
      const dy = tip3.y - tail3.y;
      const dl = Math.hypot(dx, dy) || 1;
      return {
        x1: tip3.x - (dx / dl) * len,
        y1: tip3.y - (dy / dl) * len,
        x2: tip3.x,
        y2: tip3.y,
      };
    };

    // Deflected shape: member centrelines offset by d (mm -> m) times the
    // stated exaggeration, drawn on the front plane.
    let deflLines: { x: number; y: number }[][] | null = null;
    let deflFactor = 1;
    if (mode === "deflection" && plot.maxDeflection > 1e-12) {
      const auto = 0.08 * maxDim / (plot.maxDeflection / 1000);
      deflFactor = deflScale === "true" ? 1 : deflScale === "auto" ? auto : auto * Number(deflScale.slice(1));
      deflLines = members.map((m) => {
        const a = byName.get(m.start);
        const b = byName.get(m.end);
        if (!a || !b) return [];
        const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        return m.x.map((dist, k) => {
          const t = dist / L;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t + (m.d[k] / 1000) * deflFactor;
          const s = toScreen([px, py, depth / 2]);
          return { x: s.x, y: s.y };
        });
      });
    }

    // Diagram ribbons: the same M/V diagrams the 2D figures draw, overlaid
    // on the 3D members on the front plane — moment on the tension side
    // (sagging +ve reads below a horizontal member), shear on the local +y
    // side when positive, exactly as in FrameDiagram. Only the ordinates
    // are the engine's; the ribbon is a drawing of them.
    let diagramRibbons: {
      member: number;
      pts: { x: number; y: number }[];
      maxValue: number;
      maxPt: { x: number; y: number };
    }[] | null = null;
    if ((mode === "moment" || mode === "shear") && globalMax > 1e-12) {
      const maxOffset = 0.09 * maxDim * diagramScale;
      diagramRibbons = members.map((m, mi) => {
        const a = byName.get(m.start);
        const b = byName.get(m.end);
        if (!a || !b) return { member: mi, pts: [], maxValue: 0, maxPt: { x: 0, y: 0 } };
        const vals = mode === "moment" ? m.M : m.V;
        const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const top: { x: number; y: number }[] = [];
        const base: { x: number; y: number }[] = [];
        let bi = 0;
        vals.forEach((v, k) => {
          if (Math.abs(v) > Math.abs(vals[bi])) bi = k;
          const t = m.x[k] / L;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          // Moment: always the tension side (-ny). Shear: always +ny.
          const off = (Math.abs(v) / globalMax) * maxOffset * (mode === "moment" ? -1 : 1);
          const tp = toScreen([px + m.ny[0] * off, py + m.ny[1] * off, depth / 2]);
          const bp = toScreen([px, py, depth / 2]);
          top.push({ x: tp.x, y: tp.y });
          base.push({ x: bp.x, y: bp.y });
        });
        return {
          member: mi,
          pts: [...top, ...base.reverse()],
          maxValue: vals[bi] ?? 0,
          maxPt: top[bi] ?? { x: 0, y: 0 },
        };
      });
    }

    return {
      W, H, drawn, jointScreen, arrowFor, deflLines, deflFactor,
      values, globalMax, depth, byName, minX, maxX, minY, maxY,
      diagramRibbons,
    };
  }, [plot, joints, members, yaw, pitch, zoom, mode, deflScale, diagramScale, showSupports]);

  if (!joints.length || !members.length)
    return <p className="text-sm text-muted">No frame geometry available.</p>;
  if (!geometry) return <p className="text-sm text-muted">No frame geometry available.</p>;

  const modeUnit =
    mode === "moment" ? `${plot.forceUnit}·m` : mode === "shear" || mode === "axial" ? plot.forceUnit : mode === "deflection" ? "mm" : "";
  const deflLabel =
    mode === "deflection"
      ? deflScale === "true"
        ? "true scale"
        : deflScale === "auto"
          ? `auto ×${fmt(geometry.deflFactor)}`
          : `auto ×${deflScale.slice(1)} (×${fmt(geometry.deflFactor)})`
      : null;

  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    setYawDeg((y) => y + (e.clientX - d.x) * 0.5);
    setPitchDeg((p) => Math.min(88, Math.max(-15, p - (e.clientY - d.y) * 0.5)));
    dragRef.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") setYawDeg((y) => y - 5);
    else if (e.key === "ArrowRight") setYawDeg((y) => y + 5);
    else if (e.key === "ArrowUp") setPitchDeg((p) => Math.min(88, p + 5));
    else if (e.key === "ArrowDown") setPitchDeg((p) => Math.max(-15, p - 5));
    else if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(2.5, z * 1.2));
    else if (e.key === "-") setZoom((z) => Math.max(0.6, z / 1.2));
    else return;
    e.preventDefault();
  };

  return (
    <div className={className}>
      {/* Controls — on-screen buttons only, so they work identically on phone and desktop.
          Every control is at least 44px tall (h-11) so it is tappable on a phone. */}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {VIEW_PRESETS.map((v) => (
          <button
            key={v.label}
            type="button"
            className="btn h-11"
            aria-pressed={yawDeg === v.yaw && pitchDeg === v.pitch}
            onClick={() => {
              setYawDeg(v.yaw);
              setPitchDeg(v.pitch);
            }}
          >
            {v.label}
          </button>
        ))}
        <button type="button" className="btn h-11 min-w-11 px-3" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, z / 1.2))}>
          −
        </button>
        <button type="button" className="btn h-11 min-w-11 px-3" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2.5, z * 1.2))}>
          +
        </button>
        <label className="flex items-center gap-1 text-sm">
          <span className="text-muted">Colour by</span>
          <select
            className="input input-sm"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as ResultMode);
              setIsolated(null);
            }}
          >
            {RESULT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {mode === "deflection" && (
          <span className="flex flex-wrap items-center gap-1" role="group" aria-label="Deflection scale">
            {(["true", "auto", "x2", "x3", "x5"] as DeflScale[]).map((s) => (
              <button
                key={s}
                type="button"
                className="btn h-11"
                aria-pressed={deflScale === s}
                onClick={() => setDeflScale(s)}
              >
                {s === "true" ? "True" : s === "auto" ? "Auto" : `×${s.slice(1)}`}
              </button>
            ))}
          </span>
        )}
        {(mode === "moment" || mode === "shear") && (
          <span className="flex flex-wrap items-center gap-1" role="group" aria-label="Diagram scale">
            <span className="text-sm text-muted">Diagram</span>
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                type="button"
                className="btn h-11"
                aria-pressed={diagramScale === s}
                onClick={() => setDiagramScale(s)}
              >
                ×{s}
              </button>
            ))}
          </span>
        )}
        {isolated !== null && (
          <button type="button" className="btn h-11" onClick={() => setIsolated(null)}>
            Show all members
          </button>
        )}
      </div>
      <div className="mb-2 flex flex-wrap gap-3 text-sm">
        {(
          [
            ["Supports", showSupports, setShowSupports],
            ["Loads", showLoads, setShowLoads],
            ["Reactions", showReactions, setShowReactions],
            ["Labels", showLabels, setShowLabels],
          ] as [string, boolean, (v: boolean) => void][]
        ).map(([label, value, set]) => (
          <label key={label} className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="h-5 w-5" checked={value} onChange={(e) => set(e.target.checked)} />
            {label}
          </label>
        ))}
      </div>

      <div
        role="application"
        aria-label="Interactive 3D frame view. Drag to orbit; use the view buttons for front, isometric, top and side."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ touchAction: "pan-y", cursor: "grab" }}
      >
        <svg viewBox={`0 0 ${geometry.W} ${geometry.H}`} className="h-auto w-full" role="img" aria-label="3D frame view">
          <defs>
            <marker id="f3d-load" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--warning)" />
            </marker>
            <marker id="f3d-reac" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent)" />
            </marker>
          </defs>

          {geometry.drawn.map((f, i) => (
            <polygon
              key={i}
              points={f.screen.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
              fill={f.color}
              stroke="var(--surface)"
              strokeWidth={0.75}
              opacity={isolated === null || f.member === isolated || f.member === -1 ? 1 : 0.12}
              style={f.member >= 0 ? { cursor: "pointer" } : undefined}
              onClick={f.member >= 0 ? () => setIsolated((cur) => (cur === f.member ? null : f.member)) : undefined}
            >
              <title>
                {f.member >= 0
                  ? `Member ${members[f.member].start}–${members[f.member].end}` +
                    (mode !== "geometry" ? `: ${fmt(geometry.values[f.member])} ${modeUnit}` : "")
                  : "Support"}
              </title>
            </polygon>
          ))}

          {/* Deflected shape, drawn over the members on the front plane. */}
          {geometry.deflLines &&
            geometry.deflLines.map((pts, i) =>
              pts.length > 1 ? (
                <polyline
                  key={`dfl-${i}`}
                  points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
                  fill="none"
                  stroke="var(--warning)"
                  strokeWidth={2.5}
                  opacity={isolated === null || isolated === i ? 1 : 0.12}
                />
              ) : null,
            )}

          {/* M/V diagram ribbons overlaid on the members (same diagrams as
              the 2D figures, same conventions). Tap a ribbon to isolate its
              member; the label at the peak reads the exact engine value. */}
          {geometry.diagramRibbons &&
            geometry.diagramRibbons.map((r) =>
              r.pts.length > 1 ? (
                <g key={`rib-${r.member}`} opacity={isolated === null || isolated === r.member ? 1 : 0.12}>
                  <polygon
                    points={r.pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
                    fill={mode === "moment" ? "var(--primary)" : "var(--accent)"}
                    fillOpacity={0.14}
                    stroke={mode === "moment" ? "var(--primary)" : "var(--accent)"}
                    strokeWidth={1.5}
                    style={{ cursor: "pointer" }}
                    onClick={() => setIsolated((cur) => (cur === r.member ? null : r.member))}
                  >
                    <title>
                      Member {members[r.member].start}–{members[r.member].end}: max{" "}
                      {mode === "moment" ? "moment" : "shear"} {fmt(r.maxValue)} {modeUnit}
                    </title>
                  </polygon>
                  <text
                    x={r.maxPt.x}
                    y={r.maxPt.y - 6}
                    textAnchor="middle"
                    fontSize={11}
                    fill={mode === "moment" ? "var(--primary)" : "var(--accent)"}
                    fontFamily={MONO}
                  >
                    {fmt(r.maxValue)}
                  </text>
                </g>
              ) : null,
            )}

          {/* Applied loads (amber) and solved reactions (green), as arrows. */}
          {showLoads &&
            plot.loads.map((l, i) => {
              const a = geometry.arrowFor(l.joint, l.fx, l.fy);
              return a ? (
                <line key={`ld-${i}`} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke="var(--warning)" strokeWidth={2} markerEnd="url(#f3d-load)" />
              ) : null;
            })}
          {showReactions &&
            plot.reactions.map((r, i) => {
              const a = geometry.arrowFor(r.joint, r.fx, r.fy);
              return a ? (
                <line key={`rx-${i}`} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke="var(--accent)" strokeWidth={2} markerEnd="url(#f3d-reac)" />
              ) : null;
            })}

          {/* Joint dots + names */}
          {joints.map((j) => {
            const p = geometry.jointScreen.get(j.name);
            if (!p) return null;
            return (
              <g key={`jt-${j.name}`}>
                <circle cx={p.x} cy={p.y} r={4} fill="var(--surface)" stroke="var(--text)" strokeWidth={2} />
                {showLabels && (
                  <text x={p.x + 10} y={p.y - 8} fontSize={12} fill="var(--text)" fontFamily={MONO}>
                    {j.name}
                  </text>
                )}
              </g>
            );
          })}

          {/* Colour-contour legend */}
          {mode !== "geometry" && (
            <g fontSize={11} fill="var(--text)" fontFamily={MONO}>
              <text x={geometry.W / 2 - 110} y={geometry.H - 26} textAnchor="end">
                {fmt(-geometry.globalMax)} {modeUnit}
              </text>
              <rect x={geometry.W / 2 - 105} y={geometry.H - 36} width={210} height={10} fill="url(#f3d-grad)" stroke="var(--border)" />
              <defs>
                <linearGradient id="f3d-grad" x1="0" x2="1">
                  <stop offset="0%" stopColor="rgb(37,99,235)" />
                  <stop offset="50%" stopColor="rgb(156,163,175)" />
                  <stop offset="100%" stopColor="rgb(220,38,38)" />
                </linearGradient>
              </defs>
              <text x={geometry.W / 2 + 110} y={geometry.H - 26}>
                +{fmt(geometry.globalMax)} {modeUnit}
              </text>
            </g>
          )}
          <text x={geometry.W / 2} y={geometry.H - 8} textAnchor="middle" fontSize={11} fill="var(--text-faint)">
            Drag to orbit · Front / Iso / Top / Side set the view · click a member to isolate it
          </text>
        </svg>
      </div>

      <p className="mt-1 text-xs text-faint">
        {mode === "geometry"
          ? `3D view of the same frame the engine solved — ${joints.length} joints, ${members.length} member${members.length === 1 ? "" : "s"}. No new numbers are computed here; colour modes reuse the solved results.`
          : mode === "moment" || mode === "shear"
            ? `Members coloured by ${RESULT_OPTIONS.find((o) => o.value === mode)?.label.toLowerCase()}, with the same diagram overlaid on each member as in the 2D figure (moment on the tension side, shear on the +y side) — the label at each peak is the exact engine value. Largest by magnitude: ${fmt(geometry.globalMax)} ${modeUnit}.`
            : `Members coloured by ${RESULT_OPTIONS.find((o) => o.value === mode)?.label.toLowerCase()} — red is the highest value, blue the lowest, grey zero. Largest by magnitude: ${fmt(geometry.globalMax)} ${modeUnit}.`}
        {deflLabel ? ` Deflection shown at ${deflLabel} (max |δ| = ${fmt(plot.maxDeflection)} mm).` : ""}
        {isolated !== null ? ` Isolated member ${members[isolated].start}–${members[isolated].end}.` : ""}
      </p>
      <p className="mt-1 text-xs text-faint">
        Rendered as an interactive projection — no WebGL needed, so it works on low-end phones. Amber arrows are applied loads, green arrows the solved reactions.
      </p>
    </div>
  );
}
