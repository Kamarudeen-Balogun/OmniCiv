import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { JoinClassForm } from "@/components/classes/JoinClassForm";
import { fetchMyClasses } from "@/lib/db/classes";

export const dynamic = "force-dynamic";

/**
 * Classes I teach or am enrolled in. A lecturer creates a class and shares
 * its six-character code; students join with it, the lecturer assigns Learn
 * courses and watches the roster. A student's own progress is the only
 * progress they ever see — the lecturer's roster is the one place another
 * person's progress is visible, and only to the lecturer.
 */
export default async function ClassesPage() {
  const { classes, sharingReady } = await fetchMyClasses();
  const teaching = classes.filter((c) => c.myRole === "lecturer");
  const enrolled = classes.filter((c) => c.myRole === "student");
  // Lecturer-gated (2026-12-06): the overall board exists for the viewer
  // only when at least one of their classes shares its leaderboard — the
  // page itself refuses otherwise, so the link hides until then.
  const anyLeaderboardShared = classes.some((c) => c.leaderboardVisible);

  return (
    <>
      <PageHeader
        title="Classes"
        subtitle="Learn together — a lecturer runs the class, students join with a code."
        actions={
          <>
            {classes.length > 0 && anyLeaderboardShared ? (
              <Link href="/classes/overall" className="btn btn-soft h-10">
                <Icon name="award" size={16} /> Overall best
              </Link>
            ) : null}
            <Link href="/classes/new" className="btn btn-primary h-10">
              <Icon name="plus" size={16} /> New class
            </Link>
          </>
        }
      />

      {!sharingReady ? (
        <p className="card mb-4 flex items-start gap-2 p-4 text-sm text-danger">
          <Icon name="shield" size={15} className="mt-px shrink-0" />
          Classes need the pending database update — ask the owner to apply the migration first.
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {teaching.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-medium text-muted">Classes you teach</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {teaching.map((c) => (
                  <ClassCard key={c.id} {...c} />
                ))}
              </div>
            </section>
          ) : null}

          {enrolled.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-medium text-muted">Classes you are in</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {enrolled.map((c) => (
                  <ClassCard key={c.id} {...c} />
                ))}
              </div>
            </section>
          ) : null}

          {classes.length === 0 && sharingReady ? (
            <div className="card p-6 text-center">
              <p className="font-medium">No classes yet</p>
              <p className="mt-1 text-sm text-muted">
                Teaching? Create a class and share its code. Learning with a group? Ask your
                lecturer for the code and join below.
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <JoinClassForm />
          <div className="card space-y-2 p-4 text-sm text-muted">
            <p className="font-medium text-foreground">How classes work</p>
            <p>
              The lecturer assigns Learn courses to the class, optionally with a due date, and
              sees each student&apos;s lessons done, best score and pass state on the roster.
            </p>
            <p>
              Students see only their own progress. Leaving or deleting a class never touches
              anyone&apos;s Learn progress.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function ClassCard({
  id,
  name,
  institution,
  term,
  myRole,
  memberCount,
  assignmentCount,
}: {
  id: string;
  name: string;
  institution: string | null;
  term: string | null;
  myRole: "lecturer" | "student";
  memberCount: number;
  assignmentCount: number;
}) {
  return (
    <Link href={`/classes/${id}` as Route} className="card card-hover block p-4">
      <span className="flex items-center gap-2">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Icon name="users" size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{name}</span>
          <span className="block truncate text-xs text-muted">
            {[institution, term].filter(Boolean).join(" · ") || "No institution set"}
          </span>
        </span>
        <Chip variant={myRole === "lecturer" ? "info" : "neutral"}>
          {myRole === "lecturer" ? "Lecturer" : "Student"}
        </Chip>
      </span>
      <span className="mt-3 block text-xs text-muted">
        {memberCount} member{memberCount === 1 ? "" : "s"} · {assignmentCount} assigned
        course{assignmentCount === 1 ? "" : "s"}
      </span>
    </Link>
  );
}
