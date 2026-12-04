/**
 * ClauseText — plain text with clause references (§3.4.5, §§6.4–6.5) set in a
 * serif face (Georgia, the mock's formula face) so the section sign reads as
 * a clean, recognisable § instead of the smudge the UI font (Inter) makes of
 * it at phone sizes (user, 2026-12-04).
 *
 * Only the clause reference changes face — the rest of the text renders
 * exactly as before, in the UI font. The match is deliberately narrow:
 * § (or §§ for a range of clauses) followed by the clause number, with an
 * optional "–" range. Nothing else is touched, and no symbol is invented:
 * the text keeps the engine's own clause reference, only its rendering
 * improves.
 */
const CLAUSE_RE = /(§{1,2}\s*\d+(?:\.\d+)*(?:\s*(?:–|—|-)\s*\d+(?:\.\d+)*)?)/g;

const SERIF = "Georgia, 'Times New Roman', serif";

export function ClauseText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const parts = text.split(CLAUSE_RE);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.startsWith("§") ? (
          <span key={i} style={{ fontFamily: SERIF }}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}
