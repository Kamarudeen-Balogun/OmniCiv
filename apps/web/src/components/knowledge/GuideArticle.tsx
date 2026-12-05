import type { ReactNode } from "react";
import type { PlotSpec } from "@/lib/compute/types";
import { Math } from "@/components/compute/Math";
import { ParametersTable } from "@/components/compute/ParametersTable";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { FigureGroup } from "@/components/compute/FigureGroup";
import { PlotFrame } from "@/components/compute/PlotFrame";
import { plotFigures, groupFigures, type PlotFigure } from "@/components/compute/plot-figures";
import { Icon, type IconName } from "@/components/ui/Icon";
import { guideHeadings, type GuideBlock } from "@/lib/data/guides";

/**
 * GuideArticle — renders a guide chapter's structured blocks the OmniCiv way:
 * the same components production results use, so the reader sees exactly what
 * the engine produced (no number is re-derived here). It is a light adaptation
 * of `components/learn/LessonContent.tsx` with two differences:
 *   • it groups blocks into titled <section>s (a `heading` block opens a new
 *     one, keyed by the `guideHeadings` anchor so the TOC can never drift), and
 *   • it adds a "tip" callout tone for practice notes, and the on-site figures
 *     get the full PlotFrame treatment (enlarge + PNG/SVG download).
 * Pure/SSR (KaTeX renders on the server); `data-reveal` arms the scroll-in.
 */

/**
 * Minimal inline emphasis: **bold** segments become <strong>, *italic*
 * segments become <em>. Matched left to right, bold first — so the opening
 * `**` of a bold span is never mistaken for an italic opener. An unmatched
 * asterisk stays literal (e.g. the `d*` in "diameter d*" is a symbol, not
 * emphasis). Used by prose AND callout bodies: the callouts printed literal
 * `**…**`/`*…*` until this ran on them too (beam hogging, RC x/d,
 * settling plan area, column K factors).
 */
function richText(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*)|(\*[^*]+\*)/g;
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(<span key={key++}>{text.slice(last, m.index)}</span>);
    if (m[1] !== undefined) {
      out.push(
        <strong key={key++} className="font-semibold text-text">
          {m[1].slice(2, -2)}
        </strong>,
      );
    } else if (m[2] !== undefined) {
      out.push(<em key={key++}>{m[2].slice(1, -1)}</em>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(<span key={key++}>{text.slice(last)}</span>);
  return out;
}

const CALLOUT: Record<
  "note" | "define" | "warn" | "tip",
  { cls: string; icon: IconName; label: string }
> = {
  note: { cls: "border-primary/30 bg-primary-soft/50 text-primary", icon: "sparkle", label: "Note" },
  define: { cls: "border-accent/30 bg-accent-soft/50 text-accent", icon: "book", label: "Definition" },
  warn: { cls: "border-warning/40 bg-warning-soft/60 text-warning", icon: "shield", label: "Watch out" },
  tip: { cls: "border-info/30 bg-info-soft/50 text-info", icon: "target", label: "In practice" },
};

/** A diagram block — reuses the production compute figures, each in a FigureGroup
 *  (PlotFrame inside, so the reader can enlarge and download it). A single plot can expand to more
 *  than one figure (e.g. effective + total Mohr circles); wide ones stack, the
 *  rest sit in a responsive grid. A figure group (2D + 3D) shows one view at a
 *  time behind the shared 2D/3D switch, like everywhere else. */
function FigureBlock({ plot, title, caption }: { plot: PlotSpec; title?: string; caption?: string }) {
  const groups = groupFigures(plotFigures(plot));
  const wide = groups.filter((g) => g[0].wide);
  const narrow = groups.filter((g) => !g[0].wide);
  return (
    <figure className="space-y-3">
      {title ? (
        <figcaption className="text-xs font-medium uppercase tracking-wide text-faint">{title}</figcaption>
      ) : null}
      {wide.map((g) => (
        <FigureGroup key={g[0].id} figures={g} />
      ))}
      {narrow.length > 0 ? (
        <div className={narrow.length > 1 ? "grid gap-3 sm:grid-cols-2" : undefined}>
          {narrow.map((g) => (
            <FigureGroup key={g[0].id} figures={g} />
          ))}
        </div>
      ) : null}
      {caption ? <figcaption className="text-xs leading-relaxed text-faint">{caption}</figcaption> : null}
    </figure>
  );
}

function Block({ block }: { block: GuideBlock }) {
  switch (block.kind) {
    case "prose":
      return <p className="text-[0.95rem] leading-relaxed text-muted">{richText(block.text)}</p>;

    case "callout": {
      const c = CALLOUT[block.tone];
      return (
        <div className={`flex gap-3 rounded-lg border px-4 py-3 ${c.cls}`}>
          <Icon name={c.icon} size={17} className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{block.title ?? c.label}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-text/90">{richText(block.text)}</p>
          </div>
        </div>
      );
    }

    case "math":
      return (
        <figure className="rounded-lg border border-border bg-surface-2/50 px-4 py-3">
          <div className="overflow-x-auto">
            <Math display className="block text-text">
              {block.latex}
            </Math>
          </div>
          {block.caption ? (
            <figcaption className="mt-1.5 text-xs text-faint">{block.caption}</figcaption>
          ) : null}
        </figure>
      );

    case "params":
      return (
        <div className="rounded-lg border border-border bg-surface p-4">
          {block.title ? (
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-faint">{block.title}</p>
          ) : null}
          <ParametersTable parameters={block.parameters} />
        </div>
      );

    case "figure":
      return <FigureBlock plot={block.plot} title={block.title} caption={block.caption} />;

    case "worked":
      return (
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-faint">
            <Icon name="cpu" size={14} />
            Worked calculation from the verified engine
          </div>
          <VerifiablePanel example={block.example} />
          {block.note ? (
            <p className="mt-2 text-xs leading-relaxed text-faint">{block.note}</p>
          ) : null}
        </div>
      );

    // `heading` blocks open sections in GuideArticle and are never rendered inline.
    // `checkpoint` blocks are lesson-only (they record into a lesson's progress)
    // and are skipped in the read-only guide chapters.
    case "heading":
    case "checkpoint":
    default:
      return null;
  }
}

type Section = { id?: string; heading?: string; items: GuideBlock[] };

export function GuideArticle({ blocks }: { blocks: GuideBlock[] }) {
  const headings = guideHeadings(blocks);
  const sections: Section[] = [];
  let hi = 0;
  for (const b of blocks) {
    if (b.kind === "heading") {
      sections.push({ id: headings[hi++]?.id, heading: b.text, items: [] });
    } else {
      if (sections.length === 0) sections.push({ items: [] }); // lead-in before any heading
      sections[sections.length - 1].items.push(b);
    }
  }

  // Print-only 3D appendix — after the worked calculation, at the end of the
  // chapter. On screen a figure group shows one view at a time behind the
  // 2D/3D switch (GUARDRAILS §9), so the 3D sibling is never mounted next
  // to the 2D; in print/PDF there is no toggle, so each 3D figure renders
  // here as a static image. Where a chapter has no 3D figure, nothing is
  // added. The download capture (.pdf-capture) applies the same print
  // rules, so the appendix lands in the downloaded PDF too.
  const printFigures = (() => {
    const seen = new Set<string>();
    const out: PlotFigure[] = [];
    for (const b of blocks) {
      const plots: PlotSpec[] = [];
      if (b.kind === "figure") plots.push(b.plot);
      if (b.kind === "worked" && b.example.plot) plots.push(b.example.plot);
      for (const p of plots) {
        for (const f of plotFigures(p)) {
          if (f.view === "3d" && !seen.has(f.id)) {
            seen.add(f.id);
            out.push(f);
          }
        }
      }
    }
    return out;
  })();

  return (
    <div className="space-y-10">
      {sections.map((s, si) => (
        <section key={s.id ?? `lead-${si}`} id={s.id} data-reveal className="scroll-mt-24 space-y-5">
          {s.heading ? (
            <h2 className="text-xl font-semibold tracking-tight text-text">{s.heading}</h2>
          ) : null}
          {s.items.map((b, i) => (
            <Block key={i} block={b} />
          ))}
        </section>
      ))}
      {printFigures.length > 0 ? (
        <section className="hidden break-before-page print:block" aria-label="3D views">
          <h2 className="text-xl font-semibold tracking-tight text-text">3D view</h2>
          <p className="mt-1 text-xs leading-relaxed text-faint">
            The same figures in 3D, as static images — the on-screen view can be orbited; on paper it cannot.
          </p>
          <div className="mt-4 space-y-5">
            {printFigures.map((f) => (
              <PlotFrame
                key={f.id}
                wide={f.wide}
                title={`${f.title} — 3D view (static)`}
                caption={
                  <>
                    {f.caption ? <>{f.caption} </> : null}
                    Static image — the 3D view cannot be orbited in print.
                  </>
                }
              >
                {f.node}
              </PlotFrame>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
