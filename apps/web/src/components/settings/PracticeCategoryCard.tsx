"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { PracticeCategoryPicker } from "@/components/onboarding/PracticeCategoryPicker";
import { practiceCategoryById, type PracticeCategoryId } from "@/lib/data/practice-categories";
import { updatePracticeCategoryAction } from "@/app/(app)/settings/actions";

/**
 * Practice category card in Settings — the switcher. The category a user
 * picks at join lives here afterwards: change it any time, or clear it back
 * to no preference. It only highlights matching methods first in the Methods
 * catalog; nothing is ever hidden, and Learn keeps the NUC BMAS path
 * regardless. When the database column isn't there yet (migration pending)
 * the save fails honestly with the error instead of pretending it stuck.
 */
export function PracticeCategoryCard({ category }: { category: PracticeCategoryId | null }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState<PracticeCategoryId | null>(category);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const saved = practiceCategoryById(category);
  const dirty = value !== category;

  function save() {
    if (!dirty || pending) return;
    setError(null);
    start(async () => {
      const res = await updatePracticeCategoryAction(value);
      if (res.ok) {
        toast.success(
          "Practice category saved",
          value ? (practiceCategoryById(value)?.name ?? "") : "No preference",
        );
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-sm font-semibold">Practice category</h2>
        <span className="flex items-center gap-2">
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
              <Icon name="globe" size={14} />
              {saved.name}
            </span>
          ) : null}
          <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="border-t border-border p-4">
        <p className="text-sm text-muted">
          The region and standards you work with most. The Methods catalog puts your pack first — everything
          else stays reachable, and Learn keeps the NUC BMAS path either way.
        </p>
        <div className="mt-3">
          <PracticeCategoryPicker
            name="settings-category"
            value={value}
            onChange={setValue}
            allowClear
            disabled={pending}
          />
        </div>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={save}
            disabled={!dirty || pending}
            className="btn btn-primary h-9 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save category"}
          </button>
          {!dirty && category ? (
            <span className="text-xs text-faint">Saved — change it any time.</span>
          ) : null}
        </div>
      </div>
    </details>
  );
}
