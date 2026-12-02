"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * useOrbit — the ONE orbit interaction for every 3D view in the app
 * (GUARDRAILS.md §9: interactive on phone and desktop). IsoView (all eight
 * payload 3D views) and Frame3DView both use it, so a fix here fixes every
 * view at once. The views stay payload-only — this hook owns camera state
 * and gestures, never an engineering number.
 *
 * What it gives every view:
 * - Drag to rotate freely: full 360° yaw (unbounded), pitch −88°…88° so
 *   every side is reachable, front/back/top/underside included.
 * - Zoom: mouse wheel, two-finger pinch, +/- buttons, keyboard +/−; clamped
 *   0.6–2.5× so the model can never be lost.
 * - Front / Iso / Top / Side presets + a Reset (default Iso view, zoom 1).
 * - Touch-first: pointer events throughout; `touch-action: none` on the
 *   orbit surface so dragging the view never scrolls the page instead —
 *   page scrolling still works when the drag starts outside the view.
 * - Keyboard: arrows rotate, +/− zoom, 0 or Home resets.
 * - Drag-vs-tap: pointer capture engages only once the pointer has moved
 *   past a small threshold, and a drag suppresses the click that follows it
 *   — so orbiting across a member in Frame3DView never accidentally
 *   isolates it, while a plain tap still does.
 *
 * The pure helpers (clampPitch / clampZoom / applyDragDelta /
 * applyWheelDelta / pinchScaleFactor) carry the gesture maths so the smoke
 * can check them headlessly, with no DOM.
 */

export const ORBIT_DEFAULTS = { yaw: -35, pitch: 28, zoom: 1 } as const;

export const ORBIT_LIMITS = {
  minPitch: -88,
  maxPitch: 88,
  minZoom: 0.6,
  maxZoom: 2.5,
  /** px of pointer travel before a press becomes a drag. */
  dragThresholdPx: 4,
  /** deg of yaw/pitch per px of drag. */
  dragDegreesPerPx: 0.5,
  /** deg per arrow-key press. */
  keyStepDeg: 5,
  /** zoom step for buttons / keyboard. */
  zoomStep: 1.2,
} as const;

export const ORBIT_PRESETS: { label: string; yaw: number; pitch: number }[] = [
  { label: "Front", yaw: 0, pitch: 0 },
  { label: "Iso", yaw: -35, pitch: 28 },
  { label: "Top", yaw: 0, pitch: 88 },
  { label: "Side", yaw: 90, pitch: 0 },
];

export function clampPitch(p: number): number {
  return Math.min(ORBIT_LIMITS.maxPitch, Math.max(ORBIT_LIMITS.minPitch, p));
}

export function clampZoom(z: number): number {
  return Math.min(ORBIT_LIMITS.maxZoom, Math.max(ORBIT_LIMITS.minZoom, z));
}

/** One drag step: dx px right orbits yaw +, dy px down pitches down. */
export function applyDragDelta(
  state: { yaw: number; pitch: number },
  dx: number,
  dy: number,
): { yaw: number; pitch: number } {
  return {
    yaw: state.yaw + dx * ORBIT_LIMITS.dragDegreesPerPx,
    pitch: clampPitch(state.pitch - dy * ORBIT_LIMITS.dragDegreesPerPx),
  };
}

/** One wheel step: deltaY < 0 (up) zooms in, > 0 zooms out. */
export function applyWheelDelta(zoom: number, deltaY: number, deltaMode = 0): number {
  const dy = deltaMode === 1 ? deltaY * 33 : deltaY;
  return clampZoom(zoom * Math.exp(-dy * 0.0012));
}

/** Pinch factor: new finger distance over the previous one. */
export function pinchScaleFactor(prevDist: number, nextDist: number): number {
  if (prevDist <= 0 || nextDist <= 0) return 1;
  return nextDist / prevDist;
}

type PointerMap = Map<number, { x: number; y: number }>;

export function useOrbit() {
  const [yawDeg, setYawDeg] = useState<number>(ORBIT_DEFAULTS.yaw);
  const [pitchDeg, setPitchDeg] = useState<number>(ORBIT_DEFAULTS.pitch);
  const [zoom, setZoom] = useState<number>(ORBIT_DEFAULTS.zoom);

  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<PointerMap>(new Map());
  const dragRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
    captured: boolean;
    pinch: { dist: number; midX: number; midY: number } | null;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const reset = useCallback(() => {
    setYawDeg(ORBIT_DEFAULTS.yaw);
    setPitchDeg(ORBIT_DEFAULTS.pitch);
    setZoom(ORBIT_DEFAULTS.zoom);
  }, []);

  const applyPreset = useCallback((yaw: number, pitch: number) => {
    setYawDeg(yaw);
    setPitchDeg(pitch);
  }, []);

  const zoomIn = useCallback(() => setZoom((z) => clampZoom(z * ORBIT_LIMITS.zoomStep)), []);
  const zoomOut = useCallback(() => setZoom((z) => clampZoom(z / ORBIT_LIMITS.zoomStep)), []);

  const onPointerDown = useCallback((e: PointerEvent<HTMLDivElement>) => {
    suppressClickRef.current = false;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointersRef.current.values()];
    if (pts.length === 2) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      // The second finger turns the gesture into a pinch: keep the drag
      // state, but rotate/zoom from the two-finger midpoint from here on.
      if (dragRef.current) dragRef.current.pinch = { dist, midX, midY };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      if (dragRef.current) dragRef.current.captured = true;
      return;
    }
    if (pts.length !== 1) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
      captured: false,
      pinch: null,
    };
    // No capture yet: a plain tap must still reach the figure underneath
    // (Frame3DView member isolation). Capture engages on first real move.
  }, []);

  const onPointerMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || !pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointersRef.current.values()];
    const el = e.currentTarget as HTMLElement;

    if (pts.length >= 2 && d.pinch) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      setZoom((z) => clampZoom(z * pinchScaleFactor(d.pinch!.dist, dist)));
      setYawDeg((y) => y + (midX - d.pinch!.midX) * ORBIT_LIMITS.dragDegreesPerPx);
      setPitchDeg((p) => clampPitch(p - (midY - d.pinch!.midY) * ORBIT_LIMITS.dragDegreesPerPx));
      d.pinch = { dist, midX, midY };
      d.moved = true;
      return;
    }

    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < ORBIT_LIMITS.dragThresholdPx) return;
      d.moved = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Pointer already gone (cancelled mid-gesture) — drag ends below.
      }
      d.captured = true;
    }
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    setYawDeg((y) => y + dx * ORBIT_LIMITS.dragDegreesPerPx);
    setPitchDeg((p) => clampPitch(p - dy * ORBIT_LIMITS.dragDegreesPerPx));
  }, []);

  const endPointer = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    pointersRef.current.delete(e.pointerId);
    if (!d) return;
    if (pointersRef.current.size === 0) {
      // A drag ends here: swallow the click that follows it, so orbiting
      // never triggers a tap action on the figure underneath.
      suppressClickRef.current = d.moved;
      dragRef.current = null;
      return;
    }
    // One finger lifted mid-pinch: re-anchor the remaining pointer so the
    // single-finger drag resumes without a jump.
    const remaining = [...pointersRef.current.values()][0];
    d.lastX = remaining.x;
    d.lastY = remaining.y;
    d.startX = remaining.x;
    d.startY = remaining.y;
    d.pinch = null;
  }, []);

  const onClickCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowLeft") setYawDeg((y) => y - ORBIT_LIMITS.keyStepDeg);
      else if (e.key === "ArrowRight") setYawDeg((y) => y + ORBIT_LIMITS.keyStepDeg);
      else if (e.key === "ArrowUp") setPitchDeg((p) => clampPitch(p + ORBIT_LIMITS.keyStepDeg));
      else if (e.key === "ArrowDown") setPitchDeg((p) => clampPitch(p - ORBIT_LIMITS.keyStepDeg));
      else if (e.key === "+" || e.key === "=") setZoom((z) => clampZoom(z * ORBIT_LIMITS.zoomStep));
      else if (e.key === "-") setZoom((z) => clampZoom(z / ORBIT_LIMITS.zoomStep));
      else if (e.key === "0" || e.key === "Home") reset();
      else return;
      e.preventDefault();
    },
    [reset],
  );

  // Wheel zoom needs a native non-passive listener: React's onWheel is
  // passive at the root, so preventDefault there cannot stop the page
  // from scrolling under the cursor.
  useEffect(() => {
    const el = surfaceRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => applyWheelDelta(z, e.deltaY, e.deltaMode));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return {
    yawDeg,
    pitchDeg,
    zoom,
    setYawDeg,
    setPitchDeg,
    setZoom,
    reset,
    applyPreset,
    zoomIn,
    zoomOut,
    /** Spread onto the orbit surface div (ref + handlers + touch-action). */
    surfaceProps: {
      ref: surfaceRef,
      onPointerDown,
      onPointerMove,
      onPointerUp: endPointer,
      onPointerCancel: endPointer,
      onClickCapture,
      onKeyDown,
      style: { touchAction: "none", cursor: "grab" },
    },
  };
}
