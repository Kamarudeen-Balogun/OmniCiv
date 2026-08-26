import { NextResponse } from "next/server";
import { fetchProjects } from "@/lib/db/projects";
import { fetchMaterials } from "@/lib/db/materials";
import { fetchCourseMetas } from "@/lib/db/courses";
import { fetchCatalog } from "@/lib/db/methods";

/**
 * Live search index for the ⌘K command palette. The palette is a global client
 * component and cannot call the server DB modules directly, so it fetches this
 * once (on first open) to make every project, material, course and method
 * one keystroke away — all sourced from Postgres, nothing hardcoded.
 *
 * Runs in the current request context (demo workspace while auth is off, or the
 * signed-in user's workspace once it's back on), so results are correctly
 * scoped without any extra wiring.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [projects, materials, courses, catalog] = await Promise.all([
      fetchProjects(),
      fetchMaterials(),
      fetchCourseMetas(),
      fetchCatalog(),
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
      domains: catalog.domains.map((d) => ({ key: d.key, name: d.name, icon: d.icon })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
