"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import {
  BOQ_CURRENCIES,
  formatQty,
  type BoqCurrency,
  type BoqLineInput,
  type BoqResolved,
} from "@/lib/compute/boq";
import { updateBoqSectionAction } from "@/app/(app)/reports/actions";
import type { BoqSource } from "@/lib/db/reports";

/**
 * BoqEditor — the bill's editing panel, under the table on the report detail
 * page. Draft-first: every change (add a line, edit a rate or description,
 * remove a line, switch currency) edits local draft state and only reaches
 * the server on Save — so a half-edited bill never lands.
 *
 * The quantity is never editable and never sent: the draft carries only the
 * source analysis + result key + description + rate, and the server snapshots
 * the quantity from the engine result when saving. The table above the editor
 * always shows the server-resolved amounts.
 */
type DraftLine = {
  key: string;
  id?: string;
  analysisId: string;
  analysisSlug: string | null;
  resultKey: string;
  description: string;
  rate: string;
};

function toDraft(boq: BoqResolved): DraftLine[] {
  return boq.lines.map((l) => ({
    key: l.id,
    id: l.id,
    analysisId: l.analysisId,
    analysisSlug: l.analysisSlug,
    resultKey: l.resultKey,
    description: l.description,
    rate: String(l.rate),
  }));
}

export function BoqEditor({
  projectSlug,
  reportSlug,
  sectionId,
  boq,
  sources,
  onSaved,
}: {
  projectSlug: string;
  reportSlug: string;
  sectionId: string;
  boq: BoqResolved;
  sources: BoqSource[];
  /** Called with the saved bill the moment the save lands, so the table
   *  above can paint it at once instead of waiting on the refresh. */
  onSaved?: (bill: BoqResolved) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [currency, setCurrency] = useState<BoqCurrency>(boq.currency);
  const [lines, setLines] = useState<DraftLine[]>(() => toDraft(boq));
  const [dirty, setDirty] = useState(false);

  // Add-line form state.
  const [sourceSlug, setSourceSlug] = useState("");
  const [resultKey, setResultKey] = useState("");
  const [description, setDescription] = useState("");
  const [rate, setRate] = useState("");
  // The quantity picker is a button + listbox, not a native <select>:
  // the native popup is rendered by the OS, so a mouse click on an
  // option never reaches the page in some environments (the 2026-12-01
  // live check saw the options greyed and unclickable, while keyboard
  // selection worked). Real buttons are clickable everywhere — mouse,
  // touch, keyboard — with 44px tap targets.
  const [qtyOpen, setQtyOpen] = useState(false);
  const qtyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!qtyOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQtyOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (qtyRef.current && !qtyRef.current.contains(e.target as Node)) setQtyOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [qtyOpen]);

  const source = useMemo(
    () => sources.find((s) => s.analysisSlug === sourceSlug) ?? null,
    [sources, sourceSlug],
  );
  const result = useMemo(
    () => source?.results.find((r) => r.key === resultKey) ?? null,
    [source, resultKey],
  );
  const resolvedById = useMemo(
    () => new Map(boq.lines.map((l) => [l.id, l])),
    [boq],
  );

  // Re-sync the draft when the server bill changes (e.g. after a save +
  // refresh) — but never while the member is mid-edit. Without this the
  // draft keeps a saved line under its `new-…` key with no server id and no
  // resolved quantity, so the new line looks missing until a full reload —
  // and a second save would mint it a second id and duplicate the line.
  const boqSignature = boq.lines.map((l) => `${l.id}:${l.rate}:${l.description}`).join("|");
  const lastSignature = useRef(boqSignature);
  useEffect(() => {
    if (lastSignature.current === boqSignature) return;
    lastSignature.current = boqSignature;
    if (!dirty) {
      setLines(toDraft(boq));
      setCurrency(boq.currency);
    }
  }, [boqSignature, boq, dirty]);

  function pickSource(slug: string) {
    setSourceSlug(slug);
    setResultKey("");
    setDescription("");
    setQtyOpen(false);
  }

  function pickResult(key: string) {
    setResultKey(key);
    const r = source?.results.find((x) => x.key === key) ?? null;
    setDescription(r?.label ?? "");
  }

  function addLine() {
    if (!source || !result) return;
    const parsed = Number(rate);
    if (!description.trim()) {
      toast.error("Add a description", "Each line needs a short description.");
      return;
    }
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast.error("Add a rate", "The rate is a number, zero or more, per unit.");
      return;
    }
    setLines((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${prev.length}`,
        analysisId: source.analysisId,
        analysisSlug: source.analysisSlug,
        resultKey: result.key,
        description: description.trim(),
        rate: String(parsed),
      },
    ]);
    setDirty(true);
    setSourceSlug("");
    setResultKey("");
    setDescription("");
    setRate("");
  }

  function save() {
    const payload: BoqLineInput[] = [];
    for (const [i, line] of lines.entries()) {
      const parsed = Number(line.rate);
      if (!line.description.trim()) {
        toast.error("Check line " + (i + 1), "Each line needs a description.");
        return;
      }
      if (!Number.isFinite(parsed) || parsed < 0) {
        toast.error("Check line " + (i + 1), "Each rate is a number, zero or more.");
        return;
      }
      payload.push({
        id: line.id,
        analysisId: line.analysisId,
        analysisSlug: line.analysisSlug,
        resultKey: line.resultKey,
        description: line.description.trim(),
        rate: parsed,
      });
    }
    start(async () => {
      try {
        const res = await updateBoqSectionAction({
          projectSlug,
          reportSlug,
          sectionId,
          currency,
          lines: payload,
        });
        if (res.ok) {
          setDirty(false);
          // Paint the saved bill at once (the table lifts from this
          // answer); the refresh below is only the backup.
          onSaved?.(res.bill);
          toast.success("Bill saved", `${payload.length} ${payload.length === 1 ? "line" : "lines"} · ${currency}`);
          router.refresh();
        } else {
          toast.error("Couldn’t save bill", res.error);
        }
      } catch {
        toast.error("Couldn’t save bill", "Could not reach the server — check your connection and try again.");
      }
    });
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-surface-2/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Edit bill</h3>
        <label className="flex items-center gap-2 text-xs text-muted">
          Currency
          <select
            value={currency}
            onChange={(e) => {
              setCurrency(e.target.value as BoqCurrency);
              setDirty(true);
            }}
            className="h-8 rounded-md border border-border bg-surface px-2 text-sm"
            aria-label="Bill currency"
          >
            {BOQ_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Existing draft lines: description + rate editable, quantity fixed. */}
      {lines.length > 0 ? (
        <ul className="space-y-2">
          {lines.map((line, i) => {
            const resolved = line.id ? resolvedById.get(line.id) : undefined;
            // A line added but not yet saved has no server-resolved
            // quantity — but its quantity is already known: the draft
            // carries the source analysis + result key, and the sources
            // list carries the engine result it was picked from. Show it
            // at once instead of a "qty —" placeholder that reads as a
            // missing value (polish P6). The server still re-snapshots
            // the quantity on save; the re-sync below replaces this with
            // the saved value once it lands.
            const localResult =
              resolved === undefined
                ? sources
                    .find((s) => s.analysisSlug === line.analysisSlug)
                    ?.results.find((r) => r.key === line.resultKey) ?? null
                : null;
            const qty =
              resolved && resolved.currentValue !== null
                ? formatQty(resolved.currentValue, resolved.currentUnit ?? resolved.quantityUnit)
                : resolved
                  ? formatQty(resolved.quantityValue, resolved.quantityUnit)
                  : localResult
                    ? formatQty(localResult.value, localResult.unit)
                    : "";
            return (
              <li
                key={line.key}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2"
              >
                <span className="mono text-xs text-faint">{i + 1}.</span>
                <input
                  value={line.description}
                  onChange={(e) => {
                    const v = e.target.value;
                    setLines((prev) => prev.map((l) => (l.key === line.key ? { ...l, description: v } : l)));
                    setDirty(true);
                  }}
                  className="h-8 min-w-0 flex-1 rounded-md border border-border bg-surface px-2 text-sm"
                  aria-label={`Line ${i + 1} description`}
                  maxLength={200}
                />
                <span className="mono whitespace-nowrap text-xs text-muted">
                  {qty ? `qty ${qty}` : "qty —"}
                </span>
                <label className="flex items-center gap-1 text-xs text-muted">
                  Rate
                  <input
                    value={line.rate}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLines((prev) => prev.map((l) => (l.key === line.key ? { ...l, rate: v } : l)));
                      setDirty(true);
                    }}
                    inputMode="decimal"
                    className="h-8 w-24 rounded-md border border-border bg-surface px-2 text-sm"
                    aria-label={`Line ${i + 1} rate`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setLines((prev) => prev.filter((l) => l.key !== line.key));
                    setDirty(true);
                  }}
                  className="btn btn-ghost h-8 px-2 text-xs text-danger"
                  aria-label={`Remove line ${i + 1}`}
                >
                  <Icon name="x" size={14} /> Remove
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">No lines yet — add one below.</p>
      )}

      {/* Add a line: pick a saved analysis, then one of its engine results. */}
      <div className="space-y-2 rounded-lg border border-border bg-surface p-3">
        <p className="text-xs font-medium text-muted">Add a line from a saved analysis</p>
        {sources.length === 0 ? (
          <p className="text-sm text-muted">
            This project has no saved analysis with numeric results yet — run and save one first.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block text-xs text-muted">
              Analysis
              <select
                value={sourceSlug}
                onChange={(e) => pickSource(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2 text-sm text-text"
              >
                <option value="">Choose an analysis…</option>
                {sources.map((s) => (
                  <option key={s.analysisSlug} value={s.analysisSlug}>
                    {s.label} — {s.result}
                  </option>
                ))}
              </select>
            </label>
            <div className="relative" ref={qtyRef}>
              <span className="block text-xs text-muted">Quantity (engine result)</span>
              <button
                type="button"
                onClick={() => {
                  if (source) setQtyOpen((o) => !o);
                }}
                disabled={!source}
                aria-expanded={qtyOpen}
                aria-haspopup="listbox"
                title={source ? "Choose an engine result" : "Choose an analysis first"}
                className="mt-1 flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-2 text-sm text-text disabled:opacity-50"
              >
                <span className="min-w-0 truncate text-left">
                  {result
                    ? `${result.symbol} — ${result.label} (${formatQty(result.value, result.unit)})`
                    : "Choose a result…"}
                </span>
                <Icon name="chevron-down" size={14} className="shrink-0 text-faint" />
              </button>
              {qtyOpen && source ? (
                <div
                  role="listbox"
                  aria-label="Engine result"
                  className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-auto rounded-md border border-border bg-surface shadow-lg"
                >
                  {source.results.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      role="option"
                      aria-selected={r.key === resultKey}
                      onClick={() => {
                        pickResult(r.key);
                        setQtyOpen(false);
                      }}
                      className="flex min-h-11 w-full items-center px-3 py-2 text-left text-sm hover:bg-surface-muted"
                    >
                      {r.symbol} — {r.label} ({formatQty(r.value, r.unit)})
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <label className="block text-xs text-muted">
              Description
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Concrete in beam"
                maxLength={200}
                className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2 text-sm text-text"
              />
            </label>
            <label className="block text-xs text-muted">
              Rate per unit ({currency})
              <input
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 85000"
                className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2 text-sm text-text"
              />
            </label>
          </div>
        )}
        <div>
          <button
            type="button"
            onClick={addLine}
            disabled={!source || !result || pending}
            className="btn btn-soft h-9 px-3 text-xs disabled:opacity-50"
          >
            <Icon name="plus" size={14} /> Add line
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || pending}
          className="btn btn-primary h-9 px-4 text-sm disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save bill"}
        </button>
        {/* The status never contradicts the button: while the save is in
            flight the button reads "Saving…" and this line reads "Saving…"
            too — the transition's pending flag outlives setDirty(false)
            (the refresh after it keeps pending true), so the old
            `!dirty` branch briefly showed "All changes saved." next to
            "Saving…" (polish P6). */}
        {pending ? (
          <span className="text-xs text-muted">Saving…</span>
        ) : !dirty ? (
          <span className="text-xs text-muted">All changes saved.</span>
        ) : (
          <span className="text-xs text-muted">Unsaved changes.</span>
        )}
      </div>
    </div>
  );
}
