/**
 * sci-format — convert the compute engine's LaTeX-ish notation into clean,
 * selectable HTML for the report document (PDF + Word).
 *
 * The web UI typesets these with KaTeX, but a Word `.doc` and a print-to-PDF
 * window can't run KaTeX, and dumping the raw source ("\dfrac{\pi D_0^2}{4}",
 * "\varphi'") shows the reader backslash commands instead of maths. This turns
 * the small, controlled vocabulary the engine actually emits — Greek letters,
 * sub/superscripts, fractions, a handful of operators and spacing macros — into
 * Unicode + <sub>/<sup> HTML that renders identically in a browser print view
 * and in Word, and stays selectable and copyable (unlike a rasterised image).
 *
 * Scope is deliberate: it recognises exactly the constructs FORMULA_LATEX and
 * the module examples produce. Anything unknown degrades gracefully (the
 * backslash is dropped, the name kept) rather than throwing or leaking a macro.
 */

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", Gamma: "Γ", delta: "δ", Delta: "Δ",
  epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", Theta: "Θ",
  vartheta: "ϑ", iota: "ι", kappa: "κ", lambda: "λ", Lambda: "Λ", mu: "μ",
  nu: "ν", xi: "ξ", Xi: "Ξ", pi: "π", Pi: "Π", rho: "ρ", varrho: "ϱ",
  sigma: "σ", Sigma: "Σ", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ",
  Phi: "Φ", chi: "χ", psi: "ψ", Psi: "Ψ", omega: "ω", Omega: "Ω",
};

const OPS: Record<string, string> = {
  times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", ast: "∗",
  le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠",
  approx: "≈", equiv: "≡", sim: "∼", simeq: "≃", propto: "∝",
  langle: "⟨", rangle: "⟩", lvert: "|", rvert: "|", vert: "|",
  sum: "∑", prod: "∏", int: "∫", sqrt: "√",
  infty: "∞", partial: "∂", nabla: "∇", circ: "∘", degree: "°",
  leftarrow: "←", rightarrow: "→", Rightarrow: "⇒", to: "→",
  cdots: "⋯", ldots: "…", dots: "…", prime: "′",
};

const esc = (v: unknown): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Read a balanced {...} group; `open` is the index of the opening brace. */
function readGroup(s: string, open: number): { body: string; end: number } | null {
  if (s[open] !== "{") return null;
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}") {
      depth--;
      if (depth === 0) return { body: s.slice(open + 1, i), end: i + 1 };
    }
  }
  return null;
}

const stripTags = (s: string) => s.replace(/<\/?su[bp]>/g, "");

/** Does a fraction part need parentheses to read unambiguously inline (a/b)? */
function needsParens(part: string, isDenominator: boolean): boolean {
  const t = stripTags(part).trim();
  if (!t) return false;
  return isDenominator ? /[\s+\-±·×*/]/.test(t) : /[+\-±=]/.test(t);
}

/**
 * Accents: \bar{x} → x̄, \bar{\lambda} → λ̄, \hat\tau → τ̂, \tilde{x} → x̃.
 * Without this the generic \command fallback kept the bare name, so the mean
 * showed up as the literal "barx" in the print/PDF view. The combining mark
 * is attached to each base character (a single character in practice).
 */
const ACCENT_MARKS: Record<string, string> = {
  bar: "\u0304",
  hat: "\u0302",
  tilde: "\u0303",
  dot: "\u0307",
  vec: "\u20d7",
};

function convertAccents(s: string): string {
  return s.replace(
    /\\(bar|hat|tilde|dot|vec)\s*(?:\{([^{}]*)\}|\\([A-Za-z]+)|([A-Za-z]))/g,
    (_, name: string, braced?: string, cmd?: string, ch?: string) => {
      const mark = ACCENT_MARKS[name] ?? "";
      let base = "";
      if (braced !== undefined) {
        // Body may itself be a command, e.g. \bar{\lambda}.
        const m = braced.match(/^\\([A-Za-z]+)$/);
        base = m ? (GREEK[m[1]] ?? OPS[m[1]] ?? m[1]) : braced;
      } else if (cmd !== undefined) {
        base = GREEK[cmd] ?? OPS[cmd] ?? cmd;
      } else {
        base = ch ?? "";
      }
      return [...base].map((c) => c + mark).join("");
    },
  );
}

/** \dfrac/\frac/\tfrac{num}{den} → "num/den" (leftmost-first, brace-aware). */
function convertFractions(s: string): string {
  const cmd = /\\(?:d|t)?frac\s*\{/;
  let guard = 0;
  while (guard++ < 100) {
    const m = s.match(cmd);
    if (!m || m.index === undefined) break;
    const braceStart = m.index + m[0].length - 1;
    const num = readGroup(s, braceStart);
    if (!num) break;
    const den = readGroup(s, num.end);
    if (!den) break;
    const n = needsParens(num.body, false) ? `(${num.body})` : num.body;
    const d = needsParens(den.body, true) ? `(${den.body})` : den.body;
    s = s.slice(0, m.index) + n + "/" + d + s.slice(den.end);
  }
  return s;
}

/** Unicode sub/superscript maps for the plain-text renderer (branded PDFs
 *  can't use the HTML <sub>/<sup> tags latexToHtml emits). Characters with no
 *  Unicode sub/superscript keep their plain form — "M_Rd" still reads fine. */
const SUB_MAP: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
  "+": "₊", "-": "₋", "=": "₌", "(": "₍", ")": "₎",
  a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ",
  r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ",
};
const SUP_MAP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾",
  a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ", h: "ʰ", i: "ⁱ", j: "ʲ", k: "ᵏ",
  l: "ˡ", m: "ᵐ", n: "ⁿ", o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ", w: "ʷ",
  x: "ˣ", y: "ʸ", z: "ᶻ",
};
const toSub = (s: string): string => [...s].map((c) => SUB_MAP[c] ?? c).join("");
const toSup = (s: string): string => [...s].map((c) => SUP_MAP[c] ?? c).join("");

function render(escaped: string, plain = false): string {
  let s = escaped;

  // Fractions and roots first (they own their braces).
  s = convertFractions(s);
  s = s.replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, (_, n, a) => `${n}√(${a})`);
  s = s.replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, a) => `√(${a})`);

  // Text/roman wrappers → their content verbatim.
  s = s.replace(
    /\\(?:text|textrm|textbf|textit|textsf|mathrm|mathit|mathbf|mathsf|operatorname)\s*\{([^{}]*)\}/g,
    "$1",
  );

  // Degrees written as a superscript circle.
  s = s.replace(/\^\s*\{?\s*\\circ\s*\}?/g, "°");

  // Spacing macros → a space (or none).
  s = s.replace(/\\(?:quad|qquad)/g, "  ");
  s = s.replace(/\\[,;:!> ]/g, " ");
  // Sizing / delimiter macros that carry no glyph of their own.
  s = s.replace(/\\(?:left|right|big|Big|bigg|Bigg|bigl|bigr|Bigl|Bigr|mathopen|mathclose)\b/g, "");
  s = s.replace(/\\(?:displaystyle|textstyle|scriptstyle|limits|nolimits)\b/g, "");
  // Literal-escaped punctuation.
  s = s.replace(/\\([%#&_$])/g, "$1");

  // Sub/superscripts — braced groups first, then a single following token.
  // Plain-text mode maps them to Unicode sub/superscript characters; HTML
  // mode wraps them in <sub>/<sup> as before.
  const sub = (a: string): string => (plain ? toSub(a) : `<sub>${a}</sub>`);
  const sup = (a: string): string => (plain ? toSup(a) : `<sup>${a}</sup>`);
  s = s.replace(/_\{([^{}]*)\}/g, (_, a) => sub(a));
  s = s.replace(/\^\{([^{}]*)\}/g, (_, a) => sup(a));
  s = s.replace(/_([A-Za-z0-9](?:[A-Za-z0-9,]*[A-Za-z0-9])?)/g, (_, a) => sub(a));
  s = s.replace(/\^([A-Za-z0-9])/g, (_, a) => sup(a));

  // Accents (\bar, \hat, …) before the generic fallback, which would
  // otherwise keep the bare command name ("barx").
  s = convertAccents(s);

  // Any remaining \command → Greek, operator, or (unknown) the bare name.
  s = s.replace(/\\([A-Za-z]+)/g, (_, name) => GREEK[name] ?? OPS[name] ?? name);

  // Leftover braces / backslashes / primes, then tidy whitespace.
  s = s.replace(/[{}]/g, "");
  s = s.replace(/\\/g, "");
  s = s.replace(/'/g, "′");
  s = s.replace(/[ \t]{2,}/g, " ").trim();
  return s;
}

/**
 * Convert one LaTeX-ish symbol or expression to selectable HTML. Escapes the
 * source first, so the only markup in the result is the <sub>/<sup> tags this
 * function itself introduces — safe to inject into the report HTML.
 */
export function latexToHtml(src: unknown): string {
  if (src == null || src === "") return "";
  return render(esc(String(src)));
}

/**
 * Plain-text twin of latexToHtml — same vocabulary (Greek, operators,
 * fractions, accents), but sub/superscripts become Unicode characters and no
 * HTML is emitted. For contexts that render raw text, such as the branded
 * pdfme report PDF, where <sub>/<sup> tags would print literally.
 */
export function latexToText(src: unknown): string {
  if (src == null || src === "") return "";
  return render(esc(String(src)), true);
}
