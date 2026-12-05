/**
 * Plain-notation engineering formulas → KaTeX.
 *
 * The chat's answers and the method blurbs write formulas the way a
 * teacher writes them on a board — M_Rd, A_sw/s, f_y, x/d, m = β·n·l_x² —
 * and the bubbles used to print them as plain text (live failure
 * 2026-12-04: "M_Rd = 0.87·f_y·A_s·z" on screen as flat text). The
 * engine's worked steps already render their LaTeX through KaTeX; this
 * module is the bridge for the text the engine never touches: it finds
 * formula spans in free text and converts them to LaTeX, so ClauseText
 * can render them as real equations with the same KaTeX component.
 *
 * What it recognises (conservative by design — a false negative leaves
 * plain text, which is the status quo; a false positive would mangle
 * prose, so the rules below err toward not matching):
 *
 * - Symbols: a letter with a subscript (M_Rd, A_s, f_cu, l_x, V_Rd,max,
 *   A_sw/s), a Greek letter (β, γ, φ, θ, ρ, λ), a Unicode subscript or
 *   superscript (N₀, l_x²), a prime (K′, f′_c), or a Greek-prefixed
 *   symbol (φM_n). A bare single Latin letter is NOT a symbol on its
 *   own ("a beam", "I think") — it only counts inside an equation.
 * - Equations: SYMBOL (=|≤|≥|≈) EXPRESSION, where the expression is a
 *   run of numbers, symbols, Greek letters, bare single letters,
 *   operators (· × + − / ( ) √ ^ %), and units (kN·m, mm², MPa).
 *   Chained equals are kept (M_Rd = … = 193.4 kN·m). The scan stops at
 *   the first prose word, so "M_Rd = 193.4 kN·m and the section is
 *   ductile" renders the equation and leaves the rest as text.
 * - $...$ / $$...$$: if the model ever writes LaTeX delimiters, the
 *   content renders as inline / display math (LaTeX passed through,
 *   plain notation converted).
 *
 * Display rule: a formula is a display equation (its own line, in the
 * scrollable box ClauseText renders) when it is a whole line by itself,
 * or when its plain text is longer than INLINE_MAX — a long equation
 * mid-sentence is a key equation, and at phone width it belongs on its
 * own line instead of overflowing the bubble. INLINE_MAX is the phone
 * guard: an inline formula never exceeds it, so inline math always fits
 * a ~390px bubble at text size.
 *
 * Units: a unit token after a number renders as \mathrm{...} (kN·m,
 * mm², MPa) — the number stays math-italic-free and the unit reads as
 * a unit, not as multiplied variables.
 *
 * LaTeX conventions match the engine's own (services/compute): φ is
 * \varphi, ε is \varepsilon, · is \cdot, × is \times. KaTeX runs with
 * throwOnError:false in the Math component, so a bad token degrades to
 * visible source instead of crashing the bubble — and the smoke
 * (formula-display-smoke.mts) renders every fixture through real KaTeX
 * to prove the output parses.
 */

export type FormulaSegment =
  | { kind: "text"; text: string }
  | { kind: "formula"; latex: string; display: boolean };

/** Plain length above which an equation goes on its own line. */
export const INLINE_MAX = 40;

const GREEK: Record<string, string> = {
  α: "\\alpha",
  β: "\\beta",
  γ: "\\gamma",
  δ: "\\delta",
  ε: "\\varepsilon",
  ζ: "\\zeta",
  η: "\\eta",
  θ: "\\theta",
  ι: "\\iota",
  κ: "\\kappa",
  λ: "\\lambda",
  μ: "\\mu",
  ν: "\\nu",
  ξ: "\\xi",
  π: "\\pi",
  ρ: "\\rho",
  σ: "\\sigma",
  τ: "\\tau",
  υ: "\\upsilon",
  φ: "\\varphi",
  χ: "\\chi",
  ψ: "\\psi",
  ω: "\\omega",
  Γ: "\\Gamma",
  Δ: "\\Delta",
  Θ: "\\Theta",
  Λ: "\\Lambda",
  Ξ: "\\Xi",
  Π: "\\Pi",
  Σ: "\\Sigma",
  Φ: "\\Phi",
  Ψ: "\\Psi",
  Ω: "\\Omega",
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
  "⁻": "-",
  "⁺": "+",
};

const SUBSCRIPT_MAP: Record<string, string> = {
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
};

/** Unit stems recognised after a number (longest first when matching). */
const UNIT_STEMS = [
  "kN",
  "MN",
  "MPa",
  "kPa",
  "GPa",
  "mm",
  "cm",
  "km",
  "kg",
  "Pa",
  "N",
  "m",
  "t",
];

/**
 * Long subscripts are whitelisted — a subscript of up to 3 letters
 * (Rd, Ed, sw, cu, ck, sx, sy) is always a symbol, anything longer
 * must be a word the codes actually use, so "f_yield" never becomes
 * f_{yield}. A comma suffix (V_Rd,max, A_s,trans) needs its own
 * whitelist word too.
 */
const LONG_SUBSCRIPTS = new Set([
  "max",
  "min",
  "bal",
  "req",
  "trans",
  "long",
  "span",
  "prov",
  "sup",
  "neg",
  "pos",
  "int",
  "ext",
]);

const MATH_WORDS: Record<string, string> = {
  sqrt: "\\sqrt",
  sin: "\\sin ",
  cos: "\\cos ",
  tan: "\\tan ",
  log: "\\log ",
  min: "\\min ",
  max: "\\max ",
};

const SUB_SUFFIX = "(?:req|trans|long|max|min|sup|span|neg|pos|int|ext|prov)";
const SUB_PART = `[A-Za-z0-9′]+(?:,${SUB_SUFFIX})?`;

/**
 * One engineering symbol in plain notation, matched sticky at a
 * position. Groups: 1 Greek prefix, 2 base letter, 3 Unicode
 * subscript run, 4 prime after base, 5 _subscript, 6 prime after
 * subscript, 7 Unicode superscript run, 8 /denominator. The
 * superscript class includes ² and ³ — they are U+00B2/U+00B3, not
 * in the U+2070 block, so a plain ⁰-⁹ range misses them.
 */
const SYMBOL_RE = new RegExp(
  `([α-ωΑ-Ω])?([A-Za-z])([₀-₉]+)?(['′])?(?:_(${SUB_PART}))?(['′])?([⁰-⁹²³⁺⁻]+)?` +
    `(?:\\/([A-Za-z](?:_${SUB_PART})?))?`,
  "y",
);

type SymbolParts = {
  greek: string | null;
  base: string;
  uniSub: string | null;
  prime: boolean;
  sub: string | null;
  uniSup: string | null;
  den: string | null;
};

/** Match a symbol at `text[i]`; null when the text there is not one. */
function matchSymbol(text: string, i: number): { parts: SymbolParts; end: number } | null {
  // A symbol never starts in the middle of a word.
  if (i > 0 && /[A-Za-z0-9_]/.test(text[i - 1])) return null;
  SYMBOL_RE.lastIndex = i;
  const m = SYMBOL_RE.exec(text);
  if (m && m.index === i) {
    const parts: SymbolParts = {
      greek: m[1] ?? null,
      base: m[2],
      uniSub: m[3] ?? null,
      prime: Boolean(m[4] || m[6]),
      sub: m[5] ?? null,
      uniSup: m[7] ?? null,
      den: m[8] ?? null,
    };
    // A bare single letter is prose, not a symbol — it needs a subscript,
    // a Greek prefix, a prime, a Unicode sub/superscript, or a denominator.
    const hasMark =
      parts.greek !== null ||
      parts.uniSub !== null ||
      parts.prime ||
      parts.sub !== null ||
      parts.uniSup !== null ||
      parts.den !== null;
    if (hasMark) {
      // The subscript must be short or a whitelisted word — "f_yield" is
      // not a symbol. (A comma suffix was already restricted by the regex.)
      if (parts.sub !== null) {
        const head = parts.sub.split(",")[0];
        if (head.length > 3 && !LONG_SUBSCRIPTS.has(head)) return null;
      }
      // The match must end on a word boundary — the token must not run on
      // into more letters (the regex already consumes the full run, so a
      // letter right after the match means the subscript check above let a
      // prose word through).
      if (/[A-Za-z0-9_]/.test(text[i + m[0].length] ?? "")) return null;
      return { parts, end: i + m[0].length };
    }
  }
  // A standalone Greek letter is a symbol on its own (β, θ, ρ) — the
  // regex above needs a Latin base, so it never matches one.
  if (/[α-ωΑ-Ω]/.test(text[i] ?? "")) {
    return {
      parts: {
        greek: text[i],
        base: "",
        uniSub: null,
        prime: false,
        sub: null,
        uniSup: null,
        den: null,
      },
      end: i + 1,
    };
  }
  return null;
}

/** One symbol's parts → LaTeX. */
function symbolToLatex(p: SymbolParts): string {
  let out = "";
  if (p.greek) out += `${GREEK[p.greek] ?? p.greek} `;
  out += p.base;
  if (p.uniSub) {
    out += `_{${[...p.uniSub].map((c) => SUBSCRIPT_MAP[c]).join("")}}`;
  }
  if (p.prime) out += "'";
  if (p.sub) out += `_{${p.sub}}`;
  if (p.uniSup) {
    out += `^{${[...p.uniSup].map((c) => SUPERSCRIPT_MAP[c]).join("")}}`;
  }
  if (p.den) {
    // The denominator is itself a symbol (l_x, V_Rd) or a bare letter
    // (s, d) — never a unit: the regex only allows one letter, so
    // "N/mm²" never becomes one symbol; the N stays the force and
    // mm² stays the unit.
    const denParts = matchSymbol(p.den, 0);
    out += `/${denParts ? symbolToLatex(denParts.parts) : p.den}`;
  }
  return out;
}

const NUMBER_RE = /^(?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+)/;
const GREEK_RE = /^[α-ωΑ-Ω]/;
const WORD_RE = /^[A-Za-z]+/;

type RhsToken =
  | { kind: "number"; text: string }
  | { kind: "symbol"; latex: string }
  | { kind: "greek"; latex: string }
  | { kind: "unit"; text: string }
  | { kind: "word"; latex: string }
  | { kind: "letter"; text: string }
  | { kind: "op"; text: string; latex: string }
  | { kind: "sqrt"; text: string }
  | { kind: "caret"; text: string }
  | { kind: "sup"; text: string }
  | { kind: "sub"; text: string }
  | { kind: "prime"; text: string }
  | { kind: "degree"; text: string }
  | { kind: "lparen"; text: string }
  | { kind: "rparen"; text: string }
  | { kind: "equals"; text: string };

/** Read one equation token at `text[i]` (sticky); null if none.
 * `allowUnit` is false after a letter, a symbol, or an opening
 * bracket — a bare N there is the axial force, not the unit newton.
 * Units only follow a number, another unit, a superscript, or the
 * · / × / operators ("25 N/mm²", "193.4 kN·m"). */
function readRhsToken(text: string, i: number, allowUnit = true): { token: RhsToken; end: number } | null {
  const ch = text[i];
  if (ch === undefined) return null;
  // Numbers first — "1,247.9" is one number, not "1" then prose.
  const num = NUMBER_RE.exec(text.slice(i));
  if (num) return { token: { kind: "number", text: num[0] }, end: i + num[0].length };
  const sym = matchSymbol(text, i);
  if (sym) {
    return { token: { kind: "symbol", latex: symbolToLatex(sym.parts) }, end: sym.end };
  }
  const greek = GREEK_RE.exec(text.slice(i));
  if (greek) {
    return { token: { kind: "greek", latex: GREEK[greek[0]] }, end: i + 1 };
  }
  // Units only after a number or an operator — the caller is already
  // inside an equation, so a unit stem here is a unit, not a word.
  if (allowUnit) {
    for (const stem of UNIT_STEMS) {
      if (text.startsWith(stem, i) && !/[A-Za-z]/.test(text[i + stem.length] ?? "")) {
        return { token: { kind: "unit", text: stem }, end: i + stem.length };
      }
    }
  }
  const word = WORD_RE.exec(text.slice(i));
  if (word && MATH_WORDS[word[0]]) {
    // sqrt behaves like the √ token: it wraps the next token or group.
    if (word[0] === "sqrt") {
      return { token: { kind: "sqrt", text: word[0] }, end: i + word[0].length };
    }
    return { token: { kind: "word", latex: MATH_WORDS[word[0]] }, end: i + word[0].length };
  }
  // A bare single letter (x, z, d, b, n, m) — only when it is not the
  // start of a longer word.
  if (/[A-Za-z]/.test(ch) && !/[A-Za-z]/.test(text[i + 1] ?? "")) {
    return { token: { kind: "letter", text: ch }, end: i + 1 };
  }
  switch (ch) {
    case "·":
      return { token: { kind: "op", text: ch, latex: "\\cdot " }, end: i + 1 };
    case "×":
      return { token: { kind: "op", text: ch, latex: "\\times " }, end: i + 1 };
    case "−":
    case "-":
      return { token: { kind: "op", text: ch, latex: "-" }, end: i + 1 };
    case "+":
      return { token: { kind: "op", text: ch, latex: "+" }, end: i + 1 };
    case "/":
      return { token: { kind: "op", text: ch, latex: "/" }, end: i + 1 };
    case "%":
      return { token: { kind: "op", text: ch, latex: "\\%" }, end: i + 1 };
    case "≤":
      return { token: { kind: "op", text: ch, latex: "\\le " }, end: i + 1 };
    case "≥":
      return { token: { kind: "op", text: ch, latex: "\\ge " }, end: i + 1 };
    case "≈":
      return { token: { kind: "op", text: ch, latex: "\\approx " }, end: i + 1 };
    case "±":
      return { token: { kind: "op", text: ch, latex: "\\pm " }, end: i + 1 };
    case "(":
    case "[":
      return { token: { kind: "lparen", text: ch }, end: i + 1 };
    case ")":
    case "]":
      return { token: { kind: "rparen", text: ch }, end: i + 1 };
    case "√":
      return { token: { kind: "sqrt", text: ch }, end: i + 1 };
    case "^":
      return { token: { kind: "caret", text: ch }, end: i + 1 };
    case "=":
      return { token: { kind: "equals", text: ch }, end: i + 1 };
    case "°":
      return { token: { kind: "degree", text: ch }, end: i + 1 };
    default:
      break;
  }
  if (SUPERSCRIPT_MAP[ch] !== undefined) {
    return { token: { kind: "sup", text: ch }, end: i + 1 };
  }
  if (SUBSCRIPT_MAP[ch] !== undefined) {
    return { token: { kind: "sub", text: ch }, end: i + 1 };
  }
  if (ch === "'" || ch === "′") {
    return { token: { kind: "prime", text: ch }, end: i + 1 };
  }
  return null;
}

/** One token's LaTeX. Command tokens carry a trailing space so a
 * following letter cannot fuse into the command (\beta + n is
 * \beta n, never \betan). */
function tokenToLatex(token: RhsToken): string {
  switch (token.kind) {
    case "number":
    case "letter":
      return token.text;
    case "symbol":
      return token.latex;
    case "greek":
      return `${token.latex} `;
    case "unit":
      return `\\mathrm{${token.text}}`;
    case "word":
    case "op":
      return token.latex;
    case "lparen":
    case "rparen":
      return token.text;
    case "sup":
      return `^{${SUPERSCRIPT_MAP[token.text]}}`;
    case "sub":
      return `_{${SUBSCRIPT_MAP[token.text]}}`;
    case "prime":
      return "'";
    case "degree":
      return "^{\\circ}";
    case "equals":
      return "=";
    case "sqrt":
    case "caret":
      return "";
    default:
      return "";
  }
}

/** Tokens that carry a value — the equation ends at the last one. */
function isValueToken(token: RhsToken): boolean {
  return (
    token.kind === "number" ||
    token.kind === "symbol" ||
    token.kind === "greek" ||
    token.kind === "unit" ||
    token.kind === "letter" ||
    token.kind === "rparen" ||
    token.kind === "sup" ||
    token.kind === "sub" ||
    token.kind === "degree"
  );
}

/** Index of the bracket matching the one at `open`, or null. */
function findMatching(text: string, open: number, stop: number): number | null {
  const openCh = text[open];
  const closeCh = openCh === "(" ? ")" : "]";
  let depth = 0;
  for (let k = open; k < stop; k += 1) {
    if (text[k] === "(" || text[k] === "[") depth += 1;
    if (text[k] === ")" || text[k] === "]") {
      depth -= 1;
      if (depth === 0 && text[k] === closeCh) return k;
    }
  }
  return null;
}

/**
 * Convert a run of equation tokens starting at `start` (up to `stop`)
 * to LaTeX. Stops at the first token that is not part of an equation
 * (a prose word, sentence punctuation, or an unmatched closing
 * bracket). Returns the LaTeX, the position just after the last value
 * token, and whether any value was seen.
 */
function convertRhs(
  text: string,
  start: number,
  stop: number,
): { latex: string; end: number; sawValue: boolean } {
  const parts: string[] = [];
  let depth = 0;
  let lastValueEnd = start;
  let sawValue = false;
  let k = start;
  // A unit only counts after a number, another unit, a superscript,
  // or the · / × / operators — never after a letter, a symbol, or "(".
  let allowUnit = false;
  const unitAfter = (token: RhsToken): boolean =>
    token.kind === "number" ||
    token.kind === "unit" ||
    token.kind === "sup" ||
    (token.kind === "op" && (token.text === "·" || token.text === "×" || token.text === "/"));
  while (k < stop) {
    while (text[k] === " ") k += 1;
    if (k >= stop) break;
    // A chained equals joins the next expression ("… = 193.4 kN·m").
    if (text[k] === "=") {
      let peek = k + 1;
      while (text[peek] === " ") peek += 1;
      if (peek < stop && readRhsToken(text, peek) !== null) {
        parts.push(" = ");
        k = peek;
        continue;
      }
      break;
    }
    const read = readRhsToken(text, k, allowUnit);
    if (read === null || read.end > stop) break;
    const { token } = read;
    // A closing bracket with nothing open ends the equation.
    if (token.kind === "rparen" && depth === 0) break;
    if (token.kind === "sqrt" || token.kind === "caret") {
      // √ / ^ apply to the next token, or to a whole bracketed group.
      const wrapper = token.kind;
      let nk = read.end;
      while (text[nk] === " ") nk += 1;
      if (nk < stop && (text[nk] === "(" || text[nk] === "[")) {
        const close = findMatching(text, nk, stop);
        if (close !== null) {
          const inner = convertRhs(text, nk + 1, close);
          parts.push(wrapper === "sqrt" ? `\\sqrt{${inner.latex}}` : `^{${inner.latex}}`);
          if (inner.sawValue) sawValue = true;
          lastValueEnd = close + 1;
          k = close + 1;
          allowUnit = false;
          continue;
        }
      }
      const next = nk < stop ? readRhsToken(text, nk, false) : null;
      if (next === null) break;
      const innerLatex = tokenToLatex(next.token);
      parts.push(wrapper === "sqrt" ? `\\sqrt{${innerLatex}}` : `^{${innerLatex}}`);
      if (isValueToken(next.token)) {
        sawValue = true;
        lastValueEnd = next.end;
      }
      k = next.end;
      allowUnit = unitAfter(next.token);
      continue;
    }
    parts.push(tokenToLatex(token));
    if (token.kind === "lparen") depth += 1;
    if (token.kind === "rparen") depth -= 1;
    if (isValueToken(token)) {
      sawValue = true;
      lastValueEnd = read.end;
    }
    allowUnit = unitAfter(token);
    k = read.end;
  }
  return { latex: parts.join("").replace(/\s+$/, ""), end: lastValueEnd, sawValue };
}

/**
 * Scan an equation starting at `i` (the LHS). Returns the plain span
 * and its LaTeX, or null when the text there is not an equation.
 */
function matchEquation(text: string, i: number): { latex: string; end: number } | null {
  // LHS: a symbol, or a bare single letter (z, K, M, x) with an
  // optional prime — "z = 351.9 mm" is an equation, "a beam" is not.
  let lhsLatex: string | null = null;
  let j = i;
  const sym = matchSymbol(text, i);
  if (sym) {
    lhsLatex = symbolToLatex(sym.parts);
    j = sym.end;
  } else if (/[A-Za-zα-ωΑ-Ω]/.test(text[i] ?? "")) {
    const ch = text[i];
    lhsLatex = GREEK[ch] ?? ch;
    j = i + 1;
    if (text[j] === "'" || text[j] === "′") {
      lhsLatex += "'";
      j += 1;
    }
    // A bare letter is only an LHS when it is not the start of a word.
    if (/[A-Za-z]/.test(text[j] ?? "")) return null;
  }
  if (lhsLatex === null) return null;
  while (text[j] === " ") j += 1;
  const op = text[j];
  const opLatex =
    op === "="
      ? "= "
      : op === "≤"
        ? "\\le "
        : op === "≥"
          ? "\\ge "
          : op === "≈"
            ? "\\approx "
            : null;
  if (opLatex === null) return null;
  j += 1;

  // RHS: a run of equation tokens. Stops at the first prose word or
  // sentence punctuation — "…kN·m and the section is ductile" ends
  // after kN·m.
  const rhs = convertRhs(text, j, text.length);
  if (!rhs.sawValue) return null;
  return { latex: `${lhsLatex} ${opLatex}${rhs.latex}`, end: rhs.end };
}

/** Does `$...$` content look like maths rather than prose? */
function looksLikeMath(content: string): boolean {
  return (
    content.includes("\\") ||
    content.includes("{") ||
    content.includes("=") ||
    content.includes("_") ||
    content.includes("^") ||
    /[α-ωΑ-Ω]/.test(content) ||
    /[₀-₉⁰-⁹]/.test(content)
  );
}

/**
 * Convert a whole plain-notation string to LaTeX when it is exactly
 * one symbol or equation; null otherwise (the caller leaves the text
 * alone). Used for $...$ contents.
 */
export function toLatex(plain: string): string | null {
  const trimmed = plain.trim();
  if (!trimmed) return null;
  if (trimmed.includes("\\") || trimmed.includes("{")) return trimmed;
  const eq = matchEquation(trimmed, 0);
  if (eq && eq.end === trimmed.length) return eq.latex;
  const sym = matchSymbol(trimmed, 0);
  if (sym && sym.end === trimmed.length) return symbolToLatex(sym.parts);
  return null;
}

/** Is the whole trimmed line exactly one equation? */
export function isDisplayEquation(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  const eq = matchEquation(trimmed, 0);
  return eq !== null && eq.end === trimmed.length;
}

/**
 * Split free text into plain and formula segments, in order. A
 * formula segment carries its LaTeX and whether it is a display
 * equation (whole-line or longer than INLINE_MAX).
 */
export function tokenizeFormulas(text: string): FormulaSegment[] {
  const out: FormulaSegment[] = [];
  let buf = "";
  const flush = () => {
    if (buf) {
      out.push({ kind: "text", text: buf });
      buf = "";
    }
  };
  let i = 0;
  while (i < text.length) {
    // $...$ / $$...$$ — LaTeX passes through, plain notation converts.
    if (text[i] === "$") {
      const display = text.startsWith("$$", i);
      const close = display ? "$$" : "$";
      const start = i + close.length;
      const end = text.indexOf(close, start);
      if (end > start) {
        const content = text.slice(start, end);
        if (!content.includes("\n") && looksLikeMath(content)) {
          const latex = toLatex(content) ?? content;
          flush();
          out.push({ kind: "formula", latex, display });
          i = end + close.length;
          continue;
        }
      }
    }
    const eq = matchEquation(text, i);
    if (eq) {
      flush();
      const plain = text.slice(i, eq.end);
      out.push({ kind: "formula", latex: eq.latex, display: plain.length > INLINE_MAX });
      i = eq.end;
      continue;
    }
    const sym = matchSymbol(text, i);
    if (sym) {
      flush();
      out.push({ kind: "formula", latex: symbolToLatex(sym.parts), display: false });
      i = sym.end;
      continue;
    }
    buf += text[i];
    i += 1;
  }
  flush();
  return out;
}
