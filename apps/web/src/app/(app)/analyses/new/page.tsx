import { Suspense } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { fetchProjects, fetchDatasetGrid } from "@/lib/db/projects";
import { fetchMaterials, fetchMaterial } from "@/lib/db/materials";
import { prefillForMethod, type MaterialFill } from "@/lib/compute/material-prefill";
import { resolveDatasetMethod, resolveDatasetGrid } from "@/lib/compute/dataset-prefill";
import {
  NewAnalysisWizard,
  type WizardProject,
  type WizardPrefill,
} from "@/components/analyses/NewAnalysisWizard";

// The wizard saves into a real project, so we read the live project list here
// (server-side) and pass it down. force-dynamic: demo mode reads via the admin
// client, which can't run during static prerender.
export const dynamic = "force-dynamic";

/**
 * Prefill resolution for `?material=` and `?dataset=` links.
 *
 * - Material: the material detail page links here with ?method=<one the
 *   material feeds>&material=<slug>. The fill is computed from the live
 *   material row (never from a URL value), and only when the method is one
 *   the material actually feeds — anything else loads the wizard normally.
 * - Dataset: the Data tab links here with ?method=<resolved>&dataset=<slug>
 *   &project=<slug>. The stored grid is resolved through the same column
 *   resolver the spreadsheet importer uses; a grid whose columns don't fit
 *   the method arrives as an honest error the wizard shows, not as garbage
 *   in the form. A method mismatch (edited URL) is reported the same way.
 */
async function resolvePrefill(searchParams?: {
  method?: string;
  material?: string;
  dataset?: string;
  project?: string;
}): Promise<WizardPrefill | null> {
  const method = typeof searchParams?.method === "string" ? searchParams.method : "";
  const prefill: WizardPrefill = {};
  if (!method) return null;

  if (typeof searchParams?.material === "string" && searchParams.material) {
    const material = await fetchMaterial(searchParams.material);
    if (material) {
      const fill: MaterialFill = prefillForMethod(material, method);
      if (fill.filled.length > 0) {
        prefill.material = { slug: material.id, name: material.name, fill };
      }
    }
  }

  if (
    typeof searchParams?.dataset === "string" &&
    searchParams.dataset &&
    typeof searchParams?.project === "string" &&
    searchParams.project
  ) {
    const loaded = await fetchDatasetGrid(searchParams.project, searchParams.dataset);
    if (loaded) {
      const resolvedMethod = resolveDatasetMethod(loaded.schemaKey);
      if (!resolvedMethod) {
        prefill.dataset = {
          id: loaded.id,
          name: loaded.name,
          error: `“${loaded.name}” has no method to load into — its kind is “${loaded.schemaKey ?? "—"}”, which doesn't match any analysis method.`,
        };
      } else if (resolvedMethod !== method) {
        prefill.dataset = {
          id: loaded.id,
          name: loaded.name,
          error: `“${loaded.name}” loads into ${resolvedMethod}, not ${method} — open it from the dataset's own “Load into wizard” button.`,
        };
      } else {
        const result = resolveDatasetGrid(loaded.grid, method);
        if (result.ok) {
          prefill.dataset = {
            id: loaded.id,
            name: loaded.name,
            rows: result.rows,
            warnings: result.warnings,
          };
        } else {
          prefill.dataset = {
            id: loaded.id,
            name: loaded.name,
            error: result.error ?? "This dataset couldn't be loaded into this method.",
          };
        }
      }
    }
  }

  return prefill.material || prefill.dataset ? prefill : null;
}

export default async function NewAnalysisPage({
  searchParams,
}: {
  searchParams?: { method?: string; material?: string; dataset?: string; project?: string };
}) {
  const projects = await fetchProjects();
  const options: WizardProject[] = projects.map((p) => ({ id: p.id, name: p.name }));
  const materials = await fetchMaterials();
  const prefill = await resolvePrefill(searchParams);

  return (
    <Suspense
      fallback={<div className="mx-auto max-w-3xl py-16 text-center text-sm text-muted">Loading…</div>}
    >
      <div className="mx-auto w-full max-w-3xl space-y-3 px-4 pt-6 sm:px-6">
        <Link
          href={"/chat" as Route}
          className="card card-hover flex items-center gap-3 p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Icon name="chat" size={20} />
          </span>
          <span className="min-w-0">
            <span className="block font-medium">Chat with OmniCiv</span>
            <span className="block truncate text-sm text-muted">
              Describe it, snap it, ask about it — one conversation, engine-verified answers.
            </span>
          </span>
          <Icon name="arrow-right" size={16} className="ml-auto shrink-0 text-faint" />
        </Link>
        <Link
          href={"/analyses/solve-from-photo" as Route}
          className="card card-hover flex items-center gap-3 p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Icon name="upload" size={20} />
          </span>
          <span className="min-w-0">
            <span className="block font-medium">Solve from a photo</span>
            <span className="block truncate text-sm text-muted">
              Snap the question on your phone — check what was read, then solve it with the engine.
            </span>
          </span>
          <Icon name="arrow-right" size={16} className="ml-auto shrink-0 text-faint" />
        </Link>
        <Link
          href={"/analyses/method-picker" as Route}
          className="card card-hover flex items-center gap-3 p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Icon name="sparkle" size={20} />
          </span>
          <span className="min-w-0">
            <span className="block font-medium">Describe a problem</span>
            <span className="block truncate text-sm text-muted">
              Plain words in — the right calculation, a few questions, then the real answer.
            </span>
          </span>
          <Icon name="arrow-right" size={16} className="ml-auto shrink-0 text-faint" />
        </Link>
      </div>
      <NewAnalysisWizard projects={options} materials={materials} prefill={prefill} />
    </Suspense>
  );
}
