/**
 * rc-section-labels — view-aware label placement for RcSection3D.
 *
 * The defect (phone-width pass, 2026-12-02): all four labels (b, d, λx,
 * N.A.) were anchored on the front face (z = extrusion). When the view
 * direction collapses an axis the anchors collapse with it:
 * - Side (yaw ±90°): the section-width axis collapses to one screen x,
 *   so every label lands in a column on the beam's right edge, half on
 *   the concrete, the N.A. text nearly off the canvas.
 * - Top / underside (pitch ±90°): the depth axis collapses, so b and λx
 *   — which share x = 0 — land on top of each other in the centre.
 * The end-on pile-up the pass saw mid-drag is the same cause: the
 * anchors all share one plane, so any axis-aligned view piles them up.
 *
 * Fix: when the view is side-on or steep, spread the anchors along the
 * extrusion (b at the front end, d at the back end, N.A. and λx at
 * mid-length), so the four labels stay separated in screen space at any
 * angle. In the front/iso regime the anchors stay exactly where they
 * were, so the verified default view does not move a pixel. In the side
 * regime the N.A. line and the stress band are drawn along the length
 * (their front-face drawings are edge-on and invisible there), so the
 * labels still point at something drawn.
 *
 * Pure (no React): the smoke drives projectScene + this module and
 * asserts the four label boxes stay inside the viewBox and apart at
 * every preset and across a yaw/pitch sweep.
 */
import type { Projector, V3 } from "./iso-projection";

export type RcLabelRegime = "front" | "side" | "steep";

const deg = (d: number) => (d * Math.PI) / 180;

/** Which view regime the labels are in, from the orbit angles. */
export function rcLabelRegime(yawDeg: number, pitchDeg: number): RcLabelRegime {
  const side = Math.abs(Math.sin(deg(yawDeg)));
  const steep = Math.abs(Math.sin(deg(pitchDeg)));
  if (steep > 0.6) return "steep";
  if (side > 0.6) return "side";
  return "front";
}

export type RcSectionLabelDims = {
  topW: number;
  d: number;
  x: number;
  lambdaX: number;
  extrusion: number;
};

/**
 * Model-space anchor of each label for a regime.
 * - Front: all four on the front face, exactly as before.
 * - Side: b stays at the front end, d moves to the back end, N.A. and λx
 *   to mid-length — the labels spread along the beam instead of piling
 *   in one screen-x column. N.A. and λx share z here but stay apart in
 *   screen y (their depths differ by x − λx/2).
 * - Steep: same z-spread, but N.A. keeps its width offset (x = topW/2)
 *   so it separates from λx in screen x when the depth axis collapses —
 *   at pitch ±90° both would otherwise sit at x = 0, z = mid-length.
 */
export function rcSectionLabelAnchors(
  regime: RcLabelRegime,
  dims: RcSectionLabelDims,
): { b: V3; d: V3; na: V3; lx: V3 } {
  const { topW, d, x, lambdaX, extrusion } = dims;
  if (regime === "front") {
    return {
      b: [0, 60, extrusion],
      d: [-topW / 2 - 60, -d / 2, extrusion],
      na: [topW / 2, -x, extrusion],
      lx: [0, -lambdaX / 2, extrusion],
    };
  }
  if (regime === "side") {
    return {
      b: [0, 60, extrusion],
      d: [-topW / 2 - 60, -d / 2, 0],
      na: [0, -x, extrusion / 2],
      lx: [0, -lambdaX / 2, extrusion / 2],
    };
  }
  return {
    b: [0, 60, extrusion],
    d: [-topW / 2 - 60, -d / 2, 0],
    na: [topW / 2, -x, extrusion / 2],
    lx: [0, -lambdaX / 2, extrusion / 2],
  };
}

/**
 * Model points that join the fit (projectScene extraPoints) so every
 * label anchor is inside the viewBox in every regime. One source of
 * truth — the component and the smoke both use it.
 */
export function rcSectionLabelFitPoints(dims: RcSectionLabelDims): V3[] {
  const front = rcSectionLabelAnchors("front", dims);
  const side = rcSectionLabelAnchors("side", dims);
  const steep = rcSectionLabelAnchors("steep", dims);
  return [
    front.b,
    front.d,
    // The N.A. text starts 6px right of its front anchor and runs ~30px,
    // so the fit allows 30 past it.
    [dims.topW / 2 + 30, -dims.x, dims.extrusion],
    front.lx,
    side.d,
    side.na,
    side.lx,
    steep.na,
  ];
}

export type RcLabelBox = { x0: number; y0: number; x1: number; y1: number };

export type RcLabelPlacement = {
  /** Screen point of the label anchor (the <text> x/y). */
  x: number;
  y: number;
  anchor: "start" | "middle";
  /** Rotation in degrees about the anchor (the d label reads bottom-to-top). */
  rotate: number;
  /** Screen box the rendered text occupies, for the smoke's overlap check. */
  box: RcLabelBox;
};

export type RcSectionLabelLayout = {
  regime: RcLabelRegime;
  /** Draw the N.A. line + stress band along the length (side regime only). */
  sideOverlays: boolean;
  b: RcLabelPlacement;
  d: RcLabelPlacement;
  na: RcLabelPlacement;
  lx: RcLabelPlacement;
};

// JetBrains Mono advance at 11px (0.6em); text is ~9px above the
// baseline and ~3px below it.
const CHAR_W = 6.6;
const TEXT_TOP = 9;
const TEXT_BOTTOM = 3;

function hBox(cx: number, y: number, w: number, anchor: "start" | "middle"): RcLabelBox {
  const x0 = anchor === "middle" ? cx - w / 2 : cx;
  return { x0, y0: y - TEXT_TOP, x1: x0 + w, y1: y + TEXT_BOTTOM };
}

/**
 * Screen placement of the four labels for the current view. The
 * component renders <text> from these placements; the smoke checks the
 * boxes. `texts` are the exact strings rendered, so the box widths come
 * from the same characters the user sees.
 */
export function rcSectionLabels(
  toScreen: Projector,
  view: { yawDeg: number; pitchDeg: number },
  dims: RcSectionLabelDims,
  texts: { b: string; d: string; na: string; lx: string },
): RcSectionLabelLayout {
  const regime = rcLabelRegime(view.yawDeg, view.pitchDeg);
  const spread = regime !== "front";
  const anchors = rcSectionLabelAnchors(regime, dims);
  const { extrusion } = dims;

  const bP = toScreen(anchors.b);
  const bW = texts.b.length * CHAR_W;
  const b: RcLabelPlacement = {
    x: bP.x,
    y: bP.y,
    anchor: "middle",
    rotate: 0,
    box: hBox(bP.x, bP.y, bW, "middle"),
  };

  // The d label sits outside the section. In the front regime its anchor
  // is already clear of the edge; in a spread view the anchor lands on
  // the beam's end, so nudge it outward — away from the beam's projected
  // centre — in screen space.
  const dP = toScreen(anchors.d);
  const dW = texts.d.length * CHAR_W;
  let dX = dP.x;
  if (spread) {
    const c0 = toScreen([0, -dims.d / 2, 0]).x;
    const c1 = toScreen([0, -dims.d / 2, extrusion]).x;
    const centreX = (c0 + c1) / 2;
    dX = dP.x + (dP.x < centreX ? -14 : 14);
  }
  const d: RcLabelPlacement = {
    x: dX,
    y: dP.y,
    anchor: "middle",
    rotate: -90,
    box: { x0: dX - TEXT_TOP / 2 - 1.5, y0: dP.y - dW / 2, x1: dX + TEXT_TOP / 2 + 1.5, y1: dP.y + dW / 2 },
  };

  const naP = toScreen(anchors.na);
  const naW = texts.na.length * CHAR_W;
  const na: RcLabelPlacement = spread
    ? {
        x: naP.x,
        y: naP.y - 8,
        anchor: "middle",
        rotate: 0,
        box: hBox(naP.x, naP.y - 8, naW, "middle"),
      }
    : {
        x: naP.x + 6,
        y: naP.y + 3,
        anchor: "start",
        rotate: 0,
        box: hBox(naP.x + 6, naP.y + 3, naW, "start"),
      };

  const lxP = toScreen(anchors.lx);
  const lxW = texts.lx.length * CHAR_W;
  const lx: RcLabelPlacement = {
    x: lxP.x,
    y: lxP.y,
    anchor: "middle",
    rotate: 0,
    box: hBox(lxP.x, lxP.y, lxW, "middle"),
  };

  return { regime, sideOverlays: regime === "side", b, d, na, lx };
}
