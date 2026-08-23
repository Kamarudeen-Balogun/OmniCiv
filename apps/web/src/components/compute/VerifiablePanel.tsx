import type { WorkedExample } from "@/lib/compute/types";
import { Chip } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { WorkedCalculation } from "./WorkedCalculation";
import { MohrEnvelope } from "./MohrEnvelope";
import { CopyButton } from "./CopyButton";

/**
 * VerifiablePanel — the product's centerpiece. Presents a single compute
 * result the way OmniCiv promises: the headline numbers, the assumptions they
 * rest on, the full step-by-step derivation, the self-checks the engine ran,
 * and the provenance (module + formula + standard). Every number here is
 * cross-checkable by hand from the steps. The LLM never produces these.
 */
function fullTranscript(ex: WorkedExample): string {
  const results = ex.results.map((r) => `${r.symbol} = ${r.value} ${r.unit}  (${r.label})`).join("\n");
  const steps = ex.steps
    .map((s, i) => {
      const l = [`${i + 1}. ${s.label}`, `     ${s.expression}`];
      if (s.substituted) l.push(`     ${s.substituted}`);
      if (s.value != null) l.push(`     = ${s.value}${s.unit ? ` ${s.unit}` : ""}`);
      if (s.citation) l.push(`     [${s.citation}]`);
      return l.join("\n");
    })
    .join("\n\n");
  return [
    `OmniCiv — ${ex.title}`,
    `Module ${ex.provenance.moduleKey} v${ex.provenance.moduleVersion} · ${ex.provenance.standard}`,
    "",
    "RESULTS",
    results,
    "",
    "ASSUMPTIONS",
    ex.assumptions.map((a) => `• ${a}`).join("\n"),
    "",
    "WORKED CALCULATION",
    steps,
  ].join("\n");
}

export function VerifiablePanel({ example: ex }: { example: WorkedExample }) {
  const ok = ex.status === "ok";
  return (
    <section className="card overflow-hidden fade-in">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[0.95rem] font-semibold">{ex.title}</h2>
          <Chip variant={ok ? "verified" : "danger"} icon="shield">
            {ok ? "Verified" : "Anomaly"}
          </Chip>
          <span className="chip chip-neutral mono">{ex.provenance.moduleKey}</span>
        </div>
        <CopyButton text={fullTranscript(ex)} label="Copy result" />
      </header>

      {/* Headline results */}
      <div className="grid gap-px bg-border sm:grid-cols-2">
        {ex.results.map((r) => (
          <div key={r.key} className="bg-surface px-4 py-4 sm:px-5">
            <div className="flex items-baseline gap-2">
              <span className="mono text-lg text-muted">{r.symbol}</span>
              <span className="mono text-3xl font-semibold tracking-tight text-accent">
                {r.value}
              </span>
              <span className="mono text-base text-muted">{r.unit}</span>
            </div>
            <p className="mt-0.5 text-xs text-muted">{r.label}</p>
          </div>
        ))}
      </div>

      {/* Assumptions */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-3 sm:px-5">
        <span className="mr-1 text-xs font-medium text-faint">Assumptions</span>
        {ex.assumptions.map((a) => (
          <Chip key={a} variant="assumption">
            {a}
          </Chip>
        ))}
      </div>

      {/* Derivation + plot */}
      <div className="grid lg:grid-cols-5">
        <div className="p-4 sm:p-5 lg:col-span-3 lg:border-r lg:border-border">
          <WorkedCalculation steps={ex.steps} title={ex.title} />
        </div>

        <div className="space-y-4 border-t border-border bg-surface-2/40 p-4 sm:p-5 lg:col-span-2 lg:border-t-0">
          <div>
            <p className="mb-2 text-xs font-medium text-faint">Failure envelope</p>
            <div className="rounded-md border border-border bg-surface p-2">
              <MohrEnvelope />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-faint">Engine self-checks</p>
            <ul className="space-y-1.5">
              {ex.checks.map((c) => (
                <li key={c.name} className="flex items-start gap-2 text-xs">
                  <span
                    className={`mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full ${
                      c.passed ? "bg-accent-soft text-accent" : "bg-danger-soft text-danger"
                    }`}
                  >
                    <Icon name="check" size={11} />
                  </span>
                  <span className="text-muted">{c.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Provenance footer */}
      <footer className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border bg-surface-2/40 px-4 py-3 text-xs text-muted sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <Icon name="cpu" size={14} className="text-faint" />
          <span className="mono">
            {ex.provenance.moduleKey} v{ex.provenance.moduleVersion}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Icon name="book" size={14} className="text-faint" />
          {ex.provenance.standard}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Icon name="shield" size={14} className="text-faint" />
          Inputs SHA-256 hashed · reproducible
        </span>
      </footer>
    </section>
  );
}
