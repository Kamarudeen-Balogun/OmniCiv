"""Vision extraction for "Solve from a photo".

The vision model reads a photo of a question and EXTRACTS ONLY:

  * which calculation it is (one of the methods the caller lists),
  * the parameters with values + units,
  * the conditions and assumptions the question states,
  * anything unclear, and any critical parameter the question does not give.

It never computes, never solves, never invents a value. A parameter the
photo does not show is listed under `missing`, never guessed. The
extraction goes to the user for review and editing before anything is
solved, and the solve itself runs through the compute engine on the
normal path — the model is never in the calculation loop.
"""
from __future__ import annotations

import json
import re

from . import llm, rag, router

MAX_IMAGE_BYTES = 6 * 1024 * 1024  # 6 MB decoded — a phone photo, downscaled client-side

SUPPORTED_MIME = ("image/jpeg", "image/png", "image/webp")

# The extraction vocabulary actually sent to the vision model is the
# routed top-k (5) — or the caller specs on the routing fallback. The
# cap guards the prompt against an unbounded caller list; it mirrors
# the pick cap (40) and is deliberately NOT 12: the old 12-cap was
# applied to the caller-supplied spec list, so the web tier's 16 specs
# were rejected before any photo was read (live 2026-12-04 — every
# photo failed). The spec list is data, not the prompt; only the
# vocabulary built from it is capped.
EXTRACT_VOCABULARY_CAP = 40
# Routed top-k for the extraction vocabulary (router.ROUTE_TOP_K).
EXTRACT_ROUTE_K = 5

# Dual-mode methods: exactly one of the pair is an input, the other is the
# answer the question asks for. A design photo gives M_Ed and asks for As,
# so As is not "missing"; an analysis photo gives As, so M_Ed is not
# missing. The prompt says the same thing in words; this is the
# deterministic guarantee, so the confirm form never demands the answer
# as an input. Keyed by the method the extraction names — no other
# method's missing list is touched.
SOLVE_FOR_PAIRS = {"rc-beam-flexure": ("As", "M_Ed")}

SYSTEM_PROMPT = (
    "You extract the engineering question from a photo so it can be solved by a "
    "deterministic calculation engine. You are a reader, not a calculator.\n\n"
    "RULES — never break these:\n"
    "1. Extract only what the photo actually shows. Never compute, never solve, "
    "never work out an answer.\n"
    "2. Never invent a value. A number that is not visible in the photo goes in "
    "`missing`, with the parameter name — never a guessed number.\n"
    "3. Keep every value exactly as written, with its unit. Convert units only "
    "when the question states the conversion; otherwise copy the unit as shown.\n"
    "4. If the photo is unreadable, blurred, or shows no recognisable engineering "
    "question, say so: methodKey \"unknown\", and explain in `unclear`.\n"
    "5. If the question needs an assumption it does not state (support type, "
    "section shape, code), put it in `assumptions` as a plain statement of what "
    "the question says — do not add your own assumption to fill the gap.\n"
    "6. Answer with JSON only — no prose outside the JSON object."
)

TRANSCRIBE_SYSTEM_PROMPT = (
    "You transcribe the engineering question in a photo into plain text. "
    "You are a reader, not a calculator.\n\n"
    "RULES — never break these:\n"
    "1. Copy every visible word, number, unit, symbol and label exactly as "
    "written, in reading order. Keep the values and units together.\n"
    "2. Never solve, never summarise, never add anything the photo does "
    "not show, never omit anything it does show.\n"
    "3. If the photo shows no readable text at all, reply with the single "
    "word NONE and nothing else."
)

TRANSCRIBE_USER_TEXT = (
    "Transcribe all visible text in this photo exactly as written, in "
    "reading order. Plain text only — no JSON, no commentary."
)

_DATA_URL_RE = re.compile(
    r"^data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$", re.DOTALL
)


class ExtractionFailed(Exception):
    """No vision provider could read the image, or the reply was unusable."""


def validate_image_data_url(image: str) -> tuple[str, bytes]:
    """Check the data URL is a supported image inside the size limit.

    Returns (mime, decoded bytes). Raises ValueError with a plain reason.
    """
    if not isinstance(image, str) or not image:
        raise ValueError("No image was provided.")
    match = _DATA_URL_RE.match(image.strip())
    if not match:
        raise ValueError(
            "The image must be a JPEG, PNG or WebP photo (data URL)."
        )
    import base64

    mime, b64 = match.group(1), match.group(2)
    try:
        raw = base64.b64decode(b64, validate=True)
    except Exception as exc:  # noqa: BLE001 - any bad base64 is the same plain error
        raise ValueError("The image data could not be read.") from exc
    if len(raw) > MAX_IMAGE_BYTES:
        raise ValueError(
            "The photo is too large (over 6 MB). Take a smaller photo or a screenshot."
        )
    if len(raw) == 0:
        raise ValueError("The image is empty.")
    return mime, raw


def build_extract_messages(
    image_data_url: str, methods: list[dict], context: str | None = None
) -> list[dict]:
    """The multimodal message: the photo plus the method vocabulary.

    The methods list is supplied by the caller (the web tier's supported
    methods with their parameter names), so the model answers in exactly
    the vocabulary the solver can use — and can only name a method that
    actually exists.

    `context` is the user's own typed notes about the photo (the
    image+text composer): assumptions, conditions, or values the photo
    does not show. It is the user's statement, not something the photo
    shows — a value they state may be used as a parameter, an assumption
    they state goes in `assumptions` marked as theirs, and it never
    overrides what the photo clearly shows.
    """
    method_lines = []
    for m in methods:
        params = ", ".join(
            f"{p['name']} ({p.get('unit') or 'no unit'})"
            for p in m.get("parameters", [])
        )
        if params:
            method_lines.append(f"- {m['key']}: {m.get('name', '')} — parameters: {params}")
        else:
            # A routed catalog method with no parameter spec: the model
            # may name it, but must not invent parameter names for it —
            # its inputs are collected in the wizard (routeOnly).
            method_lines.append(
                f"- {m['key']}: {m.get('name', '')} — parameters: none listed "
                "(return this methodKey with an empty parameters list; "
                "its inputs are collected in the wizard)"
            )
    methods_text = "\n".join(method_lines)
    user_text = (
        "Read this photo of an engineering question and extract it as JSON.\n\n"
        "The question is one of these calculations (pick the closest; if none fits, "
        "use methodKey \"unknown\"):\n"
        f"{methods_text}\n\n"
        "Return exactly this JSON shape:\n"
        "{\n"
        '  "methodKey": "<key from the list above, or \\"unknown\\">",\n'
        '  "parameters": [{"name": "<parameter name from the method>", "value": <number>, "unit": "<unit as shown>"}],\n'
        '  "assumptions": ["<each condition or assumption the question states, in plain words>"],\n'
        '  "unclear": ["<anything in the photo that is hard to read or ambiguous>"],\n'
        '  "missing": ["<each critical parameter the question does not give>"]\n'
        "}\n\n"
        "Parameters that are text, not numbers (for example a channel shape or a "
        "support type), go in `parameters` with the word as the value. A parameter "
        "you cannot read goes in `missing`, not in `parameters`.\n\n"
        "A parameter the question ASKS FOR is the answer, not a missing input: "
        "when the question gives a design moment and asks for the steel required, "
        "the steel is what will be solved for — do not list it in `missing`, and "
        "do not invent it. Only list parameters the question needs as input but "
        "does not give."
    )
    context_text = (context or "").strip()
    if context_text:
        # The user's own words about the photo — never confused with
        # what the photo shows. The confirm form shows the extraction
        # for review before any solve, so a user-stated value is
        # theirs, not invented; the "Your note: " prefix keeps its
        # source visible there.
        user_text += (
            "\n\nThe user also typed these notes about the photo — their own "
            "words about the question (assumptions, conditions, or values "
            "the photo does not show):\n"
            f'"{context_text}"\n\n'
            "Treat the notes as the user's own statements, not as things "
            "the photo shows: a value they state may be used as a "
            "parameter, and an assumption they state goes in "
            "`assumptions` prefixed with \"Your note: \". Never let the "
            "notes override what the photo clearly shows; if a note "
            "contradicts the photo, say so in `unclear` and prefer the "
            "photo."
        )
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": [
                {"type": "text", "text": user_text},
                {
                    "type": "image_url",
                    "image_url": {"url": image_data_url},
                },
            ],
        },
    ]


def _parse_extraction_json(text: str) -> dict:
    """Pull the JSON object out of a model reply (fences tolerated)."""
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start < 0 or end < 0 or end <= start:
        raise ExtractionFailed("The vision reply was not JSON.")
    try:
        parsed = json.loads(cleaned[start : end + 1])
    except json.JSONDecodeError as exc:
        raise ExtractionFailed("The vision reply was not valid JSON.") from exc
    if not isinstance(parsed, dict):
        raise ExtractionFailed("The vision reply was not a JSON object.")
    return parsed


def validate_extraction(parsed: dict, methods: list[dict]) -> dict:
    """Normalise a parsed extraction against the method list.

    The method must be one the caller listed (or "unknown"); parameters keep
    only a name + a value; assumptions/unclear/missing are string lists.
    Anything else is dropped, never repaired by guessing.
    """
    known = {m["key"] for m in methods}
    method_key = parsed.get("methodKey")
    if method_key not in known:
        method_key = "unknown"
    params: list[dict] = []
    for p in parsed.get("parameters") or []:
        if not isinstance(p, dict):
            continue
        name = p.get("name")
        value = p.get("value")
        if not isinstance(name, str) or not name.strip():
            continue
        if not (isinstance(value, (int, float)) or isinstance(value, str)):
            continue
        if isinstance(value, bool):
            continue
        if isinstance(value, float) and value != value:  # NaN
            continue
        params.append(
            {
                "name": name.strip(),
                "value": value,
                "unit": p.get("unit") if isinstance(p.get("unit"), str) else "",
            }
        )
    def _strings(v: object) -> list[str]:
        if not isinstance(v, list):
            return []
        return [s.strip() for s in v if isinstance(s, str) and s.strip()]

    missing = _strings(parsed.get("missing"))
    pair = SOLVE_FOR_PAIRS.get(method_key)
    if pair is not None:
        # The pair member present in the parameters is the input; the
        # other member is the answer being solved for — never missing.
        names = {p["name"] for p in params}
        if pair[0] in names and pair[1] in missing:
            missing = [m for m in missing if m != pair[1]]
        elif pair[1] in names and pair[0] in missing:
            missing = [m for m in missing if m != pair[0]]

    return {
        "methodKey": method_key,
        "parameters": params,
        "assumptions": _strings(parsed.get("assumptions")),
        "unclear": _strings(parsed.get("unclear")),
        "missing": missing,
    }


def extract_from_image(
    image_data_url: str, methods: list[dict], context: str | None = None
) -> tuple[dict, dict]:
    """Read the photo. Returns (extraction, extracted_by).

    Raises ExtractionFailed when no vision provider is configured, all
    fail, or the reply cannot be parsed — the caller declines plainly.
    """
    messages = build_extract_messages(image_data_url, methods, context)
    try:
        provider, model, text = llm.complete_vision(messages)
    except llm.AllProvidersFailed as exc:
        raise ExtractionFailed(str(exc)) from exc
    parsed = _parse_extraction_json(text)
    return validate_extraction(parsed, methods), {"provider": provider, "model": model}


def build_transcribe_messages(image_data_url: str) -> list[dict]:
    """The multimodal message for transcription: the photo plus a
    copy-it-exactly instruction. No method vocabulary — transcription
    runs before routing, so the route index (not the vision model)
    decides what the question is."""
    return [
        {"role": "system", "content": TRANSCRIBE_SYSTEM_PROMPT},
        {
            "role": "user",
            "content": [
                {"type": "text", "text": TRANSCRIBE_USER_TEXT},
                {
                    "type": "image_url",
                    "image_url": {"url": image_data_url},
                },
            ],
        },
    ]


def transcribe_image(image_data_url: str) -> tuple[str, str, str]:
    """Copy the photo's visible text as plain words.

    Returns (provider, model, text). Raises ExtractionFailed when no
    vision provider could read the image. The text may be "NONE" — the
    caller decides what that means; it is never treated as an answer.
    """
    messages = build_transcribe_messages(image_data_url)
    try:
        provider, model, text = llm.complete_vision(messages)
    except llm.AllProvidersFailed as exc:
        raise ExtractionFailed(str(exc)) from exc
    return provider, model, (text or "").strip()


def _unknown_extraction(unclear: str) -> dict:
    """An extraction that names no method — the caller declines plainly
    instead of guessing one. Same shape as a real extraction, so the
    web tier's decline path handles it unchanged."""
    return {
        "methodKey": "unknown",
        "parameters": [],
        "assumptions": [],
        "unclear": [unclear] if unclear else [],
        "missing": [],
    }


def build_extract_vocabulary(
    routed: list[dict], spec_methods: list[dict]
) -> list[dict]:
    """Join the routed live-catalog methods to the caller-supplied
    parameter specs, by engine moduleKey (the same join as the web
    tier's routed-methods.ts — the catalog slug and the photo key name
    the same method differently).

    A routed method WITH a spec keeps the photo key and the spec's
    parameters, so the extraction can fill the confirm form. A routed
    method WITHOUT a spec keeps the catalog slug with parameters []
    (the prompt tells the model to return it with no parameters) — the
    caller follows the routeOnly/wizard path for it, never a fake form.
    The join falls back to key equality for callers that send no
    moduleKey (older clients, tests): a photo key that equals the
    catalog slug is the same method.
    """
    by_module: dict[str, dict] = {}
    by_key: dict[str, dict] = {}
    for spec in spec_methods or []:
        if not isinstance(spec, dict):
            continue
        module_key = spec.get("moduleKey")
        if isinstance(module_key, str) and module_key:
            by_module.setdefault(module_key, spec)
        key = spec.get("key")
        if isinstance(key, str) and key:
            by_key.setdefault(key, spec)
    vocabulary: list[dict] = []
    for r in routed or []:
        if not isinstance(r, dict):
            continue
        module_key = r.get("moduleKey")
        spec = by_module.get(module_key) if isinstance(module_key, str) else None
        if spec is None:
            spec = by_key.get(r.get("key")) if isinstance(r.get("key"), str) else None
        if spec is not None:
            vocabulary.append(
                {
                    "key": spec.get("key"),
                    "name": spec.get("name") or r.get("name", ""),
                    "parameters": list(spec.get("parameters") or []),
                    "moduleKey": module_key,
                    "href": r.get("href"),
                    "catalogKey": r.get("key"),
                    "has_spec": True,
                }
            )
        else:
            vocabulary.append(
                {
                    "key": r.get("key"),
                    "name": r.get("name", ""),
                    "parameters": [],
                    "moduleKey": module_key,
                    "href": r.get("href"),
                    "catalogKey": r.get("key"),
                    "has_spec": False,
                }
            )
    return vocabulary


def _vocabulary_from_specs(spec_methods: list[dict]) -> list[dict]:
    """The caller specs as an extraction vocabulary (the old shape):
    photo key + parameters, each marked as having a spec. Used only
    when the live route index cannot be reached — the photo still
    extracts against what the caller knows, instead of dying."""
    vocabulary: list[dict] = []
    for spec in spec_methods or []:
        if not isinstance(spec, dict):
            continue
        key = spec.get("key")
        if not isinstance(key, str) or not key:
            continue
        vocabulary.append(
            {
                "key": key,
                "name": spec.get("name", ""),
                "parameters": list(spec.get("parameters") or []),
                "moduleKey": spec.get("moduleKey"),
                "href": None,
                "catalogKey": key,
                "has_spec": True,
            }
        )
    return vocabulary


def extract_from_photo_live(
    image_data_url: str, spec_methods: list[dict], context: str | None = None
) -> dict:
    """Photo extraction against the LIVE catalog: transcribe the photo,
    route the text via the method route index, then extract parameters
    for the routed top-k.

    `context` is the user's own typed notes about the photo (the
    image+text composer). It joins the transcribed text for routing —
    so a diagram-only photo (no readable text) still routes on what the
    user typed — and reaches the extraction prompt as the user's own
    statements (see build_extract_messages).

    Returns {"extraction", "extracted_by", "route_only",
    "routed_method"}: route_only is True (with routed_method carrying
    the catalog key, name, wizard href and moduleKey) when the
    extraction names a live method the chat has no bulk-form spec for —
    the caller opens its wizard link instead of a form it cannot build.
    Otherwise route_only is False and routed_method is None.

    Raises ExtractionFailed when no vision provider could read the
    image. A photo with no readable text and no typed notes, or a route
    index that cannot be reached, degrades honestly: unreadable text
    returns an "unknown" extraction (no second vision call); an
    unreachable index falls back to extracting against the caller specs,
    the same vocabulary the old single-call path used.
    """
    context_text = (context or "").strip()[:2000]
    provider, model, text = transcribe_image(image_data_url)
    transcribed = "" if not text or text.strip().upper() == "NONE" else text.strip()
    # The route sees the photo's words plus the user's own notes — a
    # diagram with no text still routes on what the user typed.
    route_text = "\n".join(p for p in (transcribed, context_text) if p)
    if not route_text:
        return {
            "extraction": _unknown_extraction(
                "The photo shows no readable text."
            ),
            "extracted_by": {"provider": provider, "model": model},
            "route_only": False,
            "routed_method": None,
        }
    routed: list[dict] = []
    usable_route = False
    try:
        routed, meta = router.retrieve_methods(route_text, k=EXTRACT_ROUTE_K)
        usable_route = bool(routed) and meta.get("retrieval") != "catalog"
    except (rag.RetrievalUnavailable, rag.RetrievalFailed):
        usable_route = False
    if not usable_route:
        # No usable route index (DB unreachable, or no index built yet):
        # extract against the caller specs, as the old path did.
        vocabulary = _vocabulary_from_specs(spec_methods)
        if len(vocabulary) > EXTRACT_VOCABULARY_CAP:
            vocabulary = vocabulary[:EXTRACT_VOCABULARY_CAP]
        extraction, extracted_by = extract_from_image(
            image_data_url, vocabulary, context_text or None
        )
        return {
            "extraction": extraction,
            "extracted_by": extracted_by,
            "route_only": False,
            "routed_method": None,
        }
    vocabulary = build_extract_vocabulary(routed, spec_methods)
    extraction, extracted_by = extract_from_image(
        image_data_url, vocabulary, context_text or None
    )
    matched = next(
        (v for v in vocabulary if v.get("key") == extraction.get("methodKey")),
        None,
    )
    if matched is not None and not matched.get("has_spec"):
        return {
            "extraction": extraction,
            "extracted_by": extracted_by,
            "route_only": True,
            "routed_method": {
                "key": matched.get("catalogKey"),
                "name": matched.get("name", ""),
                "href": matched.get("href"),
                "moduleKey": matched.get("moduleKey"),
            },
        }
    return {
        "extraction": extraction,
        "extracted_by": extracted_by,
        "route_only": False,
        "routed_method": None,
    }
