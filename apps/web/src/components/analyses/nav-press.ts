/**
 * nav-press — one-tap advance for the wizard's sticky Back/Continue bar.
 *
 * ROOT CAUSE (live, 2026-12-03, admin, extension browser, 360 CSS px):
 * after typing a value, the FIRST Continue tap does not advance; the second
 * does (reproduced 2/2 on strip footing — N_Ed 180→200, q_allow 150→160 —
 * and twice more in the pump wizard after typing NPSH values; taps WITHOUT
 * a preceding typing advance first time, every time). Round 3 blamed the
 * virtual keyboard hiding the bar and set `interactiveWidget:
 * "resizes-content"` in app/layout.tsx — that did NOT fix it, and the
 * theory was wrong for the wrong reason: resizes-content keeps the bar
 * VISIBLE while typing, but the layout viewport still grows back when the
 * keyboard dismisses. The real sequence on a phone:
 *   1. user types → keyboard up, layout viewport shrunk, sticky bar sits
 *      just above the keyboard;
 *   2. user taps Continue → touchstart on the button, the input blurs, the
 *      keyboard starts dismissing and the layout viewport grows back, so
 *      the sticky bar drops by the keyboard height UNDER the finger
 *      between touchstart and click;
 *   3. the click is suppressed (press and release land on different
 *      elements) — the tap is swallowed. The second tap works because the
 *      keyboard is already gone and the layout is stable.
 * Evidence it is the layout shift, not validation: the button is enabled
 * (inputsValid is a pure function of committed values, NumberField commits
 * on every keystroke), there is no onBlur/onFocus handler anywhere in the
 * wizard, and the failure tracks the keyboard (only after typing), never
 * the values. The viewport meta IS in the served build — it just cannot
 * stop the bar moving on dismiss.
 *
 * FIX: freeze the layout at press time and advance on release-if-it-was-a-tap.
 *   - pointerdown (touch/pen only): preventDefault, so the input never
 *     blurs, the keyboard never starts dismissing, and the bar never moves
 *     under the finger. Canceling pointerdown also suppresses the
 *     compatibility mouse events, so the same tap can never also fire a
 *     click (which would double-advance, or land on the NEXT step's button
 *     after the step changes). Mouse keeps the normal click path — a mouse
 *     has no virtual keyboard to dismiss — and keyboard activation
 *     (Enter/Space) fires click only and is unaffected.
 *   - pointerup: advance only if the pointer barely moved (≤12px) — a tap,
 *     not a scroll gesture starting on the bar.
 *   - guard: a press within 500ms of an advance is swallowed (a habitual
 *     second tap must not skip a step), and a click within 1s of an advance
 *     is ignored (belt and braces for a browser that fires one anyway).
 * Disabled buttons never fire pointer events, so the invalid-step guard
 * (Continue off when inputsValid is false) is untouched.
 *
 * Pure functions with an explicit `now` so the node smoke can drive the
 * whole sequence with fake events — a real virtual keyboard cannot be
 * simulated in node, so the smoke proves the decision logic and the wiring,
 * and the live re-check proves the tap itself.
 */

export type NavPressState = {
  /** ms timestamp of the last advance (Date.now()). */
  lastAdvance: number;
  /** Pointer position at pointerdown, for the tap-vs-scroll check. */
  startX: number;
  startY: number;
  /** True between a handled pointerdown and its pointerup. */
  armed: boolean;
};

export function createNavPressState(): NavPressState {
  return { lastAdvance: 0, startX: 0, startY: 0, armed: false };
}

/** A press within this window of an advance is a habitual second tap: swallow it. */
export const NAV_PRESS_GUARD_MS = 500;
/** A click within this window of an advance already happened via the press: ignore it. */
export const NAV_PRESS_CLICK_GUARD_MS = 1000;
/** Pointer travel beyond this on release means a scroll gesture, not a tap. */
export const NAV_PRESS_MOVE_PX = 12;

type PressEventLike = {
  pointerType: string;
  clientX: number;
  clientY: number;
};

type ReleaseEventLike = {
  clientX: number;
  clientY: number;
};

/**
 * Pointerdown: returns true when the caller must preventDefault (touch/pen
 * press — freeze the layout by keeping the input focused). Returns false
 * for mouse (normal click path) and for nothing else. A press inside the
 * guard window still returns true so its click is suppressed too — the tap
 * already advanced, the second one must do nothing at all.
 */
export function navPressDown(
  state: NavPressState,
  e: PressEventLike,
  now: number = Date.now(),
): boolean {
  if (e.pointerType === "mouse") return false;
  if (now - state.lastAdvance < NAV_PRESS_GUARD_MS) {
    state.armed = false;
    return true;
  }
  state.startX = e.clientX;
  state.startY = e.clientY;
  state.armed = true;
  return true;
}

/**
 * Pointerup: returns true when the press should advance — armed by a
 * handled pointerdown and the pointer barely moved. A scroll gesture
 * (moved past NAV_PRESS_MOVE_PX) returns false and disarms.
 */
export function navPressUp(
  state: NavPressState,
  e: ReleaseEventLike,
  now: number = Date.now(),
): boolean {
  if (!state.armed) return false;
  state.armed = false;
  const moved = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
  if (moved > NAV_PRESS_MOVE_PX) return false;
  state.lastAdvance = now;
  return true;
}

/** True when a click fires within the guard window of a press-advance: ignore it. */
export function navClickAfterPress(
  state: NavPressState,
  now: number = Date.now(),
): boolean {
  return now - state.lastAdvance < NAV_PRESS_CLICK_GUARD_MS;
}
