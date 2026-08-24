import katex from "katex";
import "katex/dist/katex.min.css";

/**
 * Math — renders a LaTeX string to typeset math using KaTeX, server-side.
 *
 * The compute engine emits every formula as LaTeX source (e.g. `\varphi'`,
 * `\tan\alpha`, `\dfrac{\sigma_1+\sigma_3}{2}`). Rendering it here turns those
 * into real civil-engineering symbols (φ′, τ, σ, fractions) instead of showing
 * raw backslash-commands. Because `renderToString` is pure (no DOM), this runs
 * during server rendering and ships zero client JS — the output is static HTML.
 *
 * The LaTeX always originates from our own deterministic engine (never user
 * free-text), and `throwOnError:false` degrades any bad token to visible source
 * rather than crashing — so the dangerouslySetInnerHTML is safe here.
 */
export function Math({
  children,
  display = false,
  className,
}: {
  children: string;
  display?: boolean;
  className?: string;
}) {
  const html = katex.renderToString(children, {
    displayMode: display,
    throwOnError: false,
    output: "htmlAndMathml",
    strict: "ignore",
    trust: false,
  });
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
