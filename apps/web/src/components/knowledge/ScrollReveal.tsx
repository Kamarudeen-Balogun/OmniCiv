"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * ScrollReveal — tasteful, progressive-enhancement scroll animation for the
 * long-form guides. The trick: the "hidden" state only applies once this
 * component mounts and arms it (adds `.reveal-on` to the wrapper). So the
 * server-rendered article — and any no-JS reader — sees fully visible content;
 * JS is what *hides* elements before floating them in. Anything already in (or
 * above) the viewport on mount is revealed immediately so nothing above the
 * fold flashes, and reduced-motion users (or browsers without
 * IntersectionObserver) get everything shown at once.
 */
export function ScrollReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!els.length) return;

    // Arm the hidden state now that JS is present.
    root.classList.add("reveal-on");

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const io = new IntersectionObserver(
      (entries, obs) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            obs.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.04 },
    );

    // Reveal what's already on screen immediately (no flash); observe the rest.
    const fold = window.innerHeight * 0.92;
    els.forEach((el) => {
      if (el.getBoundingClientRect().top < fold) el.classList.add("is-visible");
      else io.observe(el);
    });

    return () => io.disconnect();
  }, []);

  return <div ref={ref}>{children}</div>;
}
