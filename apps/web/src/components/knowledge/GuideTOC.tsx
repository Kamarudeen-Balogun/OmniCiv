"use client";

import { useEffect, useState, type MouseEvent } from "react";

/**
 * GuideTOC — the sticky "on this page" contents for a guide. Highlights the
 * section currently under the top app bar (IntersectionObserver) and
 * smooth-scrolls on click. Progressive enhancement: the anchors are real
 * `#id` links that jump correctly with no JS, because the ids come from the
 * same `guideHeadings` source the article uses for its `<section id>`s.
 */
export function GuideTOC({ items }: { items: { id: string; text: string }[] }) {
  const [active, setActive] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    if (items.length === 0 || typeof IntersectionObserver === "undefined") return;
    const sections = items
      .map((it) => document.getElementById(it.id))
      .filter((el): el is HTMLElement => el != null);
    if (sections.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        // The topmost section intersecting the band just under the header wins.
        const inBand = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (inBand[0]) setActive(inBand[0].target.id);
      },
      { rootMargin: "-96px 0px -60% 0px", threshold: [0, 1] },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  const onClick = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return; // let the browser handle a bare #id if the target is missing
    e.preventDefault();
    setActive(id);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav aria-label="On this page" className="text-sm">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-faint">On this page</p>
      <ul className="space-y-0.5 border-l border-border">
        {items.map((it) => {
          const on = it.id === active;
          return (
            <li key={it.id}>
              <a
                href={`#${it.id}`}
                onClick={(e) => onClick(e, it.id)}
                aria-current={on ? "location" : undefined}
                className={`-ml-px block border-l-2 py-1 pl-3 leading-snug transition-colors ${
                  on
                    ? "border-primary font-medium text-primary"
                    : "border-transparent text-muted hover:border-border-strong hover:text-text"
                }`}
              >
                {it.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
