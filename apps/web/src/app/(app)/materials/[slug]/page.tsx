import { notFound } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { fetchMaterialDetail } from "@/lib/db/materials";
import { MATERIAL_CATEGORY_ICON, MATERIAL_SOURCE_VARIANT } from "@/lib/data/materials";
import {
  methodsForMaterial,
  MATERIAL_METHOD_NAMES,
} from "@/lib/compute/material-prefill";
import { DeleteMaterialButton } from "@/components/materials/DeleteMaterialButton";

// Live read of one material, assembled from a real row.
export const dynamic = "force-dynamic";

export default async function MaterialDetailPage({ params }: { params: { slug: string } }) {
  const detail = await fetchMaterialDetail(params.slug);
  if (!detail) notFound();

  const { material: m, owned, standardSlug } = detail;

  return (
    <>
      <Link
        href="/materials"
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
       prefetch={false}>
        <Icon name="arrow-left" size={14} /> All materials
      </Link>

      <PageHeader
        eyebrow={`${m.category} · ${m.source}`}
        title={m.name}
        subtitle={m.summary || undefined}
        actions={
          owned ? (
            <Link href={`/materials/${m.id}/edit` as Route} className="btn btn-primary h-10" prefetch={false}>
              <Icon name="pencil" size={16} /> Edit
            </Link>
          ) : (
            <Link href={`/materials/new?from=${m.id}` as Route} className="btn btn-soft h-10" prefetch={false}>
              <Icon name="copy" size={16} /> Duplicate to customise
            </Link>
          )
        }
      />

      <section className="card fade-in p-5">
        {/* Identity */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-primary-soft text-primary">
              <Icon name={MATERIAL_CATEGORY_ICON[m.category]} size={22} />
            </span>
            <div>
              <p className="mono text-sm text-faint">{m.key}</p>
              <p className="text-xs text-muted">Updated {m.updated}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Chip variant="neutral">{m.category}</Chip>
            <Chip variant={MATERIAL_SOURCE_VARIANT[m.source]}>{m.source}</Chip>
            {/* Same "Seeded example" chip as the materials list (A14 detail
                header, 2026-12-02): the list showed it, the detail header
                showed only "Soil / Library". Same `seeded` derivation —
                `fetchMaterialDetail` runs the same `toMaterial` as the list,
                so no new derivation and no drift between the two. */}
            {m.seeded ? <Chip variant="info">Seeded example</Chip> : null}
          </div>
        </div>

        {/* Parameters */}
        <div className="mt-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">Characteristic parameters</h2>
          {m.params.length > 0 ? (
            <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {m.params.map((p) => (
                <div key={p.label} className="rounded-lg border border-border bg-surface-2/40 px-3 py-2.5">
                  <dt className="mono text-xs text-muted">{p.label}</dt>
                  <dd className="mono text-lg font-semibold leading-tight">
                    {p.value}
                    {p.unit ? <span className="ml-1 text-xs font-normal text-faint">{p.unit}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-sm text-muted">No parameters recorded yet.</p>
          )}
        </div>

        {/* Source standard — cross-linked to Knowledge when it resolves */}
        <div className="mt-5 border-t border-border pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">Source standard</h2>
          {m.standard ? (
            standardSlug ? (
              <Link
                href={`/knowledge/${standardSlug}` as Route}
                className="mt-2 inline-flex items-center gap-2 rounded-lg border border-border bg-surface-2/40 px-3 py-2 text-sm hover:border-primary"
               prefetch={false}>
                <Icon name="book" size={16} className="text-primary" />
                <span className="font-medium">{m.standard}</span>
                <span className="text-xs text-muted">View in Knowledge</span>
                <Icon name="chevron-right" size={15} className="text-faint" />
              </Link>
            ) : (
              <div className="mt-2">
                <Chip variant="citation" icon="book">
                  {m.standard}
                </Chip>
              </div>
            )
          ) : (
            <p className="mt-2 text-sm text-muted">No source standard recorded.</p>
          )}
        </div>

        {/* Use in analysis — the methods this material's parameters feed. The
            wizard prefills the matching inputs from this material; every value
            stays editable before the engine runs. */}
        <div className="mt-5 border-t border-border pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">
            Use in analysis
          </h2>
          {methodsForMaterial(m).length > 0 ? (
            <ul className="mt-2 space-y-2">
              {methodsForMaterial(m).map((methodKey) => (
                <li key={methodKey}>
                  <Link
                    href={`/analyses/new?method=${methodKey}&material=${m.id}` as Route}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface-2/40 px-3 py-2 text-sm transition-colors hover:border-primary"
                   prefetch={false}>
                    <Icon name="beaker" size={16} className="shrink-0 text-primary" />
                    <span className="font-medium">{MATERIAL_METHOD_NAMES[methodKey]}</span>
                    <Icon name="chevron-right" size={15} className="ml-auto shrink-0 text-faint" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">
              No analysis method uses this material&apos;s parameters yet — the wizard takes
              material values for soil, concrete and steel strength and stiffness.
            </p>
          )}
        </div>
      </section>

      <p className="mt-3 flex items-center gap-2 px-1 text-xs text-muted">
        <Icon name={owned ? "shield" : "lock"} size={13} className="shrink-0 text-accent" />
        {owned
          ? "This material lives in your workspace library — edit or update it any time."
          : "This is a shared library reference. Duplicate it to make an editable copy in your workspace."}
      </p>

      {owned ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger/[0.04] px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium">Delete this material</p>
            <p className="text-xs text-muted">
              Removes it from your workspace library. Analyses that already used it keep their saved
              inputs — a report never recomputes.
            </p>
          </div>
          <DeleteMaterialButton slug={m.id} />
        </div>
      ) : null}
    </>
  );
}
