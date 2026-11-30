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

from . import llm

MAX_IMAGE_BYTES = 6 * 1024 * 1024  # 6 MB decoded — a phone photo, downscaled client-side

SUPPORTED_MIME = ("image/jpeg", "image/png", "image/webp")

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


def build_extract_messages(image_data_url: str, methods: list[dict]) -> list[dict]:
    """The multimodal message: the photo plus the method vocabulary.

    The methods list is supplied by the caller (the web tier's supported
    methods with their parameter names), so the model answers in exactly
    the vocabulary the solver can use — and can only name a method that
    actually exists.
    """
    method_lines = []
    for m in methods:
        params = ", ".join(
            f"{p['name']} ({p.get('unit') or 'no unit'})"
            for p in m.get("parameters", [])
        )
        method_lines.append(f"- {m['key']}: {m.get('name', '')} — parameters: {params}")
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
        "you cannot read goes in `missing`, not in `parameters`."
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

    return {
        "methodKey": method_key,
        "parameters": params,
        "assumptions": _strings(parsed.get("assumptions")),
        "unclear": _strings(parsed.get("unclear")),
        "missing": _strings(parsed.get("missing")),
    }


def extract_from_image(image_data_url: str, methods: list[dict]) -> tuple[dict, dict]:
    """Read the photo. Returns (extraction, extracted_by).

    Raises ExtractionFailed when no vision provider is configured, all
    fail, or the reply cannot be parsed — the caller declines plainly.
    """
    messages = build_extract_messages(image_data_url, methods)
    try:
        provider, model, text = llm.complete_vision(messages)
    except llm.AllProvidersFailed as exc:
        raise ExtractionFailed(str(exc)) from exc
    parsed = _parse_extraction_json(text)
    return validate_extraction(parsed, methods), {"provider": provider, "model": model}
