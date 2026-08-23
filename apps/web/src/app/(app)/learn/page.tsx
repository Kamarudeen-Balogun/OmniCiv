import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";

type Path = { id: string; title: string; level: "Beginner" | "Intermediate" | "Advanced"; lessons: number; progress: number };

const PATHS: Path[] = [
  { id: "eff-stress", title: "Effective stress fundamentals", level: "Beginner", lessons: 5, progress: 100 },
  { id: "mohr", title: "Mohr-Coulomb failure", level: "Intermediate", lessons: 5, progress: 60 },
  { id: "triaxial", title: "Triaxial testing in practice", level: "Intermediate", lessons: 4, progress: 20 },
  { id: "slope", title: "Slope stability basics", level: "Advanced", lessons: 6, progress: 0 },
];

const LEVEL_VARIANT = { Beginner: "verified", Intermediate: "info", Advanced: "assumption" } as const;

export default function LearnPage() {
  return (
    <>
      <PageHeader
        eyebrow="Learn & reference"
        title="Learn mode"
        subtitle="Interactive lessons built on the very same verified engine you use for real work — so what you learn is exactly what you compute."
      />

      {/* Featured */}
      <div className="blueprint card mb-5 overflow-hidden fade-in">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Chip variant="info">Continue</Chip>
            <h2 className="mt-2 text-lg font-semibold">Mohr-Coulomb failure envelope</h2>
            <p className="mt-1 max-w-md text-sm text-muted">
              Lesson 3 of 5 — derive φ′ and c′ from the fitted (s, t) line, then verify it against a
              live triaxial computation.
            </p>
            <div className="mt-3 h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-primary" style={{ width: "60%" }} />
            </div>
          </div>
          <button type="button" className="btn btn-primary h-11 px-5">
            Resume <Icon name="arrow-right" size={17} />
          </button>
        </div>
      </div>

      {/* Paths */}
      <div className="grid gap-3 sm:grid-cols-2">
        {PATHS.map((p, i) => {
          const done = p.progress === 100;
          const started = p.progress > 0;
          return (
            <div key={p.id} className={`card card-hover flex flex-col p-4 fade-in fade-in-${Math.min(i + 1, 3)}`}>
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-surface-2 text-primary">
                  <Icon name="learn" size={19} />
                </span>
                <Chip variant={LEVEL_VARIANT[p.level]}>{p.level}</Chip>
              </div>
              <h3 className="mt-3 font-semibold">{p.title}</h3>
              <p className="mono mt-0.5 text-xs text-faint">{p.lessons} lessons</p>

              <div className="mt-3 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={`h-full rounded-full ${done ? "bg-accent" : "bg-primary"}`}
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
                <span className="mono text-xs text-muted">{p.progress}%</span>
              </div>

              <button type="button" className="btn btn-ghost mt-3 h-9 w-full">
                {done ? "Review" : started ? "Continue" : "Start"}
                <Icon name={done ? "check" : "arrow-right"} size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
