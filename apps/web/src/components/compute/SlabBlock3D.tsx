"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * SlabBlock3D — the generic 3D slab block shared by the three slab
 * methods: a Lx × Ly slab drawn to the overall depth h when the payload
 * carries it (else to the effective depth d, with the disclosure), with
 * optional column stubs rising from it (DDM: one per column line).
 * Drawn from the plot payload only.
 *
 * Honesty notes (also in the caption): each column stub rises 1 m, a
 * stated nominal height — the payload carries no column height. No bar
 * layout is drawn: the payload carries no bar data. The moments and
 * strip widths are drawn in the 2D plan/section, not here.
 */
const CONCRETE = "rgb(148,163,184)";
const COLUMN = "rgb(100,116,139)";
const STUB_MM = 1000; // 1 m nominal column stub, stated in the caption
const MONO = "JetBrains Mono, monospace";

export type SlabBlockColumn = {
  x: number; // mm from the min-x edge, column centre
  z: number; // mm from the min-z edge, column centre
  w: number; // mm, column size along x
  d: number; // mm, column size along z
  label?: string;
};

export function SlabBlock3D({
  Lx = 0,
  Ly = 0,
  d = 0,
  h = null,
  unit = "mm",
  columns = [],
  caption = "",
  className,
}: {
  Lx?: number;
  Ly?: number;
  d?: number;
  h?: number | null;
  unit?: string;
  columns?: SlabBlockColumn[];
  caption?: string;
  className?: string;
}) {
  const ok = Lx > 0 && Ly > 0 && d > 0;
  const hasH = h != null && h > 0;
  const depth = hasH ? (h as number) : d;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    return [
      ...axisBox([0, -depth, 0], [Lx, 0, Ly], CONCRETE),
      ...columns.flatMap((c) =>
        axisBox(
          [c.x - c.w / 2, 0, c.z - c.d / 2],
          [c.x + c.w / 2, STUB_MM, c.z + c.d / 2],
          COLUMN,
        ),
      ),
    ];
  }, [ok, Lx, Ly, depth, columns]);

  if (!ok) return <p className="text-sm text-muted">No slab in this result.</p>;

  const lxAnchor: V3 = [Lx / 2, 60, Ly + 120];
  const dAnchor: V3 = [-140, -depth / 2, Ly / 2];
  const colAnchor: V3 =
    columns.length > 0
      ? [columns[0].x, STUB_MM + 140, columns[0].z]
      : [Lx / 2, 140, Ly / 2];
  const extra: V3[] = [lxAnchor, dAnchor, colAnchor];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Slab in 3D: ${Lx} by ${Ly} ${unit} slab drawn to ` +
        (hasH
          ? `overall depth h = ${h} ${unit} (effective depth d = ${d} ${unit})`
          : `effective depth ${d} ${unit} — the payload carries no overall depth h`) +
        (columns.length > 0 ? `, with ${columns.length} column stubs.` : `.`) +
        (caption ? ` ${caption}` : "")
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          {hasH ? (
            <>Block drawn to the overall depth h = {h} {unit} (effective depth d = {d} {unit}).</>
          ) : (
            <>Block drawn to the effective depth d = {d} {unit} — the payload carries no overall depth h.</>
          )}{" "}
          {columns.length > 0 && (
            <>
              Column stubs rise {STUB_MM} {unit} (1 m, stated nominal — the payload carries no
              column height).{" "}
            </>
          )}
          No bar layout is drawn — the payload carries no bar data.
          {caption ? ` ${caption}` : ""}
        </>
      }
    >
      {(toScreen) => {
        const lxLabel = toScreen(lxAnchor);
        const dLabel = toScreen(dAnchor);
        const colLabel = toScreen(colAnchor);
        return (
          <g>
            <text x={lxLabel.x} y={lxLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {Lx} × {Ly} {unit}
            </text>
            <text
              x={dLabel.x}
              y={dLabel.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              stroke="var(--bg)"
              strokeWidth={3}
              paintOrder="stroke"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${dLabel.x} ${dLabel.y})`}
            >
              {hasH ? `h = ${h} ${unit}` : `d = ${d} ${unit}`}
            </text>
            {columns.length > 0 && (
              <text x={colLabel.x} y={colLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
                {columns[0].label ?? "column"}
              </text>
            )}
          </g>
        );
      }}
    </IsoView>
  );
}
