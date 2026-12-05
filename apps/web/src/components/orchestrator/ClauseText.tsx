import Link from "next/link";
import type { Route } from "next";
import { Fragment } from "react";
import { splitRichText } from "@/lib/orchestrator/rich-text";
import { splitTableMentions } from "@/lib/orchestrator/table-links";
import { tokenizeFormulas } from "@/lib/orchestrator/formula-text";
import { Math as Tex } from "@/components/compute/Math";

/**
 * ClauseText — plain text with clause references (§3.4.5, §§6.4–6.5) set in a
 * serif face (Georgia, the mock's formula face) so the section sign reads as
 * a clean, recognisable § instead of the smudge the UI font (Inter) makes of
 * it at phone sizes (user, 2026-12-04).
 *
 * It also renders the model's markdown bold (**...**) as bold instead of
 * leaving literal asterisks on screen (live failure 2026-12-04: an explain
 * answer showed "**M = F_s·z**" raw). Only bold is rendered — a single `*`
 * is the multiplication sign in formulas, never emphasis — and an unmatched
 * `**` stays literal. Nothing else is touched, and no symbol is invented:
 * the text keeps the engine's / model's own words, only the rendering
 * improves.
 *
 * Formulas (2026-12-05): the same text also carries formulas written in
 * plain notation — M_Rd, A_sw/s, f_y, x/d, m = β·n·l_x² — which used to
 * print as flat text. They now render as real equations through the same
 * KaTeX component the worked-step cards use (Math as Tex): a symbol or a
 * short equation renders inline, and a key equation — a whole line by
 * itself, or one longer than forty characters — gets its own line in the
 * scrollable box the step cards use, so it never overflows the bubble
 * on a phone. The conversion lives in lib/orchestrator/formula-text
 * and is conservative: text it does not recognise as a formula stays
 * plain text, exactly as before.
 */
const SERIF = "Georgia, 'Times New Roman', serif";

/**
 * A key equation on its own line — the scrollable box from
 * ChatResultCard (the formula is the only thing that scrolls, with a
 * right-edge fade, instead of being cut off at the card edge). The
 * outer span is display:block inside the paragraph: it is still a
 * span, so React never warns about a div inside a p.
 */
function DisplayFormula({ latex }: { latex: string }) {
  return (
    <span
      className="my-1 block overflow-x-auto whitespace-nowrap [mask-image:linear-gradient(to_right,#000_80%,transparent_100%)]"
      tabIndex={0}
      role="region"
      aria-label="Formula — scroll sideways if the full expression does not fit"
    >
      <Tex className="block text-base text-text">{latex}</Tex>
    </span>
  );
}

/**
 * MonoTableLinks — plain text with table/figure mentions linked, and
 * NOTHING else: no formula tokenizing, no serif §, no bold. The
 * engine's substituted line ("v = 1.7778 N/mm², 0.5v_c = 0.3271 …")
 * is mono by design, and ClauseText's formula tokenizer mangles it —
 * "0.5v_c" splits into "0.5v_" + a "c = 0.3271" equation, "z uncapped"
 * becomes a "d = 360.596 mm" equation (probe 2026-12-05, real flexure /
 * shear substituted lines). So the substituted line keeps its exact
 * characters and only its mentions become links.
 */
export function MonoTableLinks({
  text,
  standardCode,
}: {
  text: string;
  standardCode?: string | null;
}) {
  return (
    <>
      {splitTableMentions(text, standardCode).map((seg, i) =>
        seg.table ? (
          <Link
            key={i}
            href={`/knowledge/tables/${seg.table}` as Route}
            className="font-medium text-accent underline decoration-accent/50 underline-offset-2 hover:decoration-accent"
          >
            {seg.text}
          </Link>
        ) : (
          <Fragment key={i}>{seg.text}</Fragment>
        ),
      )}
    </>
  );
}

type Entry = {
  kind: "inline" | "display";
  node: React.ReactNode;
  /** Set when this entry is an inline formula — its LaTeX. */
  latex?: string;
};

export function ClauseText({
  text,
  className,
  standardCode,
}: {
  text: string;
  className?: string;
  /**
   * The calculation's provenance.standard string (e.g. "BS 8110-1:1997,
   * §3.11") or a table standard key. It resolves bare "Table N" mentions
   * to the right code's structured table page. Without it, only qualified
   * mentions ("BS 8110-1 Table 3.25") link; anything with no page stays
   * plain text — never a wrong link.
   */
  standardCode?: string | null;
}) {
  const entries: Entry[] = [];
  let key = 0;
  // A single newline inside a paragraph collapses to a space in HTML
  // today; keep that, except a line that is one equation on its own
  // becomes a display block.
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    const lineEntries: Entry[] = [];
    for (const seg of splitRichText(line, standardCode)) {
      if (seg.table) {
        // Table mentions are never formulas — link them whole.
        lineEntries.push({
          kind: "inline",
          node: (
            <Link
              key={key++}
              href={`/knowledge/tables/${seg.table}` as Route}
              className="font-medium text-accent underline decoration-accent/50 underline-offset-2 hover:decoration-accent"
            >
              {seg.bold ? <strong>{seg.text}</strong> : seg.text}
            </Link>
          ),
        });
        continue;
      }
      if (seg.clause) {
        // Clause refs stay text — a formula never contains §.
        if (seg.bold) {
          lineEntries.push({
            kind: "inline",
            node: (
              <strong key={key++}>
                <span style={{ fontFamily: SERIF }}>{seg.text}</span>
              </strong>
            ),
          });
        } else {
          lineEntries.push({
            kind: "inline",
            node: (
              <span key={key++} style={{ fontFamily: SERIF }}>
                {seg.text}
              </span>
            ),
          });
        }
        continue;
      }
      for (const sub of tokenizeFormulas(seg.text)) {
        if (sub.kind === "text") {
          if (!sub.text) continue;
          // Bold does not apply to a formula — math has its own
          // emphasis — but the text around it keeps it.
          lineEntries.push({
            kind: "inline",
            node: seg.bold ? <strong key={key++}>{sub.text}</strong> : sub.text,
          });
        } else if (sub.display) {
          lineEntries.push({
            kind: "display",
            node: <DisplayFormula key={key++} latex={sub.latex} />,
          });
        } else {
          lineEntries.push({
            kind: "inline",
            node: <Tex key={key++}>{sub.latex}</Tex>,
            latex: sub.latex,
          });
        }
      }
    }
    // A line that is exactly one formula is the key equation — it gets
    // its own line even when it is short.
    if (lineEntries.length === 1 && lineEntries[0].latex !== undefined) {
      lineEntries[0] = {
        kind: "display",
        node: <DisplayFormula key={key++} latex={lineEntries[0].latex} />,
      };
    }
    if (entries.length > 0 && lineEntries.length > 0) {
      const prev = entries[entries.length - 1];
      if (prev.kind === "inline" && lineEntries[0].kind === "inline") {
        entries.push({ kind: "inline", node: " " });
      }
    }
    entries.push(...lineEntries);
  }
  return <span className={className}>{entries.map((e) => e.node)}</span>;
}
