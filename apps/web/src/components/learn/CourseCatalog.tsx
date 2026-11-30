import Link from "next/link";
import type { Route } from "next";
import type { CourseMeta, CourseProgress, CurriculumGap, CurriculumLevel } from "@/lib/data/learn";
import {
  CURRICULUM_GAPS,
  CURRICULUM_LEVELS,
  CURRICULUM_PATH,
  LEVEL_VARIANT,
  curriculumIndex,
  curriculumTitle,
} from "@/lib/data/learn";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { ProgressRing } from "./ProgressRing";

/**
 * CourseCatalog — the Learn hub, presented as the curriculum path.
 *
 * Learn follows the NUC BMAS B.Eng Civil Engineering progression: 100 level
 * foundations → 200 level basics → 300 level core analysis → 400 level
 * design & application → 500 level capstone design & practice. Courses are
 * grouped by year and ordered along the path (dependencies first); each card
 * shows its prerequisites and its step on the path. Nothing is hard-locked
 * behind a prerequisite — the path is the recommended order, not a gate.
 *
 * Availability stays honest (fix #5): the summary line and every level
 * header name the available / coming / planned split, and the counts always
 * reconcile to the totals. "Soon" courses are authored but not yet published;
 * "Planned" entries are BMAS topics with no course written yet — they are
 * not courses, never link anywhere, and exist so the next course builds know
 * what to write.
 */
export function CourseCatalog({
  courses,
  progressMap,
}: {
  courses: CourseMeta[];
  progressMap: Record<string, CourseProgress>;
}) {
  const byCourse = progressMap;

  const available = courses.filter((c) => c.status === "available");
  const soon = courses.filter((c) => c.status === "soon");

  // Pick a course to feature in the "continue" banner: the first started but
  // not-yet-passed available course, else the first available course.
  const featured =
    available.find((c) => {
      const p = byCourse[c.id];
      return p && p.completedLessons.length > 0 && !p.passed;
    }) ?? available[0];

  const fp = featured ? byCourse[featured.id] : undefined;
  const featPct =
    featured && fp ? Math.round((fp.completedLessons.length / featured.lessonCount) * 100) : 0;

  // "Step N of 30 on the path" — N counts courses + planned topics together.
  const stepLabel = (id: string): string =>
    `Step ${curriculumIndex(id) + 1} of ${CURRICULUM_PATH.length} on the path`;

  const requiresLabel = (ids: string[]): string => {
    if (ids.length === 0) return "No prerequisites";
    const titles = ids.map((id) => curriculumTitle(id) ?? id);
    return `Requires: ${titles.join(", ")}`;
  };

  const buildsOnLabel = (ids: string[]): string => {
    if (ids.length === 0) return "Start of a thread — no prerequisites";
    const titles = ids.map((id) => curriculumTitle(id) ?? id);
    return `Builds on: ${titles.join(", ")}`;
  };

  type PathEntry = { kind: "course"; course: CourseMeta } | { kind: "gap"; gap: CurriculumGap };

  // The featured course already has its own banner above — showing it again
  // in the grid below put it on the page twice. Level headers still count it
  // (banner + grid together list every course).
  const gridCourses = available.filter((c) => c.id !== featured?.id);

  const levelEntries = (level: CurriculumLevel): PathEntry[] => {
    const entries: PathEntry[] = [
      ...gridCourses.filter((c) => c.curriculumLevel === level).map((course) => ({ kind: "course" as const, course })),
      ...soon.filter((c) => c.curriculumLevel === level).map((course) => ({ kind: "course" as const, course })),
      ...CURRICULUM_GAPS.filter((g) => g.level === level).map((gap) => ({ kind: "gap" as const, gap })),
    ];
    entries.sort((a, b) => curriculumIndex(a.kind === "course" ? a.course.id : a.gap.id) - curriculumIndex(b.kind === "course" ? b.course.id : b.gap.id));
    return entries;
  };

  const levelCounts = (level: CurriculumLevel): string => {
    const a = available.filter((c) => c.curriculumLevel === level).length;
    const s = soon.filter((c) => c.curriculumLevel === level).length;
    const g = CURRICULUM_GAPS.filter((g) => g.level === level).length;
    const parts: string[] = [];
    if (a > 0) parts.push(`${a} available`);
    if (s > 0) parts.push(`${s} coming`);
    if (g > 0) parts.push(`${g} planned`);
    return parts.join(" · ");
  };

  return (
    <div className="space-y-6">
      {/* Continue / start banner */}
      {featured ? (
        <div className="blueprint card overflow-hidden fade-in">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <Chip variant={fp?.passed ? "verified" : featPct > 0 ? "info" : "neutral"}>
                {fp?.passed ? "Passed" : featPct > 0 ? "Continue" : "Start here"}
              </Chip>
              <h2 className="mt-2 text-lg font-semibold">{featured.title}</h2>
              <p className="mt-1 max-w-md text-sm text-muted">{featured.summary}</p>
              <p className="mt-2 text-xs text-muted">
                {featured.curriculumLevel} level · {stepLabel(featured.id)}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <div className="h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={`h-full rounded-full ${fp?.passed ? "bg-accent" : "bg-primary"}`}
                    style={{ width: `${featPct}%` }}
                  />
                </div>
                <span className="mono text-xs text-muted">
                  {`${fp?.completedLessons.length ?? 0}/${featured.lessonCount} lessons`}
                </span>
              </div>
            </div>
            <Link href={`/learn/${featured.id}` as Route} className="btn btn-primary h-11 shrink-0 px-5">
              {fp?.passed ? "Review" : featPct > 0 ? "Resume" : "Begin"}
              <Icon name="arrow-right" size={17} />
            </Link>
          </div>
        </div>
      ) : null}

      {/* The path, in one line — the available / coming / planned split is
          explicit here and reconciles to the totals below. */}
      <p className="text-sm text-muted">
        Follow the NUC BMAS B.Eng path — 100 level foundations to 500 level design.{" "}
        {courses.length} {courses.length === 1 ? "course" : "courses"} in total: {available.length}{" "}
        available now · {soon.length} coming · {CURRICULUM_GAPS.length} more topics planned.
      </p>

      {/* One section per year, 100 → 500, entries in path order. */}
      {CURRICULUM_LEVELS.map(({ level, title, blurb }) => {
        const entries = levelEntries(level);
        if (entries.length === 0) return null;
        return (
          <section key={level} aria-label={`${level} level — ${title}`}>
            <h2 className="text-base font-semibold">
              {level} level — {title}
            </h2>
            <p className="mt-0.5 text-sm text-muted">{blurb}</p>
            <p className="mb-3 mt-1 text-xs font-semibold uppercase tracking-wider text-faint">
              {levelCounts(level)}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {entries.map((entry, i) => {
                if (entry.kind === "gap") {
                  const g = entry.gap;
                  return (
                    <div key={g.id} className="card flex items-start gap-3 p-4 opacity-80">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-faint">
                        <Icon name={g.icon} size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-medium">{g.title}</h3>
                          <Chip variant="neutral">Planned</Chip>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted">{g.summary}</p>
                        <p className="mt-1.5 text-[0.7rem] text-faint">
                          {stepLabel(g.id)} · {buildsOnLabel(g.dependsOn)}
                        </p>
                        <span className="mt-1.5 inline-block text-[0.7rem] font-medium text-faint">
                          {g.domain} · {g.level} level · Not yet written
                        </span>
                      </div>
                    </div>
                  );
                }
                const c = entry.course;
                const p = byCourse[c.id];
                if (c.status === "soon") {
                  return (
                    <div key={c.id} className="card flex items-start gap-3 p-4 opacity-80">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-faint">
                        <Icon name={c.icon} size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-medium">{c.title}</h3>
                          <Icon name="lock" size={14} className="shrink-0 text-faint" />
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted">{c.summary}</p>
                        <p className="mt-1.5 text-[0.7rem] text-faint">
                          {stepLabel(c.id)} · {requiresLabel(c.prerequisites)}
                        </p>
                        <span className="mt-1.5 inline-block text-[0.7rem] font-medium text-faint">
                          {c.domain} · {c.curriculumLevel} level
                        </span>
                      </div>
                    </div>
                  );
                }
                const done = p?.completedLessons.length ?? 0;
                const pct = Math.round((done / c.lessonCount) * 100);
                const passed = Boolean(p?.passed);
                return (
                  <Link
                    key={c.id}
                    href={`/learn/${c.id}` as Route}
                    className={`card card-hover flex flex-col p-4 fade-in fade-in-${Math.min(i + 1, 3)}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-lg bg-surface-2 text-primary">
                        <Icon name={c.icon} size={19} />
                      </span>
                      <div className="flex items-center gap-2">
                        <Chip variant={LEVEL_VARIANT[c.level]}>{c.level}</Chip>
                        <ProgressRing pct={pct} tone={passed ? "accent" : "primary"} />
                      </div>
                    </div>
                    <h3 className="mt-3 font-semibold">{c.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-muted">{c.summary}</p>
                    <p className="mt-2 text-xs text-faint">
                      {stepLabel(c.id)} · {requiresLabel(c.prerequisites)}
                    </p>

                    <div className="mono mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-faint">
                      <span className="inline-flex items-center gap-1">
                        <Icon name="learn" size={13} /> {c.lessonCount} lessons
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Icon name="target" size={13} /> {c.quizCount}-question test
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Icon name="award" size={13} /> {c.totalPoints} pts
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                      <span className="text-xs font-medium text-muted">
                        {c.domain} · {c.curriculumLevel} level
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                        {passed ? "Review" : pct > 0 ? "Continue" : "Start"}
                        <Icon name={passed ? "check" : "arrow-right"} size={15} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
