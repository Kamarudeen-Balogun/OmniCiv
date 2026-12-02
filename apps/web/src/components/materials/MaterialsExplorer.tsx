"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { Explorer, type FilterSpec, type SortSpec } from "@/components/ui/Explorer";
import {
  MATERIAL_CATEGORY_ICON,
  MATERIAL_SOURCE_VARIANT,
  type Material,
} from "@/lib/data/materials";

const FILTERS: FilterSpec<Material>[] = [
  { value: "all", label: "All", predicate: () => true },
  { value: "soil", label: "Soil", predicate: (m) => m.category === "Soil" },
  { value: "rock", label: "Rock", predicate: (m) => m.category === "Rock" },
  { value: "concrete", label: "Concrete", predicate: (m) => m.category === "Concrete" },
  { value: "steel", label: "Steel", predicate: (m) => m.category === "Steel" },
  { value: "aggregate", label: "Aggregate", predicate: (m) => m.category === "Aggregate" },
];

const SORTS: SortSpec<Material>[] = [
  { value: "recent", label: "Most recent", compare: (a, b) => b.order - a.order },
  { value: "name", label: "Name (A–Z)", compare: (a, b) => a.name.localeCompare(b.name) },
  { value: "category", label: "Category", compare: (a, b) => a.category.localeCompare(b.category) },
];

export function MaterialsExplorer({ materials }: { materials: Material[] }) {
  // Side-by-side compare (shutdown re-run improvement, David): pick two
  // materials and read their parameters in one table, differing rows
  // highlighted. Defaults to the first two concretes when the library has
  // them (C32/40 vs C25/30 is the comparison that prompted it), else the
  // first two materials in the list.
  const defaultPair = useMemo(() => {
    const concretes = materials.filter((m) => m.category === "Concrete");
    const pair = concretes.length >= 2 ? concretes.slice(0, 2) : materials.slice(0, 2);
    return { a: pair[0]?.id ?? "", b: pair[1]?.id ?? "" };
  }, [materials]);
  const [compareA, setCompareA] = useState(defaultPair.a);
  const [compareB, setCompareB] = useState(defaultPair.b);
  const matA = materials.find((m) => m.id === compareA) ?? null;
  const matB = materials.find((m) => m.id === compareB) ?? null;
  const compareRows = useMemo(() => {
    if (!matA || !matB) return [];
    const labels = [...matA.params.map((p) => p.label)];
    for (const p of matB.params) if (!labels.includes(p.label)) labels.push(p.label);
    const fmt = (m: Material, label: string) => {
      const p = m.params.find((x) => x.label === label);
      return p ? `${p.value}${p.unit ? ` ${p.unit}` : ""}` : null;
    };
    return labels.map((label) => {
      const a = fmt(matA, label);
      const b = fmt(matB, label);
      return { label, a, b, differs: a !== null && b !== null && a !== b };
    });
  }, [matA, matB]);

  return (
    <div className="space-y-4">
      {materials.length >= 2 ? (
        <div className="card p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="table" size={16} className="text-primary" /> Compare two materials
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-faint">First material</span>
              <select
                value={compareA}
                onChange={(e) => setCompareA(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
              >
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.category}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-faint">Second material</span>
              <select
                value={compareB}
                onChange={(e) => setCompareB(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
              >
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.category}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {matA && matB && matA.id !== matB.id ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[28rem] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-faint">
                    <th scope="col" className="py-1.5 pr-2 font-medium">
                      Parameter
                    </th>
                    <th scope="col" className="py-1.5 pr-2 font-medium">
                      {matA.name}
                    </th>
                    <th scope="col" className="py-1.5 font-medium">
                      {matB.name}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {compareRows.map((r) => (
                    <tr
                      key={r.label}
                      className={`border-b border-border/60 ${r.differs ? "bg-warning-soft/50 font-medium" : ""}`}
                    >
                      <th scope="row" className="py-1.5 pr-2 text-left font-normal text-muted">
                        {r.label}
                      </th>
                      <td className="mono py-1.5 pr-2 tabular-nums">{r.a ?? "—"}</td>
                      <td className="mono py-1.5 tabular-nums">{r.b ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-muted">
                Highlighted rows are where the two materials differ; "—" means that material does
                not carry the parameter.
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">Pick two different materials to compare them.</p>
          )}
        </div>
      ) : null}
    <Explorer<Material>
      items={materials}
      getKey={(m) => m.id}
      getSearchText={(m) => `${m.name} ${m.key} ${m.category} ${m.standard} ${m.summary}`}
      filters={FILTERS}
      sorts={SORTS}
      defaultSort="recent"
      pageSize={9}
      searchPlaceholder="Search materials, keys, standards…"
      emptyLabel="No materials match your search."
      renderItem={(m) => (
        <Link
          href={`/materials/${m.id}` as Route}
          className="card card-hover flex h-full flex-col p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary-soft text-primary">
                <Icon name={MATERIAL_CATEGORY_ICON[m.category]} size={19} />
              </span>
              <div>
                <h2 className="font-semibold leading-tight">{m.name}</h2>
                <p className="mono text-xs text-faint">{m.key}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <Chip variant={MATERIAL_SOURCE_VARIANT[m.source]}>{m.source}</Chip>
              {m.seeded ? <Chip variant="info">Seeded example</Chip> : null}
            </div>
          </div>

          {/* Parameter grid */}
          <dl className="mt-3 grid grid-cols-2 gap-1.5">
            {m.params.map((p) => (
              <div
                key={p.label}
                className="flex items-baseline justify-between rounded-md bg-surface-2 px-2.5 py-1.5"
              >
                <dt className="mono text-xs text-muted">{p.label}</dt>
                <dd className="mono text-sm font-semibold">
                  {p.value}
                  {p.unit ? <span className="ml-0.5 text-xs font-normal text-faint">{p.unit}</span> : null}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
            <Chip variant="citation">{m.standard}</Chip>
            <span className="inline-flex items-center gap-1 font-medium text-primary">
              Open <Icon name="chevron-right" size={14} />
            </span>
          </div>
        </Link>
      )}
    />
    </div>
  );
}
