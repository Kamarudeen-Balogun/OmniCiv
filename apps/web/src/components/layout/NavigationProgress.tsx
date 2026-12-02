"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * NavigationProgress — immediate busy feedback for in-app navigation.
 *
 * Slow first loads (10–20 s on the free tier) made a tapped link look dead:
 * the page sat unchanged with no spinner anywhere. This component fixes
 * that from the root layout, so it covers both the app pages and the public
 * pages (/terms, /privacy, landing) without touching any shell file:
 *
 *   • A thin top progress bar appears the moment a navigation starts and
 *     inches forward while it is in flight, completing when the new page
 *     lands (pathname or search params change) or after a 30 s safety
 *     timeout, so it can never stick forever on a failed navigation.
 *   • The clicked in-app link is marked pressed at once (class
 *     `is-nav-pending`, styled below) and cleared when the navigation
 *     completes or times out.
 *
 * What is deliberately left alone:
 *   • External links, mailto/tel, downloads, `target="_blank"`, modifier-key
 *     clicks (open in a new tab) and same-page anchor jumps — none of those
 *     starts an in-app navigation, so none gets a busy state.
 *   • Links whose click is cancelled (`defaultPrevented`, e.g. a link that
 *     opens a dialog or a menu instead of navigating). The listener runs in
 *     the bubble phase on `document`, after React's own handlers, so a
 *     preventDefault from a dialog/menu handler is already visible here.
 *   • Programmatic navigations (router.push from a form submit, …) have no
 *     tap to mark; only the bar could apply, and the App Router exposes no
 *     navigation event to hook, so those are out of scope here.
 *   • Normal navigation is never prevented or delayed — this only observes.
 */

const PRESSED_CLASS = "is-nav-pending";
/** Slow loads run 10–20 s; 30 s bounds a bar whose completion we never see. */
const SAFETY_TIMEOUT_MS = 30_000;
/** Back/forward with no URL change (e.g. a hash step) settles quickly. */
const POPSTATE_SETTLE_MS = 2_500;
/** Pause at 100% so the arrival reads as a finish, not a cut. */
const COMPLETE_PAUSE_MS = 300;

const PRESSED_STYLE = `a.${PRESSED_CLASS}{opacity:.55;transition:opacity 150ms ease}`;

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);
  const [width, setWidth] = useState(0);

  const pressedRef = useRef<HTMLElement | null>(null);
  const pendingRef = useRef(false);
  const intervalRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const firstKeyRef = useRef<string | null>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const clearPressed = useCallback(() => {
    if (pressedRef.current) {
      pressedRef.current.classList.remove(PRESSED_CLASS);
      pressedRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    if (!pendingRef.current) return;
    pendingRef.current = false;
    clearTimers();
    setWidth(100);
    const t1 = window.setTimeout(() => {
      setFading(true);
      const t2 = window.setTimeout(() => {
        setVisible(false);
        setFading(false);
        setWidth(0);
        clearPressed();
      }, 250);
      timersRef.current.push(t2);
    }, COMPLETE_PAUSE_MS);
    timersRef.current.push(t1);
  }, [clearPressed, clearTimers]);

  const start = useCallback(
    (anchor: HTMLElement | null, maxWaitMs: number = SAFETY_TIMEOUT_MS) => {
      clearTimers();
      clearPressed();
      if (anchor) {
        anchor.classList.add(PRESSED_CLASS);
        pressedRef.current = anchor;
      }
      pendingRef.current = true;
      setFading(false);
      setVisible(true);
      setWidth(12);
      // Inch toward 88% while the navigation is in flight; the jump to
      // 100% happens in finish(), so the bar never claims to be done early.
      intervalRef.current = window.setInterval(() => {
        setWidth((w) => (w >= 88 ? 88 : Math.min(88, w + 7)));
      }, 400);
      timersRef.current.push(window.setTimeout(() => finish(), maxWaitMs));
    },
    [clearPressed, clearTimers, finish],
  );

  // Navigation landed: pathname or query changed. Skip the very first
  // render — mounting is not a navigation.
  const navKey = `${pathname ?? ""}?${searchParams?.toString() ?? ""}`;
  useEffect(() => {
    if (firstKeyRef.current === null) {
      firstKeyRef.current = navKey;
      return;
    }
    if (firstKeyRef.current === navKey) return;
    firstKeyRef.current = navKey;
    finish();
  }, [navKey, finish]);

  // Delegated tap handling for in-app links. Bubble phase, so a
  // preventDefault from a dialog/menu handler has already happened.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;
      let url: URL;
      try {
        url = new URL(anchor.getAttribute("href") ?? "", window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // Same page (or a same-page anchor jump): no navigation is coming.
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      start(anchor);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [start]);

  // Back/forward has no tap to mark, but the bar still says something is
  // happening; it settles quickly when the URL did not really change.
  useEffect(() => {
    const onPopState = () => start(null, POPSTATE_SETTLE_MS);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [start]);

  useEffect(
    () => () => {
      clearTimers();
      clearPressed();
    },
    [clearPressed, clearTimers],
  );

  return (
    <>
      {/* The pressed-link look lives with the component that adds the class,
          so no shared stylesheet needs to know about it. */}
      <style>{PRESSED_STYLE}</style>
      {visible ? (
        <div
          role="progressbar"
          aria-label="Loading page"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(width)}
          className="pointer-events-none fixed left-0 top-0 z-[200] h-[3px] bg-primary"
          style={{
            width: `${width}%`,
            opacity: fading ? 0 : 1,
            transition: "width 300ms ease, opacity 200ms ease",
          }}
        />
      ) : null}
    </>
  );
}

export function NavigationProgress() {
  // useSearchParams needs a Suspense boundary, otherwise the whole root
  // layout (and every static public page under it) would de-opt to
  // client-side rendering at build time.
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}
