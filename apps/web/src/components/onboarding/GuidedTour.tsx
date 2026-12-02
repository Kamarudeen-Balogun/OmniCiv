"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useTour } from "@/lib/stores/tour";

/**
 * GuidedTour — a responsive, spotlight-style product tour.
 *
 *   • Auto-starts ONCE per device (localStorage flag) on first visit to the
 *     dashboard; re-launchable any time via the `useTour().start()` store.
 *     Once the tour has been seen or skipped — finished, skipped, Esc, or
 *     dismissed by tapping outside it — it never auto-starts again, on any
 *     later dashboard visit. The flag is written by `finish()` (the single
 *     exit path), never by merely opening the tour, and is kept both in
 *     localStorage and as an in-session fallback so a blocked-storage tab
 *     still cannot re-pop the tour. The last step's Done button finishes
 *     through the same `finish()` call, not through a state-updater side
 *     effect, so completing the tour always records it.
 *   • Anchors to real elements by their `[data-tour="…"]` attribute. When two
 *     variants of an anchor exist (desktop + mobile), it spotlights whichever is
 *     actually visible. Steps whose target is absent are skipped; steps with no
 *     target render as centered cards (welcome / finish).
 *   • Desktop: coach-mark popover beside the highlighted element. Mobile: a
 *     bottom sheet. Keyboard: →/Enter next, ← back, Esc skip. Focus lands on the
 *     primary button each step.
 *
 * Purely presentational + client-only; renders nothing on the server and while
 * inactive, so it is safe to mount globally in the app shell.
 */

export type TourStep = {
  id: string;
  /** value of a `[data-tour="…"]` anchor; omit for a centered card */
  target?: string;
  title: string;
  body: string;
  icon?: IconName;
};

const DONE_KEY = "omniciv:tour:v1";
/** Same-session fallback for when storage is unavailable: once the tour has
 *  been seen or skipped in this tab, never auto-start it again here. */
let seenThisSession = false;

/** True once the tour has been seen or skipped — localStorage, or the
 *  in-session flag when storage cannot be read (private mode, disabled). */
function hasSeenTour(): boolean {
  if (seenThisSession) return true;
  try {
    return window.localStorage.getItem(DONE_KEY) === "1";
  } catch {
    return false;
  }
}
/** breathing room (px) painted around a highlighted element */
const PAD = 8;

const DEFAULT_STEPS: TourStep[] = [
  {
    id: "welcome",
    icon: "sparkle",
    title: "Welcome to OmniCiv",
    body: "A 30-second tour of the essentials. Everything here is worked out step by step and cited to a standard — no black boxes.",
  },
  {
    id: "verified",
    target: "verified",
    icon: "check",
    title: "A real, verified result",
    body: "This is a live computation from the example project we set up for you. Expand it to see every number cross-checked, line by line.",
  },
  {
    id: "new-analysis",
    target: "new-analysis",
    icon: "plus",
    title: "Run your own analysis",
    body: "Pick a method, enter your data, and get the same cited, cross-checkable output — across all seven civil-engineering departments.",
  },
  {
    id: "projects",
    target: "nav-projects",
    icon: "projects",
    title: "Projects keep it together",
    body: "Each project holds its datasets, analyses and reports. The example project is yours to explore — delete it any time; nothing else is affected.",
  },
  {
    id: "search",
    target: "search",
    icon: "command",
    title: "Jump anywhere instantly",
    body: "Press ⌘K (Ctrl-K on Windows) to search projects, methods, materials and standards without hunting through menus.",
  },
  {
    id: "finish",
    icon: "target",
    title: "You're all set",
    body: "Replay this tour any time from the account menu, top-right. Happy engineering!",
  },
];

type Box = { top: number; left: number; width: number; height: number };

function isVisible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return false;
  const s = window.getComputedStyle(el);
  if (s.visibility === "hidden" || s.display === "none" || s.opacity === "0") return false;
  return true;
}

/** first VISIBLE element matching the anchor (handles desktop/mobile twins) */
function resolveTarget(target?: string): HTMLElement | null {
  if (!target) return null;
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`),
  );
  return nodes.find(isVisible) ?? null;
}

export function GuidedTour({ steps = DEFAULT_STEPS }: { steps?: TourStep[] }) {
  const pathname = usePathname() ?? "";
  const runId = useTour((s) => s.runId);

  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [order, setOrder] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [rect, setRect] = useState<Box | null>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const [cardPos, setCardPos] = useState<{ top: number; left: number } | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);

  const step = active && order.length ? steps[order[pos]] : null;

  useEffect(() => setMounted(true), []);

  // Track viewport class for popover vs. bottom-sheet.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const on = () => setIsNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const finish = useCallback(() => {
    setActive(false);
    setRect(null);
    setCardPos(null);
    // The single exit path: every way out of the tour (Done, Skip, the X,
    // Esc, tapping outside) records that it was seen, so it can never
    // auto-start again on a later dashboard visit.
    seenThisSession = true;
    try {
      window.localStorage.setItem(DONE_KEY, "1");
    } catch {
      /* private mode / disabled storage — the in-session flag above still
         stops the tour re-offering on this tab's later dashboard visits */
    }
  }, []);

  const begin = useCallback(() => {
    const ord: number[] = [];
    steps.forEach((s, i) => {
      if (!s.target || resolveTarget(s.target)) ord.push(i);
    });
    if (!ord.length) return;
    setOrder(ord);
    setPos(0);
    setCardPos(null);
    setActive(true);
  }, [steps]);

  // The last step finishes through finish() directly. The previous shape
  // called finish() inside the setPos updater — a side effect inside a
  // state updater, which React may invoke more than once or discard, so
  // completing the tour did not reliably record that it was seen.
  const next = useCallback(() => {
    if (pos + 1 >= order.length) {
      finish();
      return;
    }
    setPos(pos + 1);
  }, [pos, order.length, finish]);

  const back = useCallback(() => setPos((p) => Math.max(0, p - 1)), []);

  // Auto-start: once per device, only on the dashboard (richest anchor set),
  // and only if the tour has never been seen or skipped. The flag is
  // re-checked when the timer fires, not just when it is scheduled.
  useEffect(() => {
    if (!mounted) return;
    if (pathname !== "/dashboard") return;
    if (hasSeenTour()) return;
    const t = window.setTimeout(() => {
      if (!hasSeenTour()) begin();
    }, 700);
    return () => window.clearTimeout(t);
  }, [mounted, pathname, begin]);

  // Replay: store's start() bumps runId. Only a real bump re-launches —
  // a (re)mount, a StrictMode double-effect, or a re-render with the same
  // runId must never start the tour unprompted.
  const lastRunIdRef = useRef(runId);
  useEffect(() => {
    if (runId === lastRunIdRef.current) return;
    lastRunIdRef.current = runId;
    begin();
  }, [runId, begin]);

  // Measure the current target; keep the spotlight glued through scroll/resize.
  useLayoutEffect(() => {
    if (!step) return;
    const el = step.target ? resolveTarget(step.target) : null;
    if (step.target && !el) {
      // anchor vanished since begin() — skip forward
      next();
      return;
    }
    if (el) el.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
    const measure = () => {
      if (el) {
        const r = el.getBoundingClientRect();
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      } else {
        setRect(null);
      }
    };
    const raf = requestAnimationFrame(() => requestAnimationFrame(measure));
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, pos]);

  // Position the card relative to the highlighted box (desktop only).
  useLayoutEffect(() => {
    if (!active || isNarrow) {
      setCardPos(null);
      return;
    }
    const card = cardRef.current;
    if (!card) return;
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 14;
    if (!rect) {
      setCardPos({ top: Math.max(16, (vh - ch) / 2), left: Math.max(16, (vw - cw) / 2) });
      return;
    }
    let top = rect.top + rect.height + gap;
    if (top + ch > vh - 16) {
      const above = rect.top - gap - ch;
      top = above >= 16 ? above : Math.max(16, vh - ch - 16);
    }
    const left = Math.min(Math.max(16, rect.left), vw - cw - 16);
    setCardPos({ top, left });
  }, [active, pos, rect, isNarrow]);

  // Keyboard controls + focus management.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        finish();
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        back();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, next, back, finish]);

  useEffect(() => {
    if (active) primaryRef.current?.focus();
  }, [active, pos]);

  const spotlightStyle = useMemo<CSSProperties | null>(() => {
    if (!rect) return null;
    return {
      top: rect.top - PAD,
      left: rect.left - PAD,
      width: rect.width + PAD * 2,
      height: rect.height + PAD * 2,
    };
  }, [rect]);

  if (!mounted || !active || !step) return null;

  const total = order.length;
  const isLast = pos + 1 >= total;
  const isFirst = pos === 0;

  const cardClass = isNarrow
    ? "fixed inset-x-3 bottom-4 z-[100] rounded-xl border border-border bg-surface p-4 shadow-2xl pop-in"
    : "fixed z-[100] w-[min(360px,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-4 shadow-2xl pop-in";

  const cardStyle: CSSProperties = isNarrow
    ? { paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }
    : cardPos
      ? { top: cardPos.top, left: cardPos.left }
      : { top: -9999, left: -9999, opacity: 0 };

  return createPortal(
    <div aria-live="polite">
      {/* Click-catcher — blocks the page beneath while the tour is up. */}
      <div className="fixed inset-0 z-[90]" onClick={finish} aria-hidden />

      {/* Spotlight (anchored) or full dim (centered). Visual only. */}
      {spotlightStyle ? (
        <div
          className="pointer-events-none fixed z-[95] rounded-lg ring-2 ring-white/85 transition-all duration-200"
          style={{ ...spotlightStyle, boxShadow: "0 0 0 9999px rgba(2,6,23,0.62)" }}
          aria-hidden
        />
      ) : (
        <div className="pointer-events-none fixed inset-0 z-[95] bg-[rgba(2,6,23,0.62)]" aria-hidden />
      )}

      {/* Coach-mark card */}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className={cardClass}
        style={cardStyle}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
            <Icon name={step.icon ?? "sparkle"} size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="tour-title" className="text-sm font-semibold">
              {step.title}
            </h2>
            <p id="tour-body" className="mt-1 text-sm text-muted">
              {step.body}
            </p>
          </div>
          <button
            type="button"
            onClick={finish}
            aria-label="Skip tour"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-text"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          {/* Progress dots */}
          <div className="flex items-center gap-1.5" aria-hidden>
            {order.map((_, i) => (
              <span
                key={i}
                className={[
                  "h-1.5 rounded-full transition-all",
                  i === pos ? "w-4 bg-primary" : "w-1.5 bg-border-strong",
                ].join(" ")}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {isFirst ? (
              <button type="button" onClick={finish} className="btn btn-ghost h-9 px-3 text-sm">
                Skip
              </button>
            ) : (
              <button type="button" onClick={back} className="btn btn-ghost h-9 px-3 text-sm">
                <Icon name="arrow-left" size={15} /> Back
              </button>
            )}
            <button ref={primaryRef} type="button" onClick={next} className="btn btn-primary h-9 px-3.5 text-sm">
              {isLast ? (
                <>
                  Done <Icon name="check" size={15} />
                </>
              ) : (
                <>
                  Next <Icon name="arrow-right" size={15} />
                </>
              )}
            </button>
          </div>
        </div>

        <p className="mt-2 text-center text-[0.68rem] text-faint">
          Step {pos + 1} of {total}
        </p>
      </div>
    </div>,
    document.body,
  );
}
