import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import {
  fetchProjects,
  fetchWorkspaceAnalyses,
  fetchWorkspaceDatasets,
  fetchWorkspaceReports,
} from "@/lib/db/projects";
import { fetchMaterials } from "@/lib/db/materials";
import { fetchCourseMetas } from "@/lib/db/courses";
import { fetchCatalog } from "@/lib/db/methods";
import { fetchReferenceLibrary } from "@/lib/db/knowledge";

/**
 * Live search index for the ⌘K command palette. The palette is a global client
 * component and cannot call the server DB modules directly, so it fetches this
 * once (on first open) to make every project, material, course, method,
 * analysis, report, dataset and standard one keystroke away — all sourced from
 * Postgres, nothing hardcoded.
 *
 * Runs in the current request context (demo workspace while auth is off, or the
 * signed-in user's workspace once it's back on), so results are correctly
 * scoped without any extra wiring.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = rateLimitGuard(req, "search", 60, 60_000);
  if (limited) return limited;
  try {
    const [projects, materials, courses, catalog, analyses, reports, datasets, library] =
      await Promise.all([
        fetchProjects(),
        fetchMaterials(),
        fetchCourseMetas(),
        fetchCatalog(),
        fetchWorkspaceAnalyses(),
        fetchWorkspaceReports(),
        fetchWorkspaceDatasets(),
        fetchReferenceLibrary(),
      ]);

    return NextResponse.json({
      projects: projects.map((p) => ({
        id: p.id,
        name: p.name,
        client: p.client,
        analyses: p.analyses,
        domain: p.domain,
        standards: p.standards,
      })),
      materials: materials.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        standard: m.standard,
        key: m.key,
        summary: m.summary,
      })),
      // Only available courses jump straight into the course; the palette never
      // links to a "soon" course as if it were ready.
      courses: courses
        .filter((c) => c.status === "available")
        .map((c) => ({ id: c.id, title: c.title, domain: c.domain, level: c.level, summary: c.summary })),
      methods: catalog.methods.map((m) => ({
        id: m.id,
        name: m.name,
        domain: m.domain,
        category: m.category,
        standards: m.standards,
        outputs: m.outputs,
        summary: m.summary,
        status: m.status,
        href: m.href ?? null,
        abbrev: m.abbrev ?? null,
      })),
      // A saved analysis has no free-text title; the palette shows the module
      // name that produced it, with the project and headline result to tell
      // same-method analyses apart.
      analyses: analyses.map((a) => ({
        id: a.id,
        projectId: a.projectSlug,
        projectName: a.projectName,
        name: a.name,
        module: a.module,
        status: a.status,
        summary: a.result,
      })),
      reports: reports.map((r) => ({
        id: r.id,
        projectId: r.projectSlug,
        projectName: r.project,
        title: r.title,
        status: r.status,
        sections: r.sections,
      })),
      // Datasets have no detail page of their own; a hit opens the project's
      // data page, where the dataset lives.
      datasets: datasets.map((d) => ({
        id: d.id,
        projectId: d.projectSlug,
        projectName: d.projectName,
        name: d.name,
        kind: d.kind,
        rows: d.rows,
        status: d.status,
        standard: d.standard,
      })),
      // The reference library — standards, codes, manuals and textbooks,
      // each with a real detail page under /knowledge.
      standards: library.entries.map((e) => ({
        code: e.code,
        slug: e.slug,
        title: e.title,
        family: e.family,
        domain: e.domain,
        domainName: e.domainName,
        kind: e.kind,
        kindLabel: e.kindLabel,
      })),
      domains: catalog.domains.map((d) => ({ key: d.key, name: d.name, icon: d.icon })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
