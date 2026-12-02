"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import type { IsoFace, Projector, V3 } from "./iso-projection";
import { projectScene } from "./iso-projection";

/**
 * IsoView — the shared shell around any isometric 3D view built on
 * `iso-projection`. Owns the orbit state (yaw/pitch/zoom), the Front / Iso /
 * Top / Side preset buttons, drag-to-orbit and keyboard orbit, and renders
 * the projected faces. The figure itself supplies the faces (built from the
 * result payload) and, optionally, extras — labels and arrows drawn in
 * screen space from the same `toScreen` the faces use.
 *
 * Controls mirror Frame3DView's conventions (same preset labels, same 44px
 * buttons, same drag/keys) so every 3D view in the app behaves the same.
 */
const VIEW_PRESETS: { label: string; yaw: number; pitch: number }[] = [
  { label: "Front", yaw: 0, pitch: 0 },
  { label: "Iso", yaw: -35, pitch: 28 },
  { label: "Top", yaw: 0, pitch: 88 },
  { label: "Side", yaw: 90, pitch: 0 },
];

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
  /** Extras drawn over the faces: labels, arrows — receives the projector. */
  children?: (toScreen: Projector) => ReactNode;
  className?: string;
}) {
  const [yawDeg, setYawDeg] = useState(-35);
  const [pitchDeg, setPitchDeg] = useState(28);
  const [zoom, setZoom] = useState(1);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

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

  if (!faces.length) return <p className="text-sm text-muted">No 3D geometry available.</p>;

  return (
    <div className={className}>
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
        <button
          type="button"
          className="btn h-11 min-w-11 px-3"
          aria-label="Zoom out"
          onClick={() => setZoom((z) => Math.max(0.6, z / 1.2))}
        >
          −
        </button>
        <button
          type="button"
          className="btn h-11 min-w-11 px-3"
          aria-label="Zoom in"
          onClick={() => setZoom((z) => Math.min(2.5, z * 1.2))}
        >
          +
        </button>
      </div>

      <div
        role="application"
        aria-label={`${ariaLabel}. Drag to orbit; use the view buttons for front, isometric, top and side.`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ touchAction: "pan-y", cursor: "grab" }}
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
          {children ? children(scene.toScreen) : null}
          <text x={width / 2} y={height - 8} textAnchor="middle" fontSize={11} fill="var(--text-faint)">
            Drag to orbit · Front / Iso / Top / Side set the view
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
