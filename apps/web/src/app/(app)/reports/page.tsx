import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";

type Report = {
  id: string;
  title: string;
  project: string;
  sections: number;
  standards: string[];
  status: "Final" | "Draft";
  updated: string;
};

const REPORTS: Report[] = [
  { id: "r1", title: "Riverside Bridge — Foundation Geotechnical Report", project: "Riverside Bridge", sections: 6, standards: ["BS 1377-8"], status: "Final", updated: "2h ago" },
  { id: "r2", title: "Harbor Extension — Pier Bearing Assessment", project: "Harbor Extension", sections: 4, standards: ["BS 1377-8"], status: "Draft", updated: "yesterday" },
  { id: "r3", title: "Ridgeline Slope Stability Memo", project: "Ridgeline Slope Study", sections: 3, standards: ["BS 1377-8"], status: "Draft", updated: "last week" },
];

export default function ReportsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Deliverables"
        title="Reports"
        subtitle="Reports compile your cited results and their Worked Calculations into a reviewable, exportable document — every figure traceable to its source."
        actions={
          <button type="button" className="btn btn-primary h-10">
            <Icon name="plus" size={17} />
            New report
          </button>
        }
      />

      <div className="space-y-3">
        {REPORTS.map((r, i) => (
          <div
            key={r.id}
            className={`card card-hover flex flex-col gap-3 p-4 sm:flex-row sm:items-center fade-in fade-in-${Math.min(i + 1, 3)}`}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-info-soft text-info">
              <Icon name="reports" size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-medium">{r.title}</h2>
                <Chip variant={r.status === "Final" ? "verified" : "assumption"}>{r.status}</Chip>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="projects" size={13} className="text-faint" /> {r.project}
                </span>
                <span className="mono">{r.sections} sections</span>
                {r.standards.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5">
                    <Icon name="book" size={13} className="text-faint" /> {s}
                  </span>
                ))}
                <span className="text-faint">Updated {r.updated}</span>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" className="btn btn-ghost h-9">
                <Icon name="external" size={15} /> Open
              </button>
              <button type="button" className="btn btn-soft h-9">
                <Icon name="copy" size={15} /> Export
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
