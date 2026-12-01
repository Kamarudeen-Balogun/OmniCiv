"""Live Excel formulas from the engine's worked calculation.

The static export writes values; this module turns a step's expression
into a real Excel formula so the workbook recalculates when the inputs
change. Two expression languages, one contract — translate exactly or
refuse (return None), never guess:

- LaTeX subset (built-in modules): \\frac/\\dfrac/\\tfrac, powers,
  \\sqrt, \\log_{10}, \\ln, \\sin/\\cos/\\tan/\\exp, \\max/\\min over
  explicit arguments, Greek letters, subscripts, implicit multiplication
  (``K\\,L`` and ``2\\,y`` mean K·L and 2·y). Refused: \\sum, \\int,
  \\max_x, \\text, implications, multiple equations in one step, and any
  name not in the symbol table.
- Python subset (custom.formula steps): the same whitelist as the engine
  evaluator — numbers, defined names, + - * / % **, comparisons, and
  sqrt/log/log10/exp/sin/cos/tan/asin/acos/atan/abs/min/max/ceil/floor.

Names resolve against a caller-supplied symbol table (normalised name →
Excel cell reference, e.g. ``Inputs!$B$2`` or ``$C$5``). Symbols are
normalised identically on both sides: ``M_{max}`` → ``M_max``,
``\\lambda`` → ``lambda``, ``w_1`` → ``w_1``. A superscript marker is
kept (``M^{+}_{max}`` → ``M+_max``) so two variants of a symbol are never
conflated.
"""
from __future__ import annotations

import ast
import math
import re

# Commands that end a step's translatability on sight — a sum over rows,
# a maximum over a range, prose, or an implication cannot be a single
# cell formula.
_REFUSED_COMMANDS = (
    "\\sum", "\\int", "\\prod", "\\lim", "\\text", "\\Rightarrow",
    "\\rightarrow", "\\ge", "\\geq", "\\le", "\\leq", "\\ne", "\\neq",
    "\\approx", "\\pm", "\\mp", "\\propto", "\\infty", "\\partial",
    "\\nabla", "\\langle", "\\rangle", "\\quad", "\\qquad", "\\\\",
)

_GREEK = {
    "alpha", "beta", "gamma", "delta", "epsilon", "varepsilon", "zeta",
    "eta", "theta", "vartheta", "iota", "kappa", "lambda", "mu", "nu",
    "xi", "pi", "rho", "varrho", "sigma", "tau", "upsilon", "phi",
    "varphi", "chi", "psi", "omega", "Gamma", "Delta", "Theta", "Lambda",
    "Xi", "Pi", "Sigma", "Phi", "Psi", "Omega",
}

_LATEX_FUNCS = {
    "sqrt": "SQRT",
    "log": None,  # bare \log is ambiguous — only \log_{10} / \log_{e}
    "ln": "LN",
    "sin": "SIN",
    "cos": "COS",
    "tan": "TAN",
    "exp": "EXP",
    "max": "MAX",
    "min": "MIN",
}

_PY_FUNCS = {
    "sqrt": "SQRT",
    "log": "LN",
    "log10": "LOG10",
    "exp": "EXP",
    "sin": "SIN",
    "cos": "COS",
    "tan": "TAN",
    "asin": "ASIN",
    "acos": "ACOS",
    "atan": "ATAN",
    "abs": "ABS",
    "min": "MIN",
    "max": "MAX",
    "ceil": "CEILING.MATH",
    "floor": "FLOOR.MATH",
}


class Untranslatable(ValueError):
    """The expression cannot be proven into an Excel formula."""


def normalize_symbol(sym: str) -> str:
    """One canonical name for a symbol, on both sides of the lookup."""
    s = sym.replace("\\left", "").replace("\\right", "")
    s = re.sub(r"\\([A-Za-z]+)", lambda m: m.group(1), s)
    s = s.replace("{", "").replace("}", "")
    s = re.sub(r"\s+", "", s)
    return s


def split_lhs_rhs(expression: str) -> tuple[str, str] | None:
    """Split ``LHS = RHS`` on the first top-level ``=``; None when the
    step is not a single assignment (no ``=``, or more than one)."""
    depth_brace = 0
    depth_paren = 0
    first = -1
    for i, ch in enumerate(expression):
        if ch == "{":
            depth_brace += 1
        elif ch == "}":
            depth_brace -= 1
        elif ch == "(":
            depth_paren += 1
        elif ch == ")":
            depth_paren -= 1
        elif ch == "=" and depth_brace == 0 and depth_paren == 0:
            if first < 0:
                first = i
            else:
                return None
    if first < 0:
        return None
    return expression[:first].strip(), expression[first + 1:].strip()


# ── LaTeX subset ──────────────────────────────────────────────────────

class _LatexParser:
    def __init__(self, text: str, symbols: dict[str, str], used: set[str] | None = None):
        self.s = text
        self.i = 0
        self.symbols = symbols
        self.used = used

    def _peek(self) -> str:
        return self.s[self.i] if self.i < len(self.s) else ""

    def _skip_space(self) -> None:
        while self.i < len(self.s) and self.s[self.i].isspace():
            self.i += 1

    def parse(self) -> str:
        out = self._expr()
        self._skip_space()
        if self.i != len(self.s):
            raise Untranslatable(f"unexpected trailing text: {self.s[self.i:]!r}")
        return out

    def _expr(self) -> str:
        out = self._term()
        while True:
            self._skip_space()
            if self._peek() in ("+", "-"):
                op = self.s[self.i]
                self.i += 1
                out = f"({out}{op}{self._term()})"
            else:
                return out

    def _term(self) -> str:
        out = self._factor()
        while True:
            save = self.i
            self._skip_space()
            ch = self._peek()
            if ch in ("*", "/"):
                self.i += 1
                out = f"({out}{ch}{self._factor()})"
            elif ch in ("\\",):
                # A command starting a factor: \cdot / \times / \div are
                # explicit operators; anything else is implicit multiplication
                # only when it can start a factor (\sqrt, \frac, \pi, ...).
                m = re.match(r"\\(cdot|times|div)\b", self.s[self.i:])
                if m:
                    self.i += len(m.group(0))
                    out = f"({out}*{self._factor()})" if m.group(1) != "div" else f"({out}/{self._factor()})"
                elif self._factor_start():
                    out = f"({out}*{self._factor()})"
                else:
                    self.i = save
                    return out
            elif self._factor_start():
                out = f"({out}*{self._factor()})"
            else:
                self.i = save
                return out

    def _factor_start(self) -> bool:
        ch = self._peek()
        if ch.isdigit() or ch == ".":
            return True
        if ch.isalpha() or ch == "_":
            return True
        if ch == "(":
            return True
        if ch == "\\":
            return not re.match(r"\\(cdot|times|div)\b", self.s[self.i:])
        return False

    def _factor(self) -> str:
        self._skip_space()
        if self._peek() == "-":
            self.i += 1
            return f"(-{self._factor()})"
        if self._peek() == "+":
            self.i += 1
            return self._factor()
        return self._power()

    def _power(self) -> str:
        base = self._atom()
        self._skip_space()
        if self._peek() == "^":
            self.i += 1
            self._skip_space()
            if self._peek() == "{":
                exp = self._braced_expr()
            else:
                exp = self._atom()
            return f"({base}^({exp}))"
        return base

    def _braced_raw(self) -> str:
        """Consume "{...}" (balanced) and return the raw inside, unparsed."""
        assert self.s[self.i] == "{"
        depth = 0
        start = self.i
        while self.i < len(self.s):
            ch = self.s[self.i]
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    inner = self.s[start + 1:self.i]
                    self.i += 1
                    return inner
            self.i += 1
        raise Untranslatable("unbalanced braces")

    def _braced_expr(self) -> str:
        # Consume "{...}" (balanced) and parse the inside as an expression.
        assert self.s[self.i] == "{"
        depth = 0
        start = self.i
        while self.i < len(self.s):
            ch = self.s[self.i]
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    inner = self.s[start + 1:self.i]
                    self.i += 1
                    sub = _LatexParser(inner, self.symbols)
                    return sub.parse()
            self.i += 1
        raise Untranslatable("unbalanced braces")

    def _atom(self) -> str:
        self._skip_space()
        ch = self._peek()
        if ch == "(":
            self.i += 1
            out = self._expr()
            self._skip_space()
            if self._peek() != ")":
                raise Untranslatable("unbalanced parentheses")
            self.i += 1
            return f"({out})"
        if ch.isdigit() or ch == ".":
            m = re.match(r"\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+", self.s[self.i:])
            if not m:
                raise Untranslatable(f"bad number at {self.s[self.i:]!r}")
            self.i += len(m.group(0))
            return m.group(0)
        if ch == "\\":
            return self._command()
        if ch.isalpha() or ch == "_":
            return self._name()
        raise Untranslatable(f"unexpected character {ch!r}")

    def _read_symbol(self, pos: int, single_letter: bool) -> tuple[str, int] | None:
        """Read a symbol starting at pos: a letter run (or a Greek command
        like ``\\lambda``) plus its subscript groups (``M_{max}``, ``w_1``,
        ``M^{+}_{max}``). With ``single_letter`` only the first letter and
        its groups are read. Returns (raw text, end index) or None when
        malformed."""
        i = pos
        if single_letter:
            if i >= len(self.s) or not self.s[i].isalpha():
                return None
            i += 1
        elif i < len(self.s) and self.s[i] == "\\":
            m = re.match(r"\\([A-Za-z]+)", self.s[i:])
            if not m:
                return None
            i += len(m.group(0))
        else:
            # Letters/digits only — a following ``_`` belongs to the marker
            # loop below, so ``_{...}`` attaches (``M_{max}``); eating the
            # ``_`` here would strand the braces.
            while i < len(self.s) and self.s[i].isalnum():
                i += 1
        while i < len(self.s) and self.s[i] in ("_", "^"):
            mark = self.s[i]
            if mark == "^" and self.s[i + 1:i + 3] not in ("{+", "{-"):
                break
            i += 1
            if i < len(self.s) and self.s[i] == "{":
                depth = 0
                j = i
                while j < len(self.s):
                    if self.s[j] == "{":
                        depth += 1
                    elif self.s[j] == "}":
                        depth -= 1
                        if depth == 0:
                            break
                    j += 1
                if depth != 0:
                    return None
                i = j + 1
            elif i < len(self.s) and (self.s[i].isalnum() or self.s[i] in ("+", "-")):
                i += 1
            else:
                return None
        if i == pos:
            return None
        return self.s[pos:i], i

    def _name(self) -> str:
        # Longest match first (``Re`` is one symbol when the table holds
        # it); otherwise a single letter, so juxtaposition reads as
        # multiplication (``zy`` is z·y, ``2y`` is 2·y). A superscript
        # marker belongs to the symbol only when it is a sign
        # (``M^{+}_{max}``); anything else after ^ is the power operator
        # and is left for _power (``R^{2/3}``, ``x^2``).
        for single in (False, True):
            read = self._read_symbol(self.i, single)
            if read is None:
                continue
            raw, end = read
            norm = normalize_symbol(raw)
            if norm in self.symbols:
                if self.used is not None:
                    self.used.add(norm)
                self.i = end
                return self.symbols[norm]
        raise Untranslatable(f"unknown name at {self.s[self.i:]!r}")

    def _command(self) -> str:
        m = re.match(r"\\([A-Za-z]+)", self.s[self.i:])
        if not m:
            raise Untranslatable(f"bad command at {self.s[self.i:]!r}")
        cmd = m.group(1)
        self.i += len(m.group(0))
        if cmd == "pi":
            return "PI()"
        if cmd in _GREEK:
            norm = cmd
            if norm not in self.symbols:
                raise Untranslatable(f"unknown name {norm!r}")
            if self.used is not None:
                self.used.add(norm)
            return self.symbols[norm]
        if cmd in ("frac", "dfrac", "tfrac"):
            self._skip_space()
            num = self._braced_expr()
            self._skip_space()
            den = self._braced_expr()
            return f"(({num})/({den}))"
        if cmd == "sqrt":
            self._skip_space()
            if self._peek() == "[":
                # \sqrt[n]{x} → x^(1/n)
                depth = 0
                start = self.i
                while self.i < len(self.s):
                    if self.s[self.i] == "[":
                        depth += 1
                    elif self.s[self.i] == "]":
                        depth -= 1
                        if depth == 0:
                            break
                    self.i += 1
                if depth != 0:
                    raise Untranslatable("unbalanced brackets in sqrt")
                root = self.s[start + 1:self.i]
                self.i += 1
                sub = _LatexParser(root, self.symbols)
                n = sub.parse()
                self._skip_space()
                inner = self._braced_expr()
                return f"(({inner})^(1/({n})))"
            inner = self._braced_expr()
            return f"SQRT({inner})"
        if cmd == "log":
            # Only a stated base: \log_{10} → LOG10, \log_{e} → LN. The
            # base is read as raw text, not an expression (``e`` is not a
            # symbol in the table).
            self._skip_space()
            base = None
            if self._peek() == "_":
                self.i += 1
                if self._peek() == "{":
                    base = self._braced_raw()
                else:
                    base = self.s[self.i]
                    self.i += 1
            if base == "10":
                fn = "LOG10"
            elif base == "e":
                fn = "LN"
            else:
                raise Untranslatable("bare \\log needs a stated base (_{10} or _{e})")
            arg = self._atom()
            return f"{fn}({arg})"
        if cmd in ("max", "min"):
            # \max(a, b) over explicit arguments only — \max_x is refused
            # (a subscript after the command is not a call). Checked before
            # the generic function branch: MAX/MIN take several arguments.
            self._skip_space()
            if self._peek() != "(":
                raise Untranslatable(f"\\{cmd} needs explicit arguments")
            self.i += 1
            args = [self._expr()]
            while True:
                self._skip_space()
                if self._peek() == ",":
                    self.i += 1
                    args.append(self._expr())
                elif self._peek() == ")":
                    self.i += 1
                    break
                else:
                    raise Untranslatable(f"bad \\{cmd} arguments")
            fn = "MAX" if cmd == "max" else "MIN"
            return f"{fn}({','.join(args)})"
        if cmd in _LATEX_FUNCS and _LATEX_FUNCS[cmd]:
            fn = _LATEX_FUNCS[cmd]
            self._skip_space()
            if self._peek() == "(":
                self.i += 1
                arg = self._expr()
                self._skip_space()
                if self._peek() != ")":
                    raise Untranslatable("unbalanced parentheses")
                self.i += 1
                return f"{fn}({arg})"
            arg = self._atom()
            return f"{fn}({arg})"
        raise Untranslatable(f"unsupported command \\{cmd}")


def _valid_lhs(lhs: str) -> str | None:
    """A step's left-hand side must be exactly one symbol (``R``, ``M_{max}``,
    ``\\lambda``) — the quantity the step defines. ``\\Delta N`` is two
    tokens, ``A, I`` is two quantities: neither names one cell."""
    lhs = lhs.strip()
    if not lhs:
        return None
    probe = _LatexParser(lhs, {})
    read = probe._read_symbol(0, False)
    if read is None:
        return None
    _, end = read
    if lhs[end:].strip() != "":
        return None
    return normalize_symbol(lhs)


def evaluate_excel(formula: str, values: dict[str, float]) -> float | None:
    """Evaluate a formula the translators above produced (no leading ``=``),
    with ``$C$5``-style refs looked up in ``values``. Returns None when it
    cannot be evaluated. This is the proof step for the Live sheet: a
    translated formula is only emitted when it reproduces the engine's own
    value at the exported inputs — a LaTeX line that hides a unit conversion
    (``sigma_cr = P_cr / A`` reads kN/mm² while the engine reports MPa)
    evaluates 1000× off and is refused, not shipped as a wrong formula.
    Only the translators' own output is ever evaluated here."""
    import math

    formula = formula.replace("PI()", repr(math.pi))
    token_re = re.compile(
        r"\$[A-Za-z]+\$\d+|[A-Za-z][A-Za-z0-9.]*|\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+|[+\-*/^(),]"
    )
    if token_re.sub("", formula).strip() != "":
        return None
    funcs = {
        "SQRT": "math.sqrt", "LOG10": "math.log10", "LN": "math.log",
        "EXP": "math.exp", "SIN": "math.sin", "COS": "math.cos",
        "TAN": "math.tan", "ASIN": "math.asin", "ACOS": "math.acos",
        "ATAN": "math.atan", "ABS": "abs", "MIN": "min", "MAX": "max",
        "MOD": "_mod", "CEILING.MATH": "math.ceil", "FLOOR.MATH": "math.floor",
    }
    out: list[str] = []
    for tok in token_re.findall(formula):
        if tok.startswith("$"):
            if tok not in values:
                return None
            out.append(repr(values[tok]))
        elif tok in funcs:
            out.append(funcs[tok])
        elif tok == "^":
            out.append("**")
        elif re.fullmatch(r"[A-Za-z][A-Za-z0-9.]*", tok):
            return None  # an unknown name — never evaluate it
        else:
            out.append(tok)
    try:
        result = eval(
            "".join(out),
            {"__builtins__": {}},
            {"math": math, "_mod": lambda a, b: a % b},
        )
    except Exception:
        return None
    if not isinstance(result, (int, float)) or isinstance(result, bool):
        return None
    if result != result or result in (float("inf"), float("-inf")):
        return None
    return float(result)


def translate_latex(expression: str, symbols: dict[str, str], used: set[str] | None = None) -> str | None:
    """LaTeX ``LHS = RHS`` → Excel formula for the RHS (no leading ``=``),
    or None when the step cannot be proven into a formula. ``used`` (when
    given) collects the normalised names the formula references."""
    out = translate_step_latex(expression, symbols, used)
    return out[1] if out else None


def translate_step_latex(
    expression: str, symbols: dict[str, str], used: set[str] | None = None
) -> tuple[str, str] | None:
    """LaTeX ``LHS = RHS`` → (normalised LHS symbol, Excel formula for the
    RHS), or None when the step cannot be proven into a formula."""
    if any(cmd in expression for cmd in _REFUSED_COMMANDS):
        return None
    split = split_lhs_rhs(expression)
    if split is None:
        return None
    lhs_raw, rhs = split
    lhs = _valid_lhs(lhs_raw)
    if lhs is None:
        return None
    # Spacing commands are layout, not maths — drop them (adjacency still
    # reads as multiplication: ``K\\,L`` → ``KL`` → K*L).
    rhs = re.sub(r"\\[,;:!\s]", "", rhs)
    rhs = rhs.replace("\\left", "").replace("\\right", "")
    try:
        return lhs, _LatexParser(rhs, symbols, used).parse()
    except Untranslatable:
        return None


# ── Python subset (custom.formula) ────────────────────────────────────

def _py(node: ast.AST, symbols: dict[str, str], used: set[str] | None = None) -> str:
    if isinstance(node, ast.Expression):
        return _py(node.body, symbols, used)
    if isinstance(node, ast.Constant):
        if isinstance(node.value, bool) or not isinstance(node.value, (int, float)):
            raise Untranslatable(f"only plain numbers are allowed, not {node.value!r}")
        return repr(float(node.value)) if isinstance(node.value, float) else str(node.value)
    if isinstance(node, ast.Name):
        if node.id not in symbols:
            raise Untranslatable(f"unknown name {node.id!r}")
        if used is not None:
            used.add(node.id)
        return symbols[node.id]
    if isinstance(node, ast.BinOp):
        left = _py(node.left, symbols, used)
        right = _py(node.right, symbols, used)
        if isinstance(node.op, ast.Add):
            return f"({left}+{right})"
        if isinstance(node.op, ast.Sub):
            return f"({left}-{right})"
        if isinstance(node.op, ast.Mult):
            return f"({left}*{right})"
        if isinstance(node.op, ast.Div):
            return f"({left}/{right})"
        if isinstance(node.op, ast.Mod):
            return f"MOD({left},{right})"
        if isinstance(node.op, ast.Pow):
            return f"({left}^({right}))"
        raise Untranslatable(f"operator {type(node.op).__name__} is not allowed")
    if isinstance(node, ast.UnaryOp):
        if isinstance(node.op, ast.USub):
            return f"(-{_py(node.operand, symbols, used)})"
        if isinstance(node.op, ast.UAdd):
            return _py(node.operand, symbols, used)
        raise Untranslatable(f"unary operator {type(node.op).__name__} is not allowed")
    if isinstance(node, ast.Call):
        if not isinstance(node.func, ast.Name) or node.func.id not in _PY_FUNCS:
            raise Untranslatable("function is not allowed")
        if node.keywords:
            raise Untranslatable("keyword arguments are not allowed")
        args = [_py(a, symbols, used) for a in node.args]
        return f"{_PY_FUNCS[node.func.id]}({','.join(args)})"
    if isinstance(node, ast.Compare):
        parts = []
        left = _py(node.left, symbols, used)
        for op_node, comparator in zip(node.ops, node.comparators):
            right = _py(comparator, symbols, used)
            op = {
                ast.Eq: "=", ast.NotEq: "<>", ast.Lt: "<",
                ast.LtE: "<=", ast.Gt: ">", ast.GtE: ">=",
            }.get(type(op_node))
            if op is None:
                raise Untranslatable(f"comparison {type(op_node).__name__} is not allowed")
            parts.append(f"({left}{op}{right})")
            left = right
        if len(parts) == 1:
            return parts[0]
        return f"AND({','.join(parts)})"
    if isinstance(node, ast.BoolOp):
        fn = "AND" if isinstance(node.op, ast.And) else "OR" if isinstance(node.op, ast.Or) else None
        if fn is None:
            raise Untranslatable(f"boolean operator {type(node.op).__name__} is not allowed")
        return f"{fn}({','.join(_py(v, symbols, used) for v in node.values)})"
    raise Untranslatable(f"{type(node).__name__} is not allowed in a formula")


def translate_python(
    expression: str, symbols: dict[str, str], used: set[str] | None = None
) -> str | None:
    """Python arithmetic expression → Excel formula (no leading ``=``),
    or None when it cannot be proven into a formula. ``used`` (when given)
    collects the names the formula references."""
    try:
        tree = ast.parse(expression, mode="eval")
    except SyntaxError:
        return None
    try:
        return _py(tree, symbols, used)
    except Untranslatable:
        return None
