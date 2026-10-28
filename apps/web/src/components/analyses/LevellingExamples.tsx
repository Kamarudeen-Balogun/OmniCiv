"use client";

import { useState } from "react";
import { LEVELLING_CASES } from "@/lib/compute/levelling-cases";

export function LevellingExamples({ onLoad }: { onLoad: (id: string) => void }) {
  const [selected, setSelected] = useState(LEVELLING_CASES[0].id);
  const [loaded, setLoaded] = useState("");
  const scenario = LEVELLING_CASES.find((item) => item.id === selected)!;
  return (
    <details className="rounded-lg border border-border bg-surface-2/40">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Load a field example</summary>
      <div className="space-y-3 border-t border-border p-3">
        <label className="block text-xs font-medium">
          Survey scenario
          <select value={selected} onChange={(event) => setSelected(event.target.value)} className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-2 text-sm">
            {LEVELLING_CASES.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
        <p className="text-xs leading-relaxed text-muted">{scenario.context}</p>
        <p className="text-xs leading-relaxed text-muted">{scenario.toleranceNote}</p>
        <button type="button" className="btn btn-ghost min-h-10" onClick={() => { onLoad(selected); setLoaded(scenario.title); }}>Load example inputs</button>
        <p className="text-xs text-muted">Replaces the current level book and closure settings. You can edit every observation before running it.</p>
        <p role="status" className="text-xs text-accent">{loaded ? `Loaded: ${loaded}` : ""}</p>
      </div>
    </details>
  );
}
