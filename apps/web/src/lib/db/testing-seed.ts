import "server-only";
import { createHash } from "node:crypto";
import { TESTING_INPUTS } from "@/lib/compute/testing-inputs";
import { LEVELLING_CASES, levellingCaseBody } from "@/lib/compute/levelling-cases";
import { TRAVERSE_CASES, traverseCaseBody } from "@/lib/compute/traverse-cases";
import { GEOTECH_CASES, geotechCaseBody } from "@/lib/compute/geotech-cases";
import { STRUCT_CASES, structCaseBody } from "@/lib/compute/struct-cases";
import {
  getComputeModules,
  resolveModuleKey,
  runCompute,
} from "@/lib/compute/run";
import { analysisSlug, persistAnalysis } from "@/lib/db/analyses";
import type { DbContext } from "@/lib/db/context";

export type TestingExample = { key: string; version: string; title: string; exampleId?: string };
export type TestingSeedResult = TestingExample & {
  projectSlug: string;
  slug: string;
  changed: boolean;
};

/** Coverage follows the actual compute registry, so a missing new example fails visibly. */
export function getTestingExamples(): TestingExample[] {
  const modules = getComputeModules();
  const keys = TESTING_INPUTS.map((body) => resolveModuleKey(body.module));
  if (
    new Set(keys).size !== keys.length ||
    keys.length !== modules.length ||
    modules.some((m) => !keys.includes(m.key))
  ) {
    throw new Error(
      "Testing examples do not cover the compute registry. Update testing-inputs.ts.",
    );
  }
  const levelling = modules.find((m) => m.key === "svy.levelling")!;
  const traverse = modules.find((m) => m.key === "svy.traverse_bowditch")!;
  return [
    ...modules,
    ...LEVELLING_CASES.map((scenario) => ({
      ...levelling, title: scenario.title, exampleId: scenario.id,
    })),
    ...TRAVERSE_CASES.map((scenario) => ({
      ...traverse, title: scenario.title, exampleId: scenario.id,
    })),
    ...GEOTECH_CASES.map((scenario) => {
      const module = modules.find((m) => m.key === resolveModuleKey(scenario.inputs.module))!;
      return { ...module, title: scenario.title, exampleId: scenario.id };
    }),
    ...STRUCT_CASES.map((scenario) => {
      const module = modules.find((m) => m.key === resolveModuleKey(scenario.inputs.module))!;
      return { ...module, title: scenario.title, exampleId: scenario.id };
    }),
  ];
}

export function testingExampleKey(spec: TestingExample): string {
  return spec.exampleId ? `${spec.key}:${spec.exampleId}` : spec.key;
}

/** An intentional failure example must fail exactly the expected check, never arbitrary checks. */
export async function computeTestingExample(spec: TestingExample) {
  const scenario = spec.exampleId
    ? (spec.key === "svy.levelling"
        ? LEVELLING_CASES.find((item) => item.id === spec.exampleId)
        : spec.key === "svy.traverse_bowditch"
          ? TRAVERSE_CASES.find((item) => item.id === spec.exampleId)
          : GEOTECH_CASES.find((item) => item.id === spec.exampleId) ??
            STRUCT_CASES.find((item) => item.id === spec.exampleId))
    : undefined;
  const body = scenario
    ? (spec.key === "svy.levelling"
        ? levellingCaseBody(scenario.id)
        : spec.key === "svy.traverse_bowditch"
          ? traverseCaseBody(scenario.id)
          : GEOTECH_CASES.some((item) => item.id === spec.exampleId)
            ? geotechCaseBody(scenario.id)
            : structCaseBody(scenario.id))
    : TESTING_INPUTS.find(
    (item) => resolveModuleKey(item.module) === spec.key,
  );
  if (!body || (spec.exampleId && !scenario)) throw new Error("Unknown testing example.");
  const outcome = await runCompute(body);
  if (outcome.source !== "engine") throw new Error(outcome.unavailable?.message ?? "The compute engine is unavailable.");
  if (outcome.example.provenance.moduleVersion !== spec.version) {
    throw new Error(`The engine returned ${spec.key} v${outcome.example.provenance.moduleVersion}; this app expects v${spec.version}. Deploy the matching engine and retry.`);
  }
  const expectedFailures = scenario?.expectedFailures ?? body.expectedFailures ?? [];
  // Advisory checks (level "advisory") never drive the status — a slope below
  // its design target but above FS = 1 still stands — so they are not
  // failures of the calculation and never appear in expectedFailures.
  const failures = outcome.example.checks.filter((check) => !check.passed && check.level !== "advisory").map((check) => check.name).sort();
  if (outcome.example.status !== (expectedFailures.length ? "anomaly" : "ok") ||
      JSON.stringify(failures) !== JSON.stringify([...expectedFailures].sort())) {
    throw new Error(`${spec.title}: calculation checks differ from the expected example outcome.`);
  }
  if (scenario) {
    outcome.example.title = scenario.title;
    outcome.example.assumptions = [scenario.context, scenario.toleranceNote, ...outcome.example.assumptions];
  }
  return outcome;
}

/** One request per module keeps hosted requests short and lets the UI show actual progress. */
export async function refreshTestingExample(
  ctx: DbContext,
  moduleKey: string,
  exampleId?: string,
): Promise<TestingSeedResult> {
  const spec = getTestingExamples().find((item) => item.key === moduleKey && item.exampleId === exampleId);
  if (!spec) throw new Error("Unknown testing module or example.");
  const outcome = await computeTestingExample(spec);
  const { db, workspaceId, userId } = ctx;
  const { data: registered, error: moduleError } = await db
    .from("compute_modules")
    .select("version")
    .eq("key", moduleKey)
    .maybeSingle();
  if (moduleError) throw new Error(moduleError.message);
  if (!registered || registered.version !== spec.version) {
    throw new Error(
      `Apply the database registration for ${moduleKey} v${spec.version} before refreshing it.`,
    );
  }

  // Slugs are globally unique in this database; include the workspace identity.
  const projectSlug = `calculation-checks-${workspaceId}`;
  const { data: project, error: projectError } = await db
    .from("projects")
    .select("id,workspace_id")
    .eq("slug", projectSlug)
    .maybeSingle();
  if (projectError) throw new Error(projectError.message);
  if (project && project.workspace_id !== workspaceId)
    throw new Error("Testing project belongs to another workspace.");
  if (!project) {
    const { error } = await db.from("projects").upsert(
      {
        slug: projectSlug,
        workspace_id: workspaceId,
        created_by: userId,
        name: "Calculation checks",
        status: "active",
        client: "OmniCiv examples",
        description:
          "Engine-calculated examples for checking the current app. Earlier result versions remain available for comparison.",
        domain_tags: [
          "Geotechnical",
          "Structural",
          "Hydraulics",
          "Materials",
          "Surveying",
          "Transportation",
          "Environmental",
        ],
      },
      { onConflict: "slug", ignoreDuplicates: true },
    );
    if (error) throw new Error(error.message);
  }

  // Changes to inputs, results or versions create a new snapshot. Identical reruns
  // keep their IDs, links, reports and normalized calculation records intact.
  outcome.slugBasis = createHash("sha256")
    .update(
      JSON.stringify({
        inputs: outcome.inputPayload,
        example: outcome.example,
        engine: outcome.engineVersion,
      }),
    )
    .digest("hex");
  const slug = analysisSlug(projectSlug, outcome);
  const { data: existing, error: existingError } = await db
    .from("analyses")
    .select(
      "id,analysis_results(id,calculation_steps(id)),provenance_records(id),plots(id)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  const complete =
    existing &&
    existing.analysis_results.length === outcome.example.results.length &&
    existing.analysis_results.reduce(
      (n, r) => n + r.calculation_steps.length,
      0,
    ) === outcome.example.steps.length &&
    existing.provenance_records.length === 1 &&
    existing.plots.length === (outcome.example.plot ? 1 : 0);
  if (complete) return { ...spec, projectSlug, slug, changed: false };

  const saved = await persistAnalysis({ projectSlug, outcome, ctx });
  if (!saved.ok) throw new Error(saved.error);
  return { ...spec, projectSlug, slug: saved.slug, changed: true };
}
