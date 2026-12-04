import { splitRichText } from "@/lib/orchestrator/rich-text";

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
 */
const SERIF = "Georgia, 'Times New Roman', serif";

export function ClauseText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const segments = splitRichText(text);
  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.bold && seg.clause) {
          return (
            <strong key={i}>
              <span style={{ fontFamily: SERIF }}>{seg.text}</span>
            </strong>
          );
        }
        if (seg.bold) {
          return <strong key={i}>{seg.text}</strong>;
        }
        if (seg.clause) {
          return (
            <span key={i} style={{ fontFamily: SERIF }}>
              {seg.text}
            </span>
          );
        }
        return seg.text;
      })}
    </span>
  );
}
