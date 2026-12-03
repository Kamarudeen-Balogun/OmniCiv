"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * SteelColumn3D — the column (struct.steel_column) as a 3D prism at
 * its governing effective length. With flange/web dims the section is
 * an I (bf = 2·b_outstand + web_t, D = web_d + 2·T — the section outline
 * the classification already uses); without them it is a nominal
 * 200 mm square prism, stated in the footer. Either way the outline is
 * a display aid — P_c, λ and the governing axis are the run's own.
 * Height runs along model y; the section sits in the x–z plane.
 */
const STEEL = "rgb(148,163,184)";
const MONO = "JetBrains Mono, monospace";
const NOMINAL_SIDE = 200; // mm, stated in the footer

export function SteelColumn3D({
  heightMm = 0,
  lambdaX = 0,
  lambdaY = 0,
  governingAxis = "y",
  pC = 0,
  axialLoad = null,
  utilisation = null,
  bf = null,
  D = null,
  tf = null,
  tw = null,
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  heightMm?: number;
  lambdaX?: number;
  lambdaY?: number;
  governingAxis?: string;
  pC?: number;
  axialLoad?: number | null;
  utilisation?: number | null;
  bf?: number | null;
  D?: number | null;
  tf?: number | null;
  tw?: number | null;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const ok = heightMm > 0;
  const hasSection = bf != null && D != null && tf != null && tw != null;
  const H = heightMm;
  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    if (hasSection) {
      const b = bf as number;
      const dep = D as number;
      const t = tf as number;
      const w = tw as number;
      return [
        // Bottom flange, web, top flange — height along y.
        ...axisBox([0, 0, 0], [b, t, dep], STEEL),
        ...axisBox([(b - w) / 2, t, 0], [(b + w) / 2, H - t, dep], STEEL),
        ...axisBox([0, H - t, 0], [b, H, dep], STEEL),
      ];
    }
    return axisBox([0, 0, 0], [NOMINAL_SIDE, H, NOMINAL_SIDE], STEEL);
  }, [ok, hasSection, bf, D, tf, tw, H]);
  if (!ok) return <p className="text-sm text-muted">No steel column in this result.</p>;

  const gov = governingAxis === "x" ? "x" : "y";
  const govLambda = gov === "x" ? lambdaX : lambdaY;
  const midX = hasSection ? (bf as number) / 2 : NOMINAL_SIDE / 2;
  const topAnchor: V3 = [midX, H + 120, hasSection ? (D as number) / 2 : NOMINAL_SIDE / 2];
  const midAnchor: V3 = [midX, H / 2, hasSection ? (D as number) / 2 : NOMINAL_SIDE / 2];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Steel column in 3D: ${H} ${lengthUnit} high, ` +
        (hasSection
          ? `I-section ${bf} × ${D} mm from the flange/web dims. `
          : `nominal ${NOMINAL_SIDE} mm square prism — no flange or web dims were supplied. `) +
        `P_c = ${pC} ${forceUnit}, governing axis ${gov}–${gov} (λ = ${govLambda}).`
      }
      extraPoints={[topAnchor, midAnchor]}
      className={className}
      footer={
        <>
          {hasSection ? (
            <>I-section {bf} × {D} mm (bf = 2·b_outstand + web_t, D = web_d + 2·T).</>
          ) : (
            <>Nominal {NOMINAL_SIDE} mm square prism — no flange or web dimensions were supplied, so the section outline is a display aid, not a result.</>
          )}{" "}
          Height is the governing effective length, {H} {lengthUnit}. P_c = {pC} {forceUnit};
          λ_x = {lambdaX}, λ_y = {lambdaY}, governing {gov}–{gov}
          {axialLoad != null ? `; F_c = ${axialLoad} ${forceUnit}, U = ${utilisation}` : ""}.
        </>
      }
    >
      {(toScreen) => {
        const t = toScreen(topAnchor);
        const m = toScreen(midAnchor);
        return (
          <g>
            <text x={t.x} y={t.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {axialLoad != null ? `F_c = ${axialLoad} ${forceUnit} · ` : ""}P_c = {pC} {forceUnit}
            </text>
            <text x={m.x} y={m.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              governs: {gov}–{gov}, λ = {govLambda}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
