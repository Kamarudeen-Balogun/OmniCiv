"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { varyAndRerunAction } from "@/app/(app)/projects/[id]/analyses/[analysisId]/actions";
import type { VaryableInput } from "@/lib/compute/what-if";

/**
 * Vary & re-run (what-if) — change ONE input of this saved analysis and run
 * it again. The original stays pinned as the baseline; the re-run saves as a
 * new analysis linked to it, and the new page shows the two side by side.
 * Only top-level numeric inputs are offered — specimen rows and load lists
 * need the wizard's full input UI, not a single-value edit.
 */
export function WhatIfPanel({
  projectSlug,
  analysisSlug,
  inputs,
}: {
  projectSlug: string;
  analysisSlug: string;
  inputs: VaryableInput[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [key, setKey] = useState(inputs[0]?.key ?? "");
  const [value, setValue] = useState("");
  const [running, setRunning] = useState(false);

  const current = inputs.find((i) => i.key === key);

  const run = async () => {
    if (!current || running) return;
    const n = Number(value.trim().replace(",", "."));
    if (value.trim() === "" || !Number.isFinite(n)) {
      toast.error("Enter a new value first.");
      return;
    }
    setRunning(true);
    try {
      const res = await varyAndRerunAction({ projectSlug, analysisSlug, inputKey: key, newValue: n });
      if (!res.ok) {
        toast.error("Variation didn't run", res.error);
        return;
      }
      if (!res.baselineLinked) {
        toast.success(
          "Variation saved",
          "Saved as a new analysis, but the baseline link needs the pending database update — apply the migration to link it.",
        );
      } else {
        // The toast carries the way out: the push below is a cold
        // navigation on the free tier and can sit on the baseline page
        // for seconds with no feedback (shutdown test D2, 2026-12-02 —
        // the toast claimed success while the page still showed the
        // baseline with no link to the variation), so the toast itself
        // links to the new analysis and stays up longer.
        toast({
          title: "Variation saved",
          description: "Re-run complete — comparing against the baseline.",
          tone: "success",
          action: {
            label: "Open the variation",
            href: `/projects/${res.projectSlug}/analyses/${res.slug}`,
          },
        });
      }
      router.push(`/projects/${res.projectSlug}/analyses/${res.slug}` as Route);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-lg border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="refresh" size={16} className="text-primary" /> Vary &amp; re-run
      </p>
      <p className="mt-1 text-xs text-muted">
        Change one input and run it again. The original stays pinned as the baseline — the
        re-run saves as a new analysis, and its page shows the two side by side.
      </p>

      {inputs.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          No single numeric input can be varied for this analysis — its inputs are rows and
          lists, which need the wizard&apos;s full input form.
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="mb-1 block text-xs font-medium text-muted">Input to vary</span>
            <select
              value={key}
              onChange={(e) => {
                setKey(e.target.value);
                setValue("");
              }}
              className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
              aria-label="Input to vary"
            >
              {inputs.map((i) => (
                <option key={i.key} value={i.key}>
                  {i.label} — now {i.value}
                </option>
              ))}
            </select>
          </label>
          <label className="sm:w-36">
            <span className="mb-1 block text-xs font-medium text-muted">New value</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void run();
                }
              }}
              placeholder={current ? String(current.value) : "?"}
              aria-label="New value"
              className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            />
          </label>
          <button
            type="button"
            onClick={() => void run()}
            disabled={running || !current}
            className="btn btn-primary h-10 px-5 disabled:opacity-60"
          >
            <Icon name={running ? "activity" : "refresh"} size={16} className={running ? "animate-spin" : ""} />
            {running ? "Running…" : "Re-run"}
          </button>
        </div>
      )}
    </div>
  );
}
