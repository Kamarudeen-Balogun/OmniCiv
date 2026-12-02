"use client";

import { useMemo, type ReactNode } from "react";
import type { IsoFace, Projector, V3 } from "./iso-projection";
import { projectScene } from "./iso-projection";
import { ORBIT_PRESETS, useOrbit } from "./use-orbit";

/**
 * IsoView — the shared shell around any isometric 3D view built on
 * `iso-projection`. Owns the orbit state (yaw/pitch/zoom), the Front / Iso /
 * Top / Side preset buttons, drag-to-orbit and keyboard orbit, and renders
 * the projected faces. The figure itself supplies the faces (built from the
 * result payload) and, optionally, extras — labels and arrows drawn in
 * screen space from the same `toScreen` the faces use. Extras also receive
 * the current orbit angles, so a view can place its labels for the view in
 * front of it (a label anchored to one face collapses when that face turns
 * edge-on — see rc-section-labels).
 *
 * Controls mirror Frame3DView's conventions (same preset labels, same 44px
 * buttons, same drag/keys) so every 3D view in the app behaves the same.
 * The orbit itself lives in `useOrbit` — one shared interaction for all
 * 3D views (drag 360°, pitch −88°…88°, wheel + pinch zoom, presets + reset).
 */
/** The orbit angles the extras are drawn for. */
export type OrbitView = { yawDeg: number; pitchDeg: number };

export function IsoView({
  faces,
  width = 640,
  height = 420,
  ariaLabel,
  extraPoints,
  footer,
  children,
  className,
}: {
  faces: IsoFace[];
  width?: number;
  height?: number;
  ariaLabel: string;
  /** Model points that join the fit (label anchors, arrow ends) so nothing clips. */
  extraPoints?: V3[];
  /** Note line under the figure (what is schematic, what is engine data). */
  footer?: ReactNode;
  /** Extras drawn over the faces: labels, arrows — receives the projector and the current orbit angles. */
  children?: (toScreen: Projector, view: OrbitView) => ReactNode;
  className?: string;
}) {
  const { yawDeg, pitchDeg, zoom, applyPreset, zoomIn, zoomOut, reset, surfaceProps } = useOrbit();

  const scene = useMemo(
    () =>
      projectScene(faces, {
        yawDeg,
        pitchDeg,
        zoom,
        W: width,
        H: height,
        extraPoints,
      }),
    [faces, yawDeg, pitchDeg, zoom, width, height, extraPoints],
  );

  if (!faces.length) return <p className="text-sm text-muted">No 3D geometry available.</p>;

  return (
    <div className={className}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {ORBIT_PRESETS.map((v) => (
          <button
            key={v.label}
            type="button"
            className="btn h-11"
            aria-pressed={yawDeg === v.yaw && pitchDeg === v.pitch}
            onClick={() => applyPreset(v.yaw, v.pitch)}
          >
            {v.label}
          </button>
        ))}
        <button
          type="button"
          className="btn h-11"
          aria-label="Reset view"
          onClick={reset}
        >
          Reset
        </button>
        <button
          type="button"
          className="btn h-11 min-w-11 px-3"
          aria-label="Zoom out"
          onClick={zoomOut}
        >
          −
        </button>
        <button
          type="button"
          className="btn h-11 min-w-11 px-3"
          aria-label="Zoom in"
          onClick={zoomIn}
        >
          +
        </button>
      </div>

      <div
        role="application"
        aria-label={`${ariaLabel}. Drag to orbit, scroll or pinch to zoom; use the view buttons for front, isometric, top and side, or Reset to return to the default view.`}
        tabIndex={0}
        {...surfaceProps}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
          {scene.drawn.map((f, i) => (
            <polygon
              key={i}
              points={f.screen.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
              fill={f.color}
              stroke="var(--surface)"
              strokeWidth={0.75}
            />
          ))}
          {children ? children(scene.toScreen, { yawDeg, pitchDeg }) : null}
          <text x={width / 2} y={height - 8} textAnchor="middle" fontSize={11} fill="var(--text-faint)">
            Drag to orbit · scroll or pinch to zoom · Reset restores the view
          </text>
        </svg>
      </div>

      {footer ? <p className="mt-1 text-xs text-faint">{footer}</p> : null}
      <p className="mt-1 text-xs text-faint">
        Rendered as an interactive projection — no WebGL needed, so it works on low-end phones.
      </p>
    </div>
  );
}
