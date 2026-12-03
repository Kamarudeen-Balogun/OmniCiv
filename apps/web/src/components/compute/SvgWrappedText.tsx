/**
 * SvgWrappedText — word-wrap for SVG text that must stay inside its viewBox.
 *
 * The diagrams batch drew long footer/note lines as single centred `<text>`
 * elements; at phone width the SVG scales down but the text is clipped by the
 * viewBox, so both ends of the line were cut off (live check 2026-12-03:
 * strip-footing footer, settlement footer, pump footers, and the same pattern
 * in ~70 figures). This module is the shared fix: wrap the line to fit the
 * available width and grow the viewBox height for the extra lines, so the
 * text stays readable and the export (which serialises the SVG) keeps it.
 *
 * Width model — the same one the caption-overflow audit uses, so "the audit
 * shows 0" is a true statement about the model: JetBrains Mono advances
 * exactly 0.6em per glyph; proportional (system sans) text uses the
 * conservative 0.52em average. Callers pass a maxWidth a few units inside
 * the viewBox edge, which absorbs the sans estimate's error.
 */

const MONO = "JetBrains Mono, monospace";

/** Width of `text` in viewBox units at `size`. */
export function svgTextWidth(text: string, size: number, mono = true): number {
  const per = (mono ? 0.6 : 0.52) * size;
  let w = 0;
  for (const _ch of text) w += per;
  return w;
}

/**
 * Greedy word-wrap of `text` to lines no wider than `maxWidth` (viewBox
 * units). A single word longer than `maxWidth` is hard-split by characters
 * so the result always fits. Returns at least one line; a line that already
 * fits comes back unchanged.
 */
export function wrapSvgText(text: string, maxWidth: number, size: number, mono = true): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const trial = cur ? `${cur} ${word}` : word;
    if (svgTextWidth(trial, size, mono) <= maxWidth) {
      cur = trial;
      continue;
    }
    if (cur) lines.push(cur);
    let rest = word;
    while (svgTextWidth(rest, size, mono) > maxWidth) {
      let cut = 0;
      while (cut < rest.length && svgTextWidth(rest.slice(0, cut + 1), size, mono) <= maxWidth) cut++;
      const take = Math.max(1, cut);
      lines.push(rest.slice(0, take));
      rest = rest.slice(take);
    }
    cur = rest;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

/** Extra viewBox height a wrapped block needs over a single line. */
export function wrappedExtraHeight(lines: string[], lineHeight: number): number {
  return Math.max(0, lines.length - 1) * lineHeight;
}

/**
 * Render pre-wrapped `lines` as one `<text>` (one `<tspan>` per line, each
 * re-anchored at `x`). `y` is the baseline of the FIRST line when
 * `grow="down"` (titles and notes, which flow down into free space) and of
 * the LAST line when `grow="up"` (footer lines, which grow up from the
 * bottom of the figure — the parent grows the viewBox height by
 * `wrappedExtraHeight(lines, lineHeight)` so the first line stays inside).
 * Callers compute `lines` with `wrapSvgText` so the line count is known
 * before the `<svg>` renders and the height can be adjusted.
 */
export function SvgWrappedText({
  lines,
  x,
  y,
  size,
  anchor = "middle",
  fill = "var(--text-muted)",
  mono = true,
  lineHeight,
  grow = "down",
}: {
  lines: string[];
  x: number;
  y: number;
  size: number;
  anchor?: "start" | "middle" | "end";
  fill?: string;
  mono?: boolean;
  lineHeight?: number;
  grow?: "up" | "down";
}) {
  const lh = lineHeight ?? size + 4;
  const firstY = grow === "up" ? y - (lines.length - 1) * lh : y;
  return (
    <text
      x={x}
      y={firstY}
      textAnchor={anchor}
      fill={fill}
      style={{ fontSize: size, fontFamily: mono ? MONO : undefined }}
    >
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : lh}>
          {line}
        </tspan>
      ))}
    </text>
  );
}
