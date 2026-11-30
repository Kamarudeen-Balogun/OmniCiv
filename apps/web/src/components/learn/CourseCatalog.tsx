import Link from "next/link";
import type { Route } from "next";
import type { CourseMeta, CourseProgress } from "@/lib/data/learn";
import { LEVEL_VARIANT } from "@/lib/data/learn";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { ProgressRing } from "./ProgressRing";

/**
 * CourseCatalog — the Learn hub. Shows every course with its live progress
 * (lessons completed, best score, pass status), read from the database on the
 * server and handed down as props. Available courses are fully interactive;
 * "soon" courses are shown locked so the breadth of scope is visible without
 * pretending they're ready.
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

  // The featured course already has its own banner above — showing it again
  // in the grid below put it on the page twice. The count above the grid
  // stays the total available (banner + grid together list every course).
  const grid = available.filter((c) => c.id !== featured?.id);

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

      {/* Available courses — the count is shown so the open courses are
          never mistaken for the whole catalog (the rest are locked below). */}
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-faint">
        Available now · {available.length} {available.length === 1 ? "course" : "courses"}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {grid.map((c, i) => {
          const p = byCourse[c.id];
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
                <span className="text-xs font-medium text-muted">{c.domain}</span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  {passed ? "Review" : pct > 0 ? "Continue" : "Start"}
                  <Icon name={passed ? "check" : "arrow-right"} size={15} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Coming soon — shows breadth of scope */}
      {soon.length > 0 ? (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-faint">
            More disciplines coming online · {soon.length} {soon.length === 1 ? "course" : "courses"}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {soon.map((c) => (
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
                  <span className="mt-1.5 inline-block text-[0.7rem] font-medium text-faint">{c.domain}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
