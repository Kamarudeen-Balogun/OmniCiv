/**
 * Inline rich text for chat answers — the language model writes markdown
 * bold (**...**) and clause references (§3.4.4) into follow-up, standards
 * and narration answers, and the bubbles used to render both raw: bold
 * showed as literal asterisks (live failure 2026-12-04: "**M = F_s·z**"
 * on screen), clause refs as plain text. This splits an answer into
 * render segments so the bubble can set bold and serif faces without a
 * markdown library — none is installed, and a full renderer would also
 * reflow lists and headings the brevity prompts never ask for.
 *
 * Narrow by design: only **bold** is rendered. A single `*` is never
 * emphasis here (it is the multiplication sign in formulas), and an
 * unmatched `**` stays literal text instead of eating the rest of the
 * paragraph. Clause refs keep the existing narrow match (§ or §§ +
 * clause number, optional range).
 */

const BOLD_RE = /(\*\*[^*\n]+\*\*)/g;
const CLAUSE_RE =
  /(§{1,2}\s*\d+(?:\.\d+)*(?:\s*(?:–|—|-)\s*\d+(?:\.\d+)*)?)/g;
const CLAUSE_TEST =
  /^§{1,2}\s*\d+(?:\.\d+)*(?:\s*(?:–|—|-)\s*\d+(?:\.\d+)*)?$/;

export type RichSegment = {
  text: string;
  bold: boolean;
  clause: boolean;
};

/** Split answer text into bold / clause / plain segments, in order. */
export function splitRichText(text: string): RichSegment[] {
  const out: RichSegment[] = [];
  const push = (t: string, bold: boolean) => {
    if (!t) return;
    for (const part of t.split(CLAUSE_RE)) {
      if (!part) continue;
      out.push({ text: part, bold, clause: CLAUSE_TEST.test(part) });
    }
  };
  for (const part of text.split(BOLD_RE)) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**")) {
      push(part.slice(2, -2), true);
    } else {
      push(part, false);
    }
  }
  return out;
}
