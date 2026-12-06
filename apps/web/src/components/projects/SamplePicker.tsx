"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { loadSampleDatasetsAction } from "@/app/(app)/projects/[id]/data/actions";

/**
 * "Choose samples" — the Data tab's sample picker (fix-list follow-up to
 * item 6). The one-tap "Load sample datasets" button only loads the
 * project's matched samples (or two random ones); this dialog lists the
 * whole bank grouped by department so a user can load any single sample
 * or all of them, whatever the project's template is. It lives both in
 * the empty state (beside the one-tap button) and in the page header
 * (beside Upload), because once one sample is loaded the empty state is
 * gone and the user still needs a way back in to pick another.
 *
 * A sample already in the project shows a green check ("Loaded") instead
 * of a Load button — the action is idempotent by name, so loading it
 * again would only skip it. Loading never closes the dialog, so several
 * samples can be picked one after another.
 */
export type PickerSample = {
  id: string;
  name: string;
  kind: string;
  standard: string;
  domain: string;
  label: string;
  rows: number;
};

export function SamplePicker({
  projectSlug,
  samples,
  loadedNames,
  highlightDomain,
  buttonClassName = "btn btn-soft h-10 px-4",
}: {
  projectSlug: string;
  samples: PickerSample[];
  loadedNames: string[];
  highlightDomain: string | null;
  buttonClassName?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<Set<string>>(new Set(loadedNames));
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [loadingAll, setLoadingAll] = useState(false);
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  // Escape closes; lock background scroll while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = setTimeout(() => closeRef.current?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      clearTimeout(focusTimer);
    };
  }, [open]);

  // The project's own department first, the rest alphabetical — the
  // samples that match the project are the ones a user usually wants.
  const groups = useMemo(() => {
    const byDomain = new Map<string, PickerSample[]>();
    for (const s of samples) {
      const list = byDomain.get(s.domain) ?? [];
      list.push(s);
      byDomain.set(s.domain, list);
    }
    const domains = [...byDomain.keys()].sort((a, b) => {
      if (a === highlightDomain) return -1;
      if (b === highlightDomain) return 1;
      return a.localeCompare(b);
    });
    return domains.map((domain) => ({ domain, samples: byDomain.get(domain) ?? [] }));
  }, [samples, highlightDomain]);

  const allLoaded = samples.every((s) => loaded.has(s.name));

  async function loadIds(ids: string[]) {
    const res = await loadSampleDatasetsAction({ projectSlug, sampleIds: ids });
    if (!res.ok) {
      toast.error("Could not load the samples", res.error ?? "Try again.");
      return false;
    }
    if (res.loaded.length > 0) {
      toast.success(
        "Sample datasets loaded",
        `${res.loaded.length} sample${res.loaded.length === 1 ? "" : "s"} — run Validate on one to see the validated state. They delete like any dataset.`,
      );
      setLoaded((prev) => new Set([...prev, ...res.loaded]));
    } else {
      toast.success("Samples already loaded", "The sample datasets are already in this project.");
    }
    router.refresh();
    return true;
  }

  async function loadOne(sample: PickerSample) {
    if (busyIds.has(sample.id) || loadingAll) return;
    setBusyIds((prev) => new Set(prev).add(sample.id));
    try {
      await loadIds([sample.id]);
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(sample.id);
        return next;
      });
    }
  }

  async function loadAll() {
    if (loadingAll) return;
    setLoadingAll(true);
    try {
      const pending = samples.filter((s) => !loaded.has(s.name)).map((s) => s.id);
      if (pending.length > 0) await loadIds(pending);
    } finally {
      setLoadingAll(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClassName}>
        <Icon name="list" size={16} /> Choose samples
      </button>
      {mounted && open
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm fade-in sm:items-center"
              role="dialog"
              aria-modal="true"
              aria-labelledby="sample-picker-title"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setOpen(false);
              }}
            >
              <div className="card flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden">
                <div className="flex items-start gap-3 p-5 pb-3">
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                    <Icon name="table" size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 id="sample-picker-title" className="text-base font-semibold">
                      Choose samples
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Pick any sample, or load them all. Samples are labelled and delete like
                      any dataset.
                    </p>
                  </div>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2"
                  >
                    <Icon name="x" size={18} />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3">
                  {groups.map((group) => (
                    <div key={group.domain} className="mt-2">
                      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
                        {group.domain}
                        {group.domain === highlightDomain ? (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium normal-case tracking-normal text-accent">
                            For this project
                          </span>
                        ) : null}
                      </h3>
                      <ul className="mt-1.5 divide-y divide-border">
                        {group.samples.map((sample) => {
                          const isLoaded = loaded.has(sample.name);
                          const busy = busyIds.has(sample.id);
                          return (
                            <li key={sample.id} className="flex items-center gap-3 py-2.5">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{sample.label}</p>
                                <p className="truncate text-xs text-muted">
                                  {sample.kind} · {sample.rows} row{sample.rows === 1 ? "" : "s"} ·{" "}
                                  {sample.standard}
                                </p>
                              </div>
                              {isLoaded ? (
                                <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-success">
                                  <Icon name="check" size={16} /> Loaded
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void loadOne(sample)}
                                  disabled={busy || loadingAll}
                                  className="btn btn-soft h-9 shrink-0 px-3.5 text-sm disabled:opacity-60"
                                >
                                  <Icon
                                    name="upload"
                                    size={15}
                                    className={busy ? "animate-spin" : ""}
                                  />
                                  {busy ? "Loading…" : "Load"}
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-2/40 px-5 py-3">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="btn btn-ghost h-9 px-3.5 text-sm"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadAll()}
                    disabled={loadingAll || allLoaded}
                    className="btn btn-primary h-9 px-4 text-sm disabled:opacity-60"
                  >
                    <Icon name="table" size={15} className={loadingAll ? "animate-spin" : ""} />
                    {loadingAll ? "Loading…" : allLoaded ? "All loaded" : "Load all"}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
