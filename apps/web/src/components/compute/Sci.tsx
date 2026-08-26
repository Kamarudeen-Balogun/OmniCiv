import { Fragment, type ReactNode } from "react";

/**
 * Sci — render a compact engineering symbol with proper sub/superscripts in the
 * web UI. The worked steps and nomenclature are typeset by KaTeX (<Math>), but
 * the headline result chips and figure captions carry short symbols that are
 * mostly Unicode already (φ′, D₁₀, Cᵤ) with a few using an underscore/caret
 * shorthand (φ_cu, w_L, M_Rd, ρ_d,max, x^2). This turns "base_sub" / "base^sup"
 * into real <sub>/<sup> so nothing shows a literal underscore, and passes plain
 * Unicode straight through. Deliberately tiny — it is not a LaTeX renderer.
 */
export function Sci({ children, className }: { children: string; className?: string }) {
  return <span className={className}>{parse(children)}</span>;
}

function parse(input: string): ReactNode[] {
  const out: ReactNode[] = [];
  let buf = "";
  let i = 0;
  const flush = () => {
    if (buf) {
      out.push(<Fragment key={out.length}>{buf}</Fragment>);
      buf = "";
    }
  };
  // A script run is either a {group} or a run of letters/digits (with interior
  // commas, e.g. "d,max"); otherwise just the single next character.
  const readRun = (start: number): [string, number] => {
    if (input[start] === "{") {
      const close = input.indexOf("}", start);
      if (close !== -1) return [input.slice(start + 1, close), close + 1];
    }
    const m = /^[A-Za-z0-9](?:[A-Za-z0-9,]*[A-Za-z0-9])?/.exec(input.slice(start));
    if (m) return [m[0], start + m[0].length];
    return [input[start] ?? "", start + 1];
  };

  while (i < input.length) {
    const ch = input[i];
    if (ch === "_") {
      flush();
      const [body, next] = readRun(i + 1);
      out.push(<sub key={out.length}>{body}</sub>);
      i = next;
    } else if (ch === "^") {
      flush();
      const [body, next] = readRun(i + 1);
      out.push(<sup key={out.length}>{body}</sup>);
      i = next;
    } else {
      buf += ch;
      i++;
    }
  }
  flush();
  return out.length ? out : [input];
}
