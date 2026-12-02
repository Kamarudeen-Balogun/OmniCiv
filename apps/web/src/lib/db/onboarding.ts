import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import { runCompute, type ComputeBody } from "@/lib/compute/run";
import { persistAnalysis } from "@/lib/db/analyses";
import type { TablesInsert } from "@/lib/db/database.types";

/**
 * New-user onboarding seed: give a brand-new workspace one ready-made "example
 * project" with real, cross-checkable analyses, so the very first dashboard the
 * user sees has a worked result to explore instead of an empty shell.
 *
 * This runs from the signup server action, BEFORE any session cookie exists, so
 * it writes with the service-role admin client scoped explicitly to the new
 * user's ids (the same shape `runSeed` uses for the demo workspace) and injects
 * that context into `persistAnalysis`.
 *
 * The analyses are seeded through the exact wizard write-path — `runCompute`
 * (engine, or the bundled hand-verified golden example when no engine is
 * configured, e.g. on the hosted app) → `persistAnalysis` with full provenance —
 * using golden inputs, so every value is genuine and cross-checkable step by
 * step. When no engine is configured, `runCompute` returns instantly (no network
 * wait), keeping signup fast.
 *
 * The example project is a normal project: the user can open it, run their own
 * analyses under it, or delete it outright. Deleting it cascades away its
 * analyses, at which point the dashboard's "Latest verified result" honestly
 * falls back to the generic sample — exactly the behaviour of any workspace with
 * no analyses yet.
 *
 * Idempotent: keyed on the example project's slug within the workspace, so a
 * retry never creates a second copy.
 */

import { EXAMPLE_PROJECT_NAME, EXAMPLE_PROJECT_SLUG } from "@/lib/data/projects";

// The slug is re-exported so existing importers keep working; the constant
// itself lives in lib/data/projects.ts next to isSeededProject.
export { EXAMPLE_PROJECT_SLUG } from "@/lib/data/projects";

const EXAMPLE_PROJECT: Omit<TablesInsert<"projects">, "workspace_id" | "created_by"> = {
  slug: EXAMPLE_PROJECT_SLUG,
  name: EXAMPLE_PROJECT_NAME,
  client: "OmniCiv (example)",
  location: "Demonstration",
  domain_tags: ["Geotechnical"],
  status: "active",
  standards: ["BS 1377-8", "Eurocode 2"],
  description:
    "A ready-made example so you can see how OmniCiv fits together: a project holds datasets, analyses and reports. Open an analysis to see every number worked out step-by-step and cited to a standard — cross-check the math yourself. Delete this project any time; nothing else is affected.",
  sort_order: 1,
};

/**
 * Golden inputs → bundled, hand-verified examples. Persisted in order, so the
 * LAST one is the most recent and becomes the dashboard's "Example verified
 * result" (labelled as the example's, not the user's own — audit #10).
 * Triaxial is last on purpose — its Mohr-circle plot is the richest
 * first impression.
 */
const EXAMPLE_ANALYSES: ComputeBody[] = [
  // Structural — simply-supported beam: R_A = R_B = 60 kN, M_max = 160 kN·m.
  { module: "beam", span: 8, udl: 10, pointLoads: [{ magnitude: 40, position: 4 }] },
  // Geotechnical — CU triaxial: effective φ′ = 24.27°, c′ = 25.26 kPa (+ total
  // envelope), with the Mohr circles drawn to scale.
  {
    module: "triaxial",
    initialDiameter: 50,
    initialLength: 100,
    provingRing: 2.5,
    specimens: [
      { cellPressure: 160, ringReading: 180, axialDeformation: 5, porePressure: 60 },
      { cellPressure: 300, ringReading: 305, axialDeformation: 8, porePressure: 100 },
    ],
  },
];

export type SeedExampleResult = { ok: true; created: boolean } | { ok: false; error: string };

export async function seedExampleWorkspace(params: {
  userId: string;
  workspaceId: string;
}): Promise<SeedExampleResult> {
  const db = getAdminClient();
  const { userId, workspaceId } = params;

  // Idempotent: if this workspace already has the example project, do nothing.
  const { data: existing, error: exErr } = await db
    .from("projects")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("slug", EXAMPLE_PROJECT_SLUG)
    .maybeSingle();
  if (exErr) return { ok: false, error: `check example project: ${exErr.message}` };
  if (existing) return { ok: true, created: false };

  const projectRow: TablesInsert<"projects"> = {
    ...EXAMPLE_PROJECT,
    workspace_id: workspaceId,
    created_by: userId,
  };
  const { error: pErr } = await db.from("projects").insert(projectRow);
  if (pErr) return { ok: false, error: `insert example project: ${pErr.message}` };

  const ctx = { db, workspaceId, userId };
  for (const body of EXAMPLE_ANALYSES) {
    const outcome = await runCompute(body);
    // Never plant an unverifiable row: a result with no engine version to
    // stamp lands as engine_version NULL and trips the Needs-attention
    // silent-fallback flag — exactly what happened to the Oct 2026
    // example-project beam + triaxial rows (seeded while the fallback
    // carried no version). A fallback WITH a verified golden still persists:
    // its numbers are engine-0.1.0 goldens from
    // verified-testing-examples.json, stamped 0.1.0, so no flag and signup
    // still works with no engine configured. (The wizard save path already
    // refuses every fallback; the seed is the only write path that may
    // persist one — and only with golden provenance.)
    if (outcome.engineVersion == null) {
      return {
        ok: false,
        error: `seed example analysis: refusing to persist ${body.module} with no engine version — ${outcome.source === "engine" ? "the live engine returned no version" : "the engine is unavailable and no verified golden exists for this module"}`,
      };
    }
    const res = await persistAnalysis({ projectSlug: EXAMPLE_PROJECT_SLUG, outcome, ctx });
    if (!res.ok) return { ok: false, error: `seed example analysis: ${res.error}` };
  }

  return { ok: true, created: true };
}
