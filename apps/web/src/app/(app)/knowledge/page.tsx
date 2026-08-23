import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";

const FAMILIES = ["All sources", "Manuals", "Geotechnical", "Structural", "Hydraulics"];

type Clause = { code: string; clause: string; title: string; snippet: string; family: string };

const CLAUSES: Clause[] = [
  {
    code: "BS 1377-8",
    clause: "cl. 4.2",
    title: "Shear strength parameters from effective stress",
    snippet:
      "The failure envelope is fitted to the effective stress points; φ′ and c′ are derived from the slope and intercept of the best-fit line.",
    family: "Geotechnical",
  },
  {
    code: "BS 1377-8",
    clause: "cl. 3.1",
    title: "Consolidation stage requirements",
    snippet:
      "Each specimen shall be fully consolidated under the specified effective confining pressure before shearing commences.",
    family: "Geotechnical",
  },
  {
    code: "OMNICIV-GEO-01",
    clause: "§2",
    title: "Mohr-Coulomb failure criterion",
    snippet:
      "τ_f = c′ + σ′·tan φ′ — shear strength at failure as a linear function of effective normal stress.",
    family: "Manuals",
  },
];

export default function KnowledgePage() {
  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="Knowledge base"
        subtitle="Ask in plain language. Every answer is retrieved from indexed standards and manuals and returned with the exact clause it came from — never invented."
      />

      {/* Search */}
      <div className="card flex items-center gap-3 p-2 pl-4">
        <Icon name="search" size={18} className="text-faint" />
        <input
          type="text"
          placeholder="e.g. how are φ′ and c′ derived from a triaxial test?"
          className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
        />
        <button type="button" className="btn btn-primary h-9">
          Ask
        </button>
      </div>

      {/* Family filters */}
      <div className="mt-3 flex flex-wrap gap-2">
        {FAMILIES.map((f, i) => (
          <button key={f} type="button" className={`chip ${i === 0 ? "chip-info" : "chip-neutral"}`}>
            {f}
          </button>
        ))}
      </div>

      {/* Grounded answer demo */}
      <div className="mt-5 card overflow-hidden fade-in">
        <header className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Icon name="knowledge" size={17} className="text-primary" />
          <h2 className="text-sm font-semibold">Grounded answer</h2>
          <Chip variant="verified" icon="shield">Cited</Chip>
        </header>
        <div className="p-4 sm:p-5">
          <p className="text-sm text-muted">
            <span className="font-medium text-text">Q.</span> How are the effective-stress strength
            parameters derived from a consolidated-drained triaxial test?
          </p>
          <p className="mt-3 text-sm leading-relaxed">
            The (s, t) stress points from each specimen are fit to a linear failure envelope
            <span className="chip chip-citation mx-1 align-middle">BS 1377-8 · cl. 4.2</span>. The
            effective friction angle follows as φ′ = arcsin(tan α) and the cohesion as c′ = a / cos φ′,
            where α and a are the slope and intercept of that envelope
            <span className="chip chip-citation mx-1 align-middle">OMNICIV-GEO-01 · §2</span>.
          </p>

          <div className="mt-4 border-t border-border pt-3">
            <p className="mb-2 text-xs font-medium text-faint">Sources</p>
            <ul className="space-y-1.5 text-xs">
              <li className="flex items-center gap-2">
                <Icon name="book" size={13} className="text-faint" />
                <span className="mono">BS 1377-8, cl. 4.2</span>
                <span className="text-muted">— Shear strength parameters from effective stress</span>
              </li>
              <li className="flex items-center gap-2">
                <Icon name="book" size={13} className="text-faint" />
                <span className="mono">OMNICIV-GEO-01, §2</span>
                <span className="text-muted">— Mohr-Coulomb failure criterion</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Clause library */}
      <h2 className="mb-2 mt-6 text-sm font-semibold text-muted">Indexed clauses</h2>
      <div className="space-y-2">
        {CLAUSES.map((c) => (
          <div key={`${c.code}-${c.clause}`} className="card card-hover p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mono text-sm font-semibold">
                {c.code} <span className="text-muted">· {c.clause}</span>
              </span>
              <Chip variant="neutral">{c.family}</Chip>
            </div>
            <p className="mt-1 text-sm font-medium">{c.title}</p>
            <p className="mt-1 text-sm text-muted">{c.snippet}</p>
          </div>
        ))}
      </div>
    </>
  );
}
