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
 *
 * SECOND-CLICK FAILURES (live, 2026-12-04, chat Send and wizard Continue,
 * 3+ times): the first tap intermittently did nothing and only the second
 * submitted. Two holes in this module, both fixed here:
 *   1. the 500ms press guard was scope-blind — it swallowed a tap on the
 *      NEXT step within 500ms of the previous advance, which is a brisk
 *      user moving through the wizard, not a double-tap. The guard now
 *      only applies in the same scope as the last advance (the caller
 *      passes its context token: wizard step, chat send count).
 *   2. the 12px movement tolerance swallowed thumb taps — a tap's natural
 *      drift often exceeds 12px, and with pointerdown's preventDefault
 *      already killing the click, the tap had no fallback at all. The
 *      tolerance is now 24px; a real scroll moves far further.
 * A canceled press (pointercancel) now also disarms explicitly, so a
 * taken-over touch never leaves a stale armed press behind.
 *
 * THIRD HOLE (live, 2026-12-04 15:04, chat Send on the owner's phone,
 * both fresh threads): the first tap after typing did not submit, the
 * second did — AFTER the two fixes above were already live. The freeze
 * holds only while preventDefault holds: if the keyboard still dismisses
 * (or the layout still shifts for any reason) the button moves out from
 * under the finger between pointerdown and pointerup, so pointerup
 * lands on a different element, send() never runs — and the click was
 * already suppressed by preventDefault, so the tap is lost entirely.
 * The second tap works because the layout is stable by then. The fix
 * is pointer capture (navPressCapture, called by the caller right after
 * a handled navPressDown): setPointerCapture retargets every later
 * event in this press to the button, so pointerup reaches it even if
 * the layout shifts. Capture does not stop a scroll: the browser still
 * fires pointercancel when it takes the touch over, and navPressCancel
 * disarms as before.
 */

export type NavPressState = {
  /** ms timestamp of the last advance (Date.now()). */
  lastAdvance: number;
  /** Pointer position at pointerdown, for the tap-vs-scroll check. */
  startX: number;
  startY: number;
  /** True between a handled pointerdown and its pointerup. */
  armed: boolean;
  /** Scope of the press in flight (the caller's context token — the
   *  wizard step, the chat's send count). Set at pointerdown. */
  scope: unknown;
  /** Scope of the last advance. A press in a DIFFERENT scope is a new
   *  context, never a habitual second tap (see navPressDown). */
  lastScope: unknown;
};

export function createNavPressState(): NavPressState {
  return { lastAdvance: 0, startX: 0, startY: 0, armed: false, scope: undefined, lastScope: undefined };
}

/** A press within this window of an advance is a habitual second tap: swallow it. */
export const NAV_PRESS_GUARD_MS = 500;
/** A click within this window of an advance already happened via the press: ignore it. */
export const NAV_PRESS_CLICK_GUARD_MS = 1000;
/** Pointer travel beyond this on release means a scroll gesture, not a tap.
 *  24px, not 12: a thumb tap's natural touchdown-to-liftoff drift often
 *  exceeds 12px, and a tap that drifts that far was swallowed outright —
 *  pointerdown's preventDefault already killed the click fallback — so
 *  the first tap did nothing and only the second submitted (live
 *  2026-12-04, chat Send and wizard Continue, 3+ times). A real scroll
 *  moves far further than 24px, and the layout is frozen at press time,
 *  so 24px still never advances on a scroll. */
export const NAV_PRESS_MOVE_PX = 24;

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
 *
 * `scope` is the caller's context token (wizard step, chat send count).
 * The guard only swallows a press in the SAME scope as the last advance:
 * a tap on a NEW step within 500ms of the previous advance is a brisk
 * user moving through the wizard, not a habitual double-tap — the old
 * scope-blind guard swallowed it, so the first tap on the next step did
 * nothing and only the second advanced (live 2026-12-04). A second tap
 * in the same scope is still swallowed. Callers that pass no scope keep
 * the old behaviour.
 */
export function navPressDown(
  state: NavPressState,
  e: PressEventLike,
  now: number = Date.now(),
  scope?: unknown,
): boolean {
  if (e.pointerType === "mouse") return false;
  const scopeChanged =
    scope !== undefined && state.lastScope !== undefined && scope !== state.lastScope;
  if (!scopeChanged && now - state.lastAdvance < NAV_PRESS_GUARD_MS) {
    state.armed = false;
    return true;
  }
  state.startX = e.clientX;
  state.startY = e.clientY;
  state.armed = true;
  state.scope = scope;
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
  state.lastScope = state.scope;
  return true;
}

/**
 * Pointercancel: the browser took the touch over (a scroll starting
 * elsewhere, an interruption) — the press ends with no advance, and
 * the armed flag must not survive it, or the next press's bookkeeping
 * starts from a stale press. The tap itself is lost (a cancel means
 * the user was scrolling, not tapping), but the NEXT tap must work.
 */
export function navPressCancel(state: NavPressState): void {
  state.armed = false;
}

/** True when a click fires within the guard window of a press-advance: ignore it. */
export function navClickAfterPress(
  state: NavPressState,
  now: number = Date.now(),
): boolean {
  return now - state.lastAdvance < NAV_PRESS_CLICK_GUARD_MS;
}

/**
 * Pointer capture for a handled press: retarget every later event in
 * this press to the button, so pointerup reaches it even if the layout
 * shifts under the finger (keyboard dismissing despite the freeze).
 * The caller calls this right after a handled navPressDown, before
 * preventDefault returns — capture is a hardening, not the advance:
 * a browser that refuses it (or a test double without it) must not
 * break the tap, so this never throws. Capture does not stop a scroll
 * — the browser still fires pointercancel, and navPressCancel disarms.
 */
export function navPressCapture(
  e: {
    currentTarget?: { setPointerCapture?: (pointerId: number) => void } | null;
    pointerId?: number;
  },
): void {
  try {
    if (typeof e.pointerId === "number") {
      e.currentTarget?.setPointerCapture?.(e.pointerId);
    }
  } catch {
    // Capture refused — the press still advances on pointerup if the
    // layout holds; never let the hardening break the tap.
  }
}
