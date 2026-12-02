import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { LandingBeamSolver } from "@/components/landing/LandingBeamSolver";
import { RC_BEAM_FLEXURE_EXAMPLE } from "@/lib/compute/rc-beam-flexure-example";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { DOMAINS as METHOD_DOMAINS, methodsByDomain, CATALOG_STATS } from "@/lib/data/methods";

const PILLARS: { icon: IconName; title: string; body: string; accent: string; status: "live" | "soon" }[] = [
  {
    icon: "layers",
    title: "AI orchestrates",
    body: "Coming next: an assistant that plans the workflow, picks the right module and standard, and narrates the result — but never does the arithmetic.",
    accent: "text-primary",
    status: "soon",
  },
  {
    icon: "cpu",
    title: "Python computes",
    body: "Deterministic, unit-safe, sandboxed engines do every calculation. Same inputs, same outputs, every time — hashed for reproducibility.",
    accent: "text-accent",
    status: "live",
  },
  {
    icon: "shield",
    title: "You verify",
    body: "Every number ships with the clause it cites and a step-by-step Worked Calculation you can re-check by hand. Nothing is a black box.",
    accent: "text-info",
    status: "live",
  },
];

// Coverage cards derive straight from the methods catalog (the same source of
// truth that seeds the DB), so a department flips to "live" the moment its first
// verified module lands — no hand-maintained list to drift out of sync. Live
// modules are named honestly; dark departments say how many are on the roadmap.
const DOMAIN_CARDS = METHOD_DOMAINS.map((d) => {
  const methods = methodsByDomain(d.key);
  const live = methods.filter((m) => m.status === "live");
  const preview =
    live.length > 0
      ? live.slice(0, 2).map((m) => m.abbrev ?? m.name).join(" · ") +
        (live.length > 2 ? ` +${live.length - 2} more` : "")
      : `${methods.length} methods on the roadmap`;
  return { name: d.name, modules: preview, liveCount: live.length };
});

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-bg text-text">
      {/* Top bar */}
      <SiteHeader />

      {/* Hero */}
      <section className="blueprint relative border-b border-border">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div className="fade-in flex flex-col">
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Engineering you can{" "}
              <span className="text-primary">verify.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
              OmniCiv is the engineering platform where deterministic Python does the math and every
              result is cited to a standard and cross-checkable to the last digit — with an AI
              orchestration layer coming to plan and narrate the work, never to compute it.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/analyses/new" className="btn btn-primary h-11 px-5">
                Start an analysis
                <Icon name="arrow-right" size={17} />
              </Link>
              <Link href="/learn" className="btn btn-ghost h-11 px-5">
                <Icon name="learn" size={17} />
                Explore Learn mode
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" size={14} className="text-accent" /> Cited to standards
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" size={14} className="text-accent" /> Reproducible
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" size={14} className="text-accent" /> No black-box math
              </span>
            </div>

            {/* Coverage strip — anchored to the bottom of the column (mt-auto)
                so on desktop the hero copy sits at the TOP beside the panel and
                this fills what used to read as dead air before "How it works,"
                instead of the write-up floating mid-page. Hidden on phones,
                where the panel already follows straight under this column. */}
            <dl className="mt-auto hidden gap-8 border-t border-border pt-6 lg:flex">
              <div>
                <dt className="mono text-2xl font-semibold tracking-tight">{CATALOG_STATS.live}</dt>
                <dd className="mt-0.5 text-xs text-muted">verified modules live</dd>
              </div>
              <div>
                <dt className="mono text-2xl font-semibold tracking-tight">{CATALOG_STATS.domains}</dt>
                <dd className="mt-0.5 text-xs text-muted">departments covered</dd>
              </div>
              <div>
                <dt className="mono text-2xl font-semibold tracking-tight">{CATALOG_STATS.total}</dt>
                <dd className="mt-0.5 text-xs text-muted">methods catalogued</dd>
              </div>
            </dl>
          </div>

          <div className="fade-in fade-in-2">
            <VerifiablePanel example={RC_BEAM_FLEXURE_EXAMPLE} progressiveSteps />
          </div>
        </div>
      </section>

      {/* Guided first step — one path for a first-time visitor: the standard
          8 m beam, already prefilled on /try, with the Run button highlighted
          on arrival. The numbers below are the verified worked example
          (beam-example.ts): 8 m span, 10 kN/m over the full span, 40 kN at
          midspan. */}
      <section className="border-b border-border bg-accent-soft/50">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <div className="card flex flex-col gap-4 border-accent p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">Start here</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">
                  Solve your first beam in 60 seconds
                </h2>
                <p className="mt-1 max-w-xl text-sm text-muted">
                  An 8 m simply-supported beam, 10 kN/m over the full span and a 40 kN point load at
                  midspan (4 m) — already filled in. Press Run the calculation and check the
                  reactions, shear and moment diagrams. No account needed — solve it right here,
                  or open the full demo.
                </p>
              </div>
              <Link href="/try?highlight=run" className="btn btn-soft h-11 shrink-0 px-5">
                Solve the 8 m beam
                <Icon name="arrow-right" size={17} />
              </Link>
            </div>
            {/* Inline solver — the same demo as /try, mounted here so the
                beam runs without leaving the page. */}
            <LandingBeamSolver />
          </div>
        </div>
      </section>

      {/* Try it — the interactive demo lives on its own public page (/try)
          now; the homepage keeps a compact entry pointing at it. */}
      <section className="border-t border-border bg-surface-2/40">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">Try it now</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">
              Run one real calculation — no account needed
            </h2>
            <p className="mt-1 max-w-xl text-sm text-muted">
              A simply-supported beam, prefilled with the verified worked example. Change the
              numbers and run it live on the engine.
            </p>
          </div>
          <Link href="/try" className="btn btn-primary h-11 px-5">
            Try it now
            <Icon name="arrow-right" size={17} />
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-faint">How it works</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            A clear division of labor you can trust
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {PILLARS.map((p, i) => (
            <div key={p.title} className={`card card-hover p-5 fade-in fade-in-${i + 1}`}>
              <div className="flex items-center justify-between">
                <span className={`grid h-10 w-10 place-items-center rounded-lg bg-surface-2 ${p.accent}`}>
                  <Icon name={p.icon} size={20} />
                </span>
                <Chip variant={p.status === "live" ? "verified" : "neutral"}>
                  {p.status === "live" ? "Live" : "Soon"}
                </Chip>
              </div>
              <h3 className="mt-3 font-semibold">{p.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Second-discipline showcase — geotechnical (the hero is structural) */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">Not just structural</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              The same verifiable engine, across disciplines
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-muted">
              A geotechnical example: consolidated-undrained triaxial specimens reduced to the
              Mohr–Coulomb strength envelope — the effective cohesion c′ and friction angle φ′ from a
              best-fit tangent to the Mohr circles, every intermediate step deterministic and drawn
              to scale.
            </p>
          </div>
          <div className="mx-auto max-w-4xl fade-in">
            <VerifiablePanel example={TRIAXIAL_EXAMPLE} progressiveSteps />
          </div>
        </div>
      </section>

      {/* Domains */}
      <section className="border-t border-border bg-surface-2/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">Coverage</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                One platform, every discipline
              </h2>
            </div>
            <p className="max-w-sm text-sm text-muted">
              {CATALOG_STATS.live} verified modules live across {CATALOG_STATS.domains} departments,
              of {CATALOG_STATS.total} catalogued — standards cleanly divided per category, so the
              right code governs the right calculation.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DOMAIN_CARDS.map((d) => (
              <div key={d.name} className="card flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <h3 className="font-medium">{d.name}</h3>
                  <p className="mt-0.5 text-xs text-muted">{d.modules}</p>
                </div>
                <Chip variant={d.liveCount > 0 ? "verified" : "neutral"}>
                  {d.liveCount > 0 ? `${d.liveCount} live` : "Soon"}
                </Chip>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
