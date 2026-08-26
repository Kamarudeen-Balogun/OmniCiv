"use client";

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
  return (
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
            <Chip variant={MATERIAL_SOURCE_VARIANT[m.source]}>{m.source}</Chip>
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
  );
}
