"""The number guard and the no-LLM fallback narrative.

Rule (docs/GUARDRAILS.md): no uncomputed numbers. The LLM narrates; the
engine computes. After the LLM drafts, this module checks every number in
the draft against the numbers the engine actually produced. A number that
matches nothing the engine returned — within rounding tolerance — means the
draft is discarded and replaced by a template built purely from engine data.

Allowed numbers: every result value, every worked-step value, every number
printed in the engine's own input labels and substituted formulas, and every
value in the engine's `parameters` (givens). Small integers (1-10) are counts
and step numbers, not measurements, and are allowed. Years are allowed.
"""
from __future__ import annotations

import re

_NUMBER_RE = re.compile(r"-?\d[\d,]*\.?\d*")
# A number written with a decimal point, or a large integer, is a measurement
# worth checking; bare small integers are counts/step numbers.
_MEASUREMENT_RE = re.compile(r"-?\d[\d,]*\.\d+|-?\d[\d,]{3,}")
# Module versions ("v0.3.0", "v0.1.0") are not measurements: the template
# header quotes them ("run with … v0.3.0"), and a draft that quotes them
# must not be rejected for "inventing" 0.3 / 0.1. Strip them before any
# number check — same carve-out as the evals runner (evals/run.py).
_VERSION_RE = re.compile(r"v\d+(?:\.\d+){1,2}")
# Standard and clause citations are not measurements either: a draft that
# cites its source ("per BS 8110-1 §3.4.5", "v_c from Table 3.8") must not
# be rejected for "inventing" 8110, 3.4 or 3.8 (live failure 2026-12-04:
# the why-answer for V_Rd fell back to the template on BOTH attempts
# because the draft cited §3.4.5 and Table 3.8 — the guard read the
# clause numbers as invented measurements). Strip only the citation
# construct itself: the marker (§, Table, Clause, Section, Fig., Eq.)
# or a standard designation (BS 8110-1, BS EN 1992-1-1, ACI 318-19,
# ASTM D4791) must be adjacent to the number. A bare "3.4 m" with a
# unit is still a measurement and is still checked.
_CITATION_RE = re.compile(
    r"§\s*\d+(?:\.\d+)*"
    r"|\b(?:section|clause|table|fig\.?|figure|eq\.?|equation)\s*\(?\d+(?:\.\d+)*\)?"
    r"|\bBS\s+EN\s+\d[\d.\-]*"
    r"|\b(?:BS|EN|ACI|ASTM|AASHTO)\s+[A-Z]?\d[\d.\-]*",
    re.IGNORECASE,
)


def _strip_versions(text: str) -> str:
    return _VERSION_RE.sub("", text or "")


def _strip_citations(text: str) -> str:
    return _CITATION_RE.sub("", text or "")


def _floats_in(text: str) -> list[float]:
    out: list[float] = []
    for m in _NUMBER_RE.finditer(text or ""):
        try:
            out.append(float(m.group(0).replace(",", "")))
        except ValueError:
            continue
    return out


def allowed_numbers(result: dict) -> list[float]:
    """All numbers the engine produced for this run."""
    out: list[float] = []
    for r in result.get("results", []) or []:
        v = r.get("value")
        if isinstance(v, (int, float)):
            out.append(float(v))
        elif isinstance(v, str):
            out.extend(_floats_in(v))
    for step in result.get("steps", []) or []:
        v = step.get("value")
        if isinstance(v, (int, float)):
            out.append(float(v))
        out.extend(_floats_in(str(step.get("substituted") or "")))
    for inp in result.get("inputs", []) or []:
        out.extend(_floats_in(str(inp.get("value") or "")))
    # Check details are engine-produced too ("Freeboard 0.15 m is below the
    # 0.3 m minimum") — a draft that quotes a failed check's own numbers
    # must not be rejected as invented.
    for c in result.get("checks", []) or []:
        out.extend(_floats_in(str(c.get("detail") or "")))
    # The engine's own `parameters` (givens). Compute mode carries no
    # `inputs` list, so without this a draft that mentions a given — a
    # section property (A = 0.08, I = 0.001), a load, a geometry value — is
    # rejected as invented even though the engine reported it. Parameter
    # values are strings ("0.08", "(30, 30)", "10→10") or numbers.
    for p in result.get("parameters", []) or []:
        v = p.get("value")
        if isinstance(v, (int, float)):
            out.append(float(v))
        elif isinstance(v, str):
            out.extend(_floats_in(v))
    return out


def _matches(value: float, allowed: list[float]) -> bool:
    for a in allowed:
        # Rounding tolerance: 1% relative, or 0.01 absolute for small values.
        if abs(value - a) <= max(abs(a) * 0.01, 0.01):
            return True
    return False


def check_narrative(narrative: str, result: dict) -> list[float]:
    """Numbers in the draft that the engine did NOT produce. Empty = clean."""
    return check_narrative_multi(narrative, [result])


def check_narrative_multi(
    narrative: str, results: list[dict], extra: list[float] | None = None
) -> list[float]:
    """Numbers in the draft that NONE of the given runs produced.

    A follow-up comparison may legitimately mention numbers from the
    baseline run, the variant run, or the changed input value itself —
    the union is the allowed set, plus any explicitly supplied values.
    Empty = clean.
    """
    allowed: list[float] = []
    for result in results:
        allowed.extend(allowed_numbers(result))
    for v in extra or []:
        if isinstance(v, (int, float)):
            allowed.append(float(v))
    bad: list[float] = []
    for m in _MEASUREMENT_RE.finditer(_strip_citations(_strip_versions(narrative))):
        try:
            value = float(m.group(0).replace(",", ""))
        except ValueError:
            continue
        # Years are dates, not measurements.
        if 1900 <= value <= 2100 and "." not in m.group(0):
            continue
        if not _matches(value, allowed):
            bad.append(value)
    return bad


def clean_summary(summary: str, result: dict) -> str:
    """Drop summary sentences this run did not produce.

    A stored result's summary comes from its method's worked example,
    and some example summaries end with a worked-example sentence about
    the EXAMPLE's beam ("Solving for the demand V_Ed = 400 kN on a
    300 × 500 C30 section…") — numbers from a different run. A fallback
    that prints the summary verbatim presents that beam as if it were
    this one (live failure 2026-12-04). So a sentence survives only
    when every measurement number in it — citations stripped, so "§3.4.5"
    and "Table 3.8" do not count against it — is a number this run's
    engine output produced. Sentences with no measurements (the generic
    method description) always survive.
    """
    allowed = allowed_numbers(result)
    kept: list[str] = []
    for sentence in re.split(r"(?<=[.!?])\s+", (summary or "").strip()):
        if not sentence:
            continue
        stripped = _strip_citations(_strip_versions(sentence))
        foreign = False
        # Stricter than the draft guard's measurement test on purpose:
        # the guard treats bare 3-digit integers as counts, so "400 kN"
        # would be invisible to it — but a worked-example sentence is
        # exactly a list of 3-digit run numbers (400, 300, 500). Here
        # EVERY number counts except small integers (counts/step numbers)
        # and years. Over-strictness costs a dropped generic sentence,
        # never a rejected good draft — this is a template, not a check
        # on the model's words.
        for m in _NUMBER_RE.finditer(stripped):
            try:
                value = float(m.group(0).replace(",", ""))
            except ValueError:
                continue
            if "." not in m.group(0) and abs(value) <= 10:
                continue
            if 1900 <= value <= 2100 and "." not in m.group(0):
                continue
            if not _matches(value, allowed):
                foreign = True
                break
        if not foreign:
            kept.append(sentence)
    return " ".join(kept)


def _headline_parts(result: dict) -> list[str]:
    return [
        f"{r.get('label') or r.get('key')}: {_fmt(r['value'], r.get('unit'))}"
        for r in (result.get("results", []) or [])
        if r.get("classification") == "result" and isinstance(r.get("value"), (int, float))
    ]


def template_comparison(baseline: dict, variant: dict, change: dict) -> str:
    """Plain baseline-vs-variant summary, built only from engine data.

    Used for a what-if answer when no language provider is configured,
    when every provider fails, or when the draft fails the number guard.
    The comparison table in the UI carries the full numbers; this text
    states the change and both runs' headline results.
    """
    title = baseline.get("title") or "Analysis"
    label = change.get("label") or change.get("key")
    lines = [
        f"{title} — with {label} changed from {change.get('oldValue')} to {change.get('newValue')}."
    ]
    base_parts = _headline_parts(baseline)
    if base_parts:
        lines.append("Baseline: " + "; ".join(base_parts) + ".")
    var_parts = _headline_parts(variant)
    if var_parts:
        lines.append("With the change: " + "; ".join(var_parts) + ".")
    lines.append(
        "Every number above comes from the compute engine; this summary was "
        "written from the engine's own output, with no language model involved."
    )
    return "\n\n".join(lines)


def template_report_narrative(
    title: str, project_name: str, status: str, sections: list[dict]
) -> str:
    """Plain per-section summary of a report, built only from engine data.

    Used for a report narration when no language provider is configured,
    when every provider fails, or when the draft fails the number guard.
    The review status is stated exactly as given — a draft is never
    presented as reviewed or approved.
    """
    status_line = {
        "Draft": "This report is a draft — it has not been reviewed or approved yet.",
        "In review": "This report is under review — it has not been approved yet.",
        "Final": "This report has been reviewed and approved.",
    }.get(status, f"This report's status is {status}.")
    lines = [f"{title} — {project_name}.", status_line]
    for section in sections:
        label = section.get("label") or section.get("title") or "Section"
        parts = _headline_parts(section)
        # Advisory checks are design notes, not failures — a slope below its
        # design target but above FS = 1 still stands.
        failed = [c for c in (section.get("checks", []) or [])
                  if not c.get("passed") and c.get("level") != "advisory"]
        line = label + (": " + "; ".join(parts) + "." if parts else ".")
        if failed:
            line += (
                " Checks that did not pass: "
                + "; ".join(c.get("name") or "check" for c in failed)
                + ". These are flagged, not corrected — review them before relying on the result."
            )
        lines.append(line)
    lines.append(
        "Every number above comes from the compute engine; this summary was "
        "written from the engine's own output, with no language model involved."
    )
    return "\n\n".join(lines)


def check_narrative_texts(narrative: str, texts: list[str]) -> list[float]:
    """Numbers in the draft that NONE of the given source texts contain.

    The RAG twin of check_narrative_multi: an answer about the standards
    may only quote numbers the retrieved passages themselves state. Same
    tolerance (1% relative / 0.01 absolute), same year exemption.
    """
    allowed: list[float] = []
    for t in texts:
        allowed.extend(_floats_in(t or ""))
    bad: list[float] = []
    for m in _MEASUREMENT_RE.finditer(_strip_citations(_strip_versions(narrative))):
        try:
            value = float(m.group(0).replace(",", ""))
        except ValueError:
            continue
        if 1900 <= value <= 2100 and "." not in m.group(0):
            continue
        if not _matches(value, allowed):
            bad.append(value)
    return bad


def template_rag_answer(question: str, chunks: list[dict]) -> str:
    """Plain answer built only from the retrieved passages. No LLM involved.

    Used for a standards answer when no language provider is configured,
    when every provider fails, or when the draft fails the number guard
    or cites a source that was not retrieved. The passages ARE the
    answer — quoted with their source, never paraphrased into new numbers.
    Each passage is trimmed so five of them stay readable.
    """
    lines = [f"From the reference library, for: {question}"]
    for c in chunks:
        meta = c.get("metadata") or {}
        code = meta.get("standard_code") or ""
        title = meta.get("title") or ""
        head = f"{code} — {title}" if code and title else (code or title or "Reference")
        content = (c.get("content") or "").strip()
        if len(content) > 600:
            content = content[:600].rstrip() + "…"
        lines.append(f"{head}: {content}")
    lines.append(
        "Every number above is quoted from the passages shown, with no "
        "language model involved."
    )
    return "\n\n".join(lines)


def _fmt(value: float, unit: str | None) -> str:
    text = f"{value:g}"
    return f"{text} {unit}" if unit else text


def template_simple_summary(result: dict) -> str:
    """One short summary of a result, built only from engine data. No LLM
    involved, no worked steps, no re-sent full trace.

    Used when the user asks for a simpler summary of an answer they
    already have ("explain in simpler terms", "summarise this"). The
    answer is the plain-words meaning (the engine's own summary, first
    sentence) plus the headline numbers only — a fraction of the full
    answer's length, and every number in it is a headline result the
    engine produced.
    """
    title = result.get("title") or "Analysis"
    summary = clean_summary(result.get("summary") or "", result)
    first = ""
    if summary:
        # First sentence only — the engine's own plain-words meaning.
        first = summary.split(". ")[0].strip()
        if first and not first.endswith("."):
            first = first + "."
    parts = _headline_parts(result)
    lines = [f"{title} — in short."]
    if first:
        lines.append(first)
    if parts:
        lines.append("Key numbers: " + "; ".join(parts) + ".")
    return "\n\n".join(lines)


def template_narrative(result: dict) -> str:
    """Plain factual summary built only from engine data. No LLM involved.

    Used when no language provider is configured, when every provider
    fails, and when the LLM draft fails the number guard.
    """
    title = result.get("title") or "Analysis"
    module_key = (result.get("provenance") or {}).get("moduleKey", "")
    module_version = (result.get("provenance") or {}).get("moduleVersion", "")
    standard = (result.get("provenance") or {}).get("standard", "")
    summary = clean_summary(result.get("summary") or "", result)
    lines = [f"{title} — run with {module_key} v{module_version}."]
    if summary:
        lines.append(summary)
    results = result.get("results", []) or []
    headline = [r for r in results if r.get("classification") == "result"]
    if headline:
        parts = [
            f"{r.get('label') or r.get('key')}: {_fmt(r['value'], r.get('unit'))}"
            for r in headline
            if isinstance(r.get("value"), (int, float))
        ]
        if parts:
            lines.append("Headline results: " + "; ".join(parts) + ".")
    # Advisory checks are design notes, not failures — a slope below its
    # design target but above FS = 1 still stands.
    failed = [c for c in (result.get("checks", []) or [])
              if not c.get("passed") and c.get("level") != "advisory"]
    if failed:
        lines.append(
            "Checks that did not pass: "
            + "; ".join(c.get("name") or "check" for c in failed)
            + ". These are flagged, not corrected — review them before relying on the result."
        )
    assumptions = result.get("assumptions", []) or []
    if assumptions:
        lines.append("Assumptions: " + "; ".join(assumptions) + ".")
    if standard:
        lines.append(f"Standard: {standard}.")
    lines.append(
        "Every number above comes from the compute engine; this summary was "
        "written from the engine's own output, with no language model involved."
    )
    return "\n\n".join(lines)
