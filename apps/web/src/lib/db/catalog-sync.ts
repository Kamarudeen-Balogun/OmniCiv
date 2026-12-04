import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import { DOMAINS, METHODS } from "@/lib/data/methods";
import { COURSES, TRACKS } from "@/lib/data/learn";
import { LESSON_REFERENCES, STALE_LESSON_KEYS } from "@/lib/data/lesson-references";
import { EXAM_CALC, EXAM_THEORY } from "@/lib/data/exam-questions";
import { REFERENCES } from "@/lib/data/references";
import { MATERIALS } from "@/lib/data/materials";
import { DEMO_USER_ID } from "@/lib/demo";
import { serializeBlock, type SeedReport } from "@/lib/db/seed";
import type { Json } from "@/lib/db/database.types";

/** Publishes authored reference content without touching workspace projects or results.
 * Optional filters support narrow updates during feature development. */
export async function syncReferenceCatalog(
  options: {
    methodIds?: string[];
    courseIds?: string[];
    trackIds?: string[];
    includeLibrary?: boolean;
  } = {},
): Promise<SeedReport> {
  const db = getAdminClient();
  const report: SeedReport = {};
  const targeted =
    options.methodIds !== undefined ||
    options.courseIds !== undefined ||
    options.trackIds !== undefined;
  if (
    options.methodIds?.some((id) => !METHODS.some((m) => m.id === id)) ||
    options.courseIds?.some((id) => !COURSES.some((c) => c.id === id)) ||
    options.trackIds?.some((id) => !TRACKS.some((t) => t.slug === id))
  ) {
    throw new Error("Unknown method, course or track in the catalog update.");
  }
  const methods = METHODS.map((m, i) => ({
    id: m.id,
    domain: m.domain,
    category: m.category,
    name: m.name,
    abbrev: m.abbrev ?? null,
    standards: m.standards,
    summary: m.summary,
    outputs: m.outputs,
    status: m.status,
    module_key: m.moduleKey ?? null,
    href: m.href ?? null,
    sort_order: i,
  })).filter((m) => !targeted || options.methodIds?.includes(m.id));
  const domains = DOMAINS.map((d, i) => ({ ...d, sort_order: i })).filter(
    (d) => !targeted || methods.some((m) => m.domain === d.key),
  );
  if (domains.length) {
    const { error } = await db
      .from("method_domains")
      .upsert(domains, { onConflict: "key" });
    if (error) throw new Error(error.message);
    report.method_domains = domains.length;
  }
  if (methods.length) {
    const { error } = await db
      .from("method_catalog")
      .upsert(methods, { onConflict: "id" });
    if (error) throw new Error(error.message);
    report.method_catalog = methods.length;
  }

  const levels = {
    Beginner: "intro",
    Intermediate: "core",
    Advanced: "advanced",
  } as const;
  report.learning_paths = 0;
  report.lessons = 0;
  report.lesson_blocks = 0;
  for (const [i, course] of COURSES.entries()) {
    if (targeted && !options.courseIds?.includes(course.id)) continue;
    const { data: prior, error: priorError } = await db
      .from("learning_paths")
      .select("workspace_id")
      .eq("slug", course.id)
      .maybeSingle();
    if (priorError) throw new Error(priorError.message);
    if (prior?.workspace_id)
      throw new Error(`Course slug ${course.id} is owned by a workspace.`);
    const { data: path, error } = await db
      .from("learning_paths")
      .upsert(
        {
          slug: course.id,
          workspace_id: null,
          created_by: DEMO_USER_ID,
          title: course.title,
          level: levels[course.level],
          domain: course.domain,
          icon: course.icon,
          summary: course.summary,
          outcomes: course.outcomes,
          pass_pct: course.passPct,
          quiz: course.quiz as unknown as Json,
          exam_theory: (EXAM_THEORY[course.id] ?? []) as unknown as Json,
          exam_calc: (EXAM_CALC[course.id] ?? []) as unknown as Json,
          status: course.status,
          sort_order: i,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    report.learning_paths++;
    for (const [li, lesson] of course.lessons.entries()) {
      const { data: row, error: lessonError } = await db
        .from("lessons")
        .upsert(
          {
            slug: `${course.id}:${lesson.id}`,
            path_id: path.id,
            title: lesson.title,
            minutes: lesson.minutes,
            summary: lesson.summary,
            objectives: lesson.objectives,
            order: li,
            domain: course.domain,
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single();
      if (lessonError) throw new Error(lessonError.message);
      const blocks = lesson.blocks.map((block, bi) => {
        const serialized = serializeBlock(block);
        return {
          slug: `${course.id}:${lesson.id}:${bi}`,
          lesson_id: row.id,
          order: bi,
          kind: serialized.kind,
          content: serialized.content as Json,
        };
      });
      if (blocks.length) {
        const { error: blockError } = await db
          .from("lesson_blocks")
          .upsert(blocks, { onConflict: "slug" });
        if (blockError) throw new Error(blockError.message);
      }
      // Replace content only after new blocks exist; retain the lesson ID/progress.
      const { data: stored, error: readError } = await db
        .from("lesson_blocks")
        .select("id,slug")
        .eq("lesson_id", row.id);
      if (readError) throw new Error(readError.message);
      const currentSlugs = new Set(blocks.map((block) => block.slug));
      const staleIds = (stored ?? [])
        .filter((block) => !block.slug || !currentSlugs.has(block.slug))
        .map((block) => block.id);
      if (staleIds.length) {
        const { error: staleError } = await db
          .from("lesson_blocks")
          .delete()
          .eq("lesson_id", row.id)
          .in("id", staleIds);
        if (staleError) throw new Error(staleError.message);
      }
      report.lessons++;
      report.lesson_blocks += blocks.length;
    }
  }

  // Discipline tracks: the certificate unit. A track-only publish also
  // carries the exam banks of the track's courses (their learning_paths
  // exam_theory / exam_calc), so a track's exam is complete without a
  // full re-publish.
  const tracks = TRACKS.map((t, i) => ({
    slug: t.slug,
    title: t.title,
    blurb: t.blurb,
    course_slugs: t.courseIds,
    position: i,
  })).filter((t) => !targeted || options.trackIds?.includes(t.slug));
  if (tracks.length) {
    const { error } = await db
      .from("discipline_tracks")
      .upsert(tracks, { onConflict: "slug" });
    if (error) throw new Error(error.message);
    report.discipline_tracks = tracks.length;
    if (targeted && options.trackIds !== undefined) {
      for (const t of tracks) {
        for (const courseId of t.course_slugs) {
          const { error: bankError } = await db
            .from("learning_paths")
            .update({
              exam_theory: (EXAM_THEORY[courseId] ?? []) as unknown as Json,
              exam_calc: (EXAM_CALC[courseId] ?? []) as unknown as Json,
            })
            .eq("slug", courseId);
          if (bankError) throw new Error(bankError.message);
        }
      }
    }
  }

  if (options.includeLibrary ?? !targeted) {
    const standards = REFERENCES.map((r, i) => ({
      code: r.code,
      title: r.title,
      family: r.family,
      domain: r.domain,
      kind: r.kind,
      publisher: r.publisher ?? null,
      edition_year: r.year ?? null,
      region: r.region ?? null,
      sort_order: i,
    }));
    const { error } = await db
      .from("standards")
      .upsert(standards, { onConflict: "code" });
    if (error) throw new Error(error.message);
    report.standards = standards.length;
    const materials = MATERIALS.filter((m) => m.source === "Library").map(
      (m) => ({
        slug: m.id,
        key: m.key,
        name: m.name,
        category: m.category,
        source: m.source,
        standard: m.standard,
        summary: m.summary,
        params: m.params as unknown as Json,
        sort_order: m.order,
        workspace_id: null,
      }),
    );
    if (materials.length) {
      const { data: existingMaterials, error: readError } = await db
        .from("materials")
        .select("slug,workspace_id")
        .in(
          "slug",
          materials.map((m) => m.slug),
        );
      if (readError) throw new Error(readError.message);
      if (existingMaterials?.some((m) => m.workspace_id !== null)) {
        throw new Error("A library material slug is owned by a workspace.");
      }
      const { error: materialError } = await db
        .from("materials")
        .upsert(materials, { onConflict: "slug" });
      if (materialError) throw new Error(materialError.message);
    }
    report.materials = materials.length;
  }

  // Lesson → knowledge-base links (lib/data/lesson-references.ts). Runs
  // AFTER lessons and standards exist in this publish — the standards
  // upsert above runs first on a full publish, so new reference codes have
  // rows by now. A targeted course publish re-seeds only those courses;
  // a methods-only targeted publish skips this entirely. The table is kept
  // exactly in sync with the mapping: each lesson's rows are replaced, so
  // a removed mapping disappears instead of lingering.
  const refCourses =
    targeted && options.courseIds !== undefined
      ? COURSES.filter((c) => options.courseIds?.includes(c.id))
      : targeted
        ? []
        : COURSES;
  // Stale database-only lessons (renamed out of the bundle) are seeded on
  // full publishes only — a targeted course publish never touches them.
  const refKeys = [
    ...refCourses.flatMap((c) => c.lessons.map((l) => `${c.id}:${l.id}`)),
    ...(targeted ? [] : STALE_LESSON_KEYS),
  ];
  if (refKeys.length) {
    const { data: stdRows, error: stdError } = await db.from("standards").select("id,code");
    if (stdError) throw new Error(stdError.message);
    const stdByCode = new Map((stdRows ?? []).map((s) => [s.code, s.id]));
    let refRows = 0;
    for (const key of refKeys) {
      const codes = LESSON_REFERENCES[key] ?? [];
      const { data: lessonRow, error: lessonError } = await db
        .from("lessons")
        .select("id")
        .eq("slug", key)
        .maybeSingle();
      if (lessonError) throw new Error(lessonError.message);
      if (!lessonRow) throw new Error(`Lesson ${key} has no row — publish the course first.`);
      const rows = codes.map((code, i) => {
        const standardId = stdByCode.get(code);
        if (!standardId)
          throw new Error(`Lesson ${key} maps to unknown standard ${code} — publish the library first.`);
        return { lesson_id: lessonRow.id, standard_id: standardId, sort_order: i };
      });
      const { error: delError } = await db
        .from("lesson_references")
        .delete()
        .eq("lesson_id", lessonRow.id);
      if (delError) throw new Error(delError.message);
      if (rows.length) {
        const { error: insError } = await db
          .from("lesson_references")
          .upsert(rows, { onConflict: "lesson_id,standard_id" });
        if (insError) throw new Error(insError.message);
        refRows += rows.length;
      }
    }
    report.lesson_references = refRows;
  }

  return report;
}
