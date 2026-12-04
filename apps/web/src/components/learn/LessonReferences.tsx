"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import type { LessonReference } from "@/lib/db/knowledge";

/**
 * "From the knowledge base" — the textbook link at the foot of a lesson.
 *
 * The knowledge base is the textbook behind Learn: when a student opens a
 * lesson (from Learn, or from a class assignment) this section names the
 * reference entries that cover the same topic, so they can read deeper.
 * It follows the compact-card language used across the app: collapsed by
 * default behind a chevron, one slim card, no nested scroll box, no layout
 * shift (the card is always mounted; only the list expands), 44px targets.
 * An unmapped lesson renders nothing — the page simply has no section.
 */
export function LessonReferences({ references }: { references: LessonReference[] }) {
  const [open, setOpen] = useState(false);
  if (references.length === 0) return null;

  const count = references.length;
  return (
    <section
      aria-label="From the knowledge base"
      className="mt-8 rounded-lg border border-border bg-surface-2/40"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="lesson-references-list"
        className="flex min-h-11 w-full items-center gap-2 px-4 py-2.5 text-left"
      >
        <Icon name="book" size={16} className="shrink-0 text-primary" />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
          From the knowledge base
        </span>
        <span className="shrink-0 text-xs text-faint">
          {count} {count === 1 ? "reference" : "references"}
        </span>
        <Icon
          name="chevron-down"
          size={18}
          className={open ? "shrink-0 rotate-180 text-muted transition-transform" : "shrink-0 text-muted transition-transform"}
        />
      </button>

      {open ? (
        <ul id="lesson-references-list" className="divide-y divide-border border-t border-border">
          {references.map((ref) => (
            <li key={ref.code}>
              <Link
                href={`/knowledge/${ref.slug}` as Route}
                className="flex min-h-11 items-center gap-2.5 px-4 py-2.5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{ref.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-faint">
                    {ref.code} · {ref.kindLabel}
                    {ref.family ? ` · ${ref.family}` : ""}
                  </span>
                </span>
                <Icon name="chevron-right" size={16} className="shrink-0 text-faint" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
