"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * Settlement3D — the footing over its layered profile
 * (geotech.settlement) in 3D: the footing block at its founding depth
 * over the soil layers below the base, each layer its own shade. The
 * plan is the footing's own B × L; the layer depths are the engine's
 * (Schmertmann stack, or the 2B display depth for the elastic
 * method). Settlement itself is millimetres against metres and is
 * not drawn displaced — the values are labelled. The I_z triangle
 * lives in the 2D figure.
 */
const FOOTING = "rgb(148,163,184)";
const LAYER_SHADES = ["rgb(183,121,31)", "rgb(14,159,110)", "rgb(31,111,235)", "rgb(214,69,69)"];
const MONO = "JetBrains Mono, monospace";

export function Settlement3D({
  method = "elastic",
  B = 0,
  L = 0,
  Df = 0,
  q = 0,
  sIMm = 0,
  sTotalMm = 0,
  sAllowMm = 0,
  utilisation = 0,
  layers = [],
  className,
}: {
  method?: string;
  B?: number;
  L?: number;
  Df?: number;
  q?: number;
  sIMm?: number;
  sTotalMm?: number;
  sAllowMm?: number;
  utilisation?: number;
  layers?: { topM: number; bottomM: number; EMPa: number }[];
  className?: string;
}) {
  const depth = layers.length > 0 ? layers[layers.length - 1].bottomM : 2 * B;
  const ok = B > 0 && L > 0 && depth > 0;
  const slab = 0.12; // nominal footing slab thickness when Df = 0 (disclosed)

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    const out: IsoFace[] = [];
    // Soil layers below the base (y negative downward from the base).
    layers.forEach((l, i) => {
      out.push(
        ...axisBox(
          [-B / 2, -Df - l.bottomM, -L / 2],
          [B / 2, -Df - l.topM, L / 2],
          LAYER_SHADES[i % LAYER_SHADES.length],
        ),
      );
    });
    // Footing block: from the surface down to its base; a slab above
    // the surface when the founding depth is zero.
    if (Df > 0) {
      out.push(...axisBox([-B / 2, -Df, -L / 2], [B / 2, 0, L / 2], FOOTING));
    } else {
      out.push(...axisBox([-B / 2, 0, -L / 2], [B / 2, slab, L / 2], FOOTING));
    }
    return out;
  }, [ok, B, L, Df, layers, slab]);

  if (!ok) return <p className="text-sm text-muted">No settlement profile in this result.</p>;

  const topY = Df > 0 ? 0.4 : slab + 0.4;
  const extra: V3[] = [
    [0, topY, 0],
    [B / 2 + 0.4, -Df - depth / 2, 0],
    [0, -Df - depth - 0.4, 0],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Footing ${B} × ${L} m at founding depth ${Df} m over ${layers.length} soil layer(s) to ${depth} m below the base, ` +
        `under ${q} kPa; immediate settlement ${sIMm} mm, total ${sTotalMm} mm against an allowable ${sAllowMm} mm (utilisation ${utilisation}).`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Footing {B} × {L} m at Df = {Df} m over {layers.length} layer(s) to {depth} m below the
          base{method === "elastic" ? " (2B display depth — the elastic method names no influence depth)" : ""}.
          S_i = {sIMm} mm, S = {sTotalMm} mm vs S_allow = {sAllowMm} mm (U = {utilisation}). The
          settlement is millimetres against metres and is labelled, not drawn displaced
          {Df === 0 ? "; the footing slab is a nominal 0.12 m where Df = 0" : ""}. Drag to orbit, or use
          Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([0, topY, 0]);
        const mid = toScreen([B / 2 + 0.4, -Df - depth / 2, 0]);
        const bot = toScreen([0, -Df - depth - 0.4, 0]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              q = {q} kPa · S_i = {sIMm} mm
            </text>
            <text x={mid.x} y={mid.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {layers.length} layer(s) · E_s {layers.map((l) => l.EMPa).join(" / ")} MPa
            </text>
            <text x={bot.x} y={bot.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              S = {sTotalMm} mm vs S_allow = {sAllowMm} mm
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
