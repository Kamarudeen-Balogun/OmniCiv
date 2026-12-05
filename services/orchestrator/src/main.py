"""OmniCiv orchestrator — FastAPI service.

Plans workflows, retrieves citations, calls the compute engine, and
synthesizes narrative. It NEVER computes engineering numbers itself
(docs/GUARDRAILS.md): every number in a narrative comes from the engine,
checked by the number guard in guard.py. The language model only writes
the words around those numbers, through the fallback chain
Groq -> Gemini -> OpenRouter -> NVIDIA. With no provider configured (or
when every provider fails, or the draft fails the guard) the response
falls back to a plain template built purely from engine data.

Endpoints:
  GET  /health      — status + which providers are configured (names only)
  GET  /providers  — configured providers and their models (no secrets)
  POST /orchestrate — run the plan -> compute -> verify -> draft pipeline
  POST /extract     — read a photo of a question (vision extraction only;
                       never computes; the extraction goes to the user for
                       review before anything is solved)
  POST /follow-up   — answer a plain-words question about a saved result:
                       explain from the stored trace, or re-run the engine
                       with one input changed and narrate the comparison.
                       Anything else is declined, never guessed.
  POST /narrate-report — explain a compiled report in plain language for
                       a non-engineer client: one narration over every
                       section's stored engine result, guarded against all
                       of them. The review status is stated exactly as
                       given; a draft is never presented as approved.
  POST /transcribe    — transcribe a spoken question with Whisper (Groq):
                       transcription only. The text goes back to the user
                       for review in the chat composer; the normal
                       text-solve path handles everything after that.
  POST /judge         — mark a written track-exam answer against its
                       marking guide. Judging only: the model picks which
                       guide points the answer states; the fraction is
                       computed server-side from those indices. A mark is
                       never faked — any failure returns `unavailable`
                       and the caller retries.
  POST /route-methods  — route a plain-words question to the top-k live
                       methods by retrieval over the method_routes index
                       (the chat's vocabulary is the live catalog, not a
                       hardcoded list). Returns scores + confidence; below
                       the threshold the caller asks the user to choose.
  POST /index-method-routes — rebuild the method route index from the live
                       catalog (called by auto-publish after the catalog
                       batches, and by the seed route after a methods batch).
  POST /summarise-thread — summarise a thread's decisions + recent
                       questions in at most 3 sentences, never a number
                       (the structured record carries every number).
"""
from __future__ import annotations

import os

from fastapi import FastAPI, File, UploadFile
from pydantic import BaseModel, Field

from . import compute_client, extract, followup, guard, judge, llm, pick, rag, report, router, structured, summary, transcribe
from .prompts import build_user_message, load_system_prompt

app = FastAPI(title="OmniCiv Orchestrator", version="0.1.0")

SYSTEM_PROMPT = load_system_prompt()
PLAN = ["classify", "retrieve_formula", "validate_inputs", "compute", "verify", "draft"]


class EngineResult(BaseModel):
    """The engine's own output, as the web tier stores it (WorkedExample).

    The orchestrator accepts this for narration of an already-saved
    analysis. It must carry provenance (moduleKey + moduleVersion) —
    a result without provenance is refused, never narrated.
    """

    title: str = ""
    summary: str = ""
    status: str = "ok"
    inputs: list[dict] = Field(default_factory=list)
    results: list[dict] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)
    steps: list[dict] = Field(default_factory=list)
    checks: list[dict] = Field(default_factory=list)
    provenance: dict = Field(default_factory=dict)


class OrchestrateRequest(BaseModel):
    goal: str
    module_key: str | None = None
    inputs: dict | None = None
    standard_citation: str | None = None
    compute_result: EngineResult | None = None
    context: dict = Field(default_factory=dict)


class ExtractRequest(BaseModel):
    """A photo of a question + the method vocabulary it may be.

    The image is a data URL (JPEG/PNG/WebP). It is read for extraction
    only and never stored. `methods` is the caller's list of supported
    methods with their parameter names — the parameter-spec source the
    extraction vocabulary is joined against, NOT the vocabulary itself:
    the photo is transcribed first, the text is routed against the live
    catalog, and only the routed top-k reach the vision model. The
    caller list is capped only against abuse (see /extract); an empty
    list is still declined.
    """

    image: str
    methods: list[dict] = Field(default_factory=list)
    # The user's own typed notes about the photo (the image+text
    # composer): assumptions, conditions, or values the photo does not
    # show. Joins the transcribed text for routing and reaches the
    # extraction prompt as the user's own statements — never as
    # something the photo shows.
    context: str | None = None


class PickMethodRequest(BaseModel):
    """A plain-words problem + the method vocabulary it may be.

    Turn 1 (classify): `methodKey` omitted — the orchestrator picks the
    method and extracts any parameters the description already states.
    Turn N (answer): `methodKey` + `known` + the current `questionParam`
    and the user's `answer` — the orchestrator parses the answer and
    returns the updated missing list (a next question only when the answer
    was unclear). The orchestrator never guesses a value: a missing
    parameter is listed for the bulk form, and a problem that matches no
    method comes back as methodKey "unknown". `families` carries the
    choice families (methods where a type must be picked first); `code`
    is the user's design code resolved from their practice category and
    `region` its display name — code-standard pre-fills (assumed values)
    come from that code.
    """

    problem: str
    methods: list[dict] = Field(default_factory=list)
    families: list[dict] = Field(default_factory=list)
    code: str | None = None
    region: str | None = None
    methodKey: str | None = None
    known: dict = Field(default_factory=dict)
    questionParam: str | None = None
    answer: str | None = None
    asked: list[str] = Field(default_factory=list)
    # The thread's structured memory (decided method, code, decisions,
    # summary) — the classifier reads decided facts, not raw history.
    thread_memory: dict | None = None


def _citations(result: dict) -> list[str]:
    out: list[str] = []
    standard = (result.get("provenance") or {}).get("standard")
    if standard:
        out.append(standard)
    for step in result.get("steps", []) or []:
        citation = step.get("citation")
        if citation and citation not in out:
            out.append(citation)
    return out


def _normalise_result(result: dict, module_key: str | None) -> dict:
    """Bring an engine result into the web tier's WorkedExample shape.

    The engine returns snake_case provenance (module_key, module_version,
    formula_id, standard_citation) and no title; the guard's template and
    the prompt builder read camelCase (moduleKey, moduleVersion, standard).
    Without this, compute-mode templates read "Analysis — run with  v." and
    the model is told the method and standard are blank (one contributor to
    the model asking which standard applies instead of narrating). Narrate-mode
    results already carry camelCase provenance and a title — those are kept.
    """
    prov = result.get("provenance") or {}
    key = module_key or prov.get("moduleKey") or prov.get("module_key") or ""
    result["provenance"] = {
        "moduleKey": prov.get("moduleKey") or prov.get("module_key") or key,
        "moduleVersion": prov.get("moduleVersion") or prov.get("module_version") or "",
        "formulaId": prov.get("formulaId") or prov.get("formula_id") or "",
        "standard": prov.get("standard") or prov.get("standard_citation") or "",
    }
    if not result.get("title") and key:
        human = key.split(".")[-1].replace("_", " ").strip().title()
        result["title"] = human or f"Analysis ({key})"
    return result


class FollowUpRequest(BaseModel):
    """A plain-words question about a saved analysis.

    `compute_result` is the stored engine result (provenance required).
    `input_payload` is the canonical engine inputs, so a what-if can be
    re-run. `varyable` lists the top-level numeric inputs the question
    may change, one at a time, as the web tier computed them
    ({key, label, value}). `methods` lists the other calculations the
    question may switch to ({key, name, blurb} each — no parameters), so
    a follow-up asking for a different calculation can be routed instead
    of declined; when empty, that option does not exist and such a
    question is declined as before. `current_method_key` is the stored
    result's own method key, so a switch back to it is declined in code.
    """

    question: str
    compute_result: EngineResult
    input_payload: dict = Field(default_factory=dict)
    varyable: list[dict] = Field(default_factory=list)
    methods: list[dict] = Field(default_factory=list)
    current_method_key: str | None = None
    # Text of a message the user quoted with the question (a plain
    # message, or a follow-up answer — a result quote needs none, the
    # result itself is the context). Reaches only the model's prompts,
    # never the code-first routing rules.
    quoted_context: str | None = None
    # True when the question was sent with a quote on a result turn (or
    # on a what-if variation of one): the question is demonstrably about
    # the pinned result, so a why/how question that names no symbol
    # ("why is this what it is") still claims the code-built explain
    # path instead of the model. Never set by the browser for a plain
    # or follow-up quote without a variation.
    quoted_result: bool = False
    # The thread's structured memory (decided method, code, decisions,
    # summary, latest variation) — the classifier reads decided facts,
    # not raw history, so a thread that already decided a method is not
    # re-routed by a re-reading of the conversation.
    thread_memory: dict | None = None


def _narrate(
    result: dict,
    goal: str,
    explain: bool = False,
    memory_block: str | None = None,
    extra_numbers: list[float] | None = None,
) -> tuple[str, dict, bool, list[float]]:
    """Draft the narrative. Returns (narrative, narrated_by, guarded, rejected).

    guarded=True means the LLM draft failed the number guard and was
    replaced by the template — the caller should say so. `rejected` is the
    list of numbers the guard found in the draft that the engine did not
    produce; it is returned in the response so a repeated rejection is
    diagnosable instead of a black box (the draft text itself is never
    returned). explain=True is the follow-up why/how path (see
    build_user_message): teach the relationship, don't restate numbers.
    `memory_block` carries the thread's decided facts into an explain
    narration, and `extra_numbers` the variation numbers in it — the
    guard must allow exactly those (engine numbers from the thread's
    own record) alongside the stored result's numbers, or a draft
    quoting the trail would be rejected as invented.
    """
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": build_user_message(result, goal, explain=explain, memory_block=memory_block),
        },
    ]
    try:
        provider, model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed:
        return guard.template_narrative(result), {"provider": "template", "model": None}, False, []
    bad = (
        guard.check_narrative_multi(text, [result], extra=extra_numbers)
        if extra_numbers
        else guard.check_narrative(text, result)
    )
    if bad:
        return (
            guard.template_narrative(result),
            {"provider": "template", "model": None, "rejected_provider": provider},
            True,
            bad,
        )
    return text, {"provider": provider, "model": model}, False, []


def _narrate_multi(
    baseline: dict, variant: dict, change: dict, question: str
) -> tuple[str, dict, bool, list[float]]:
    """Narrate a what-if comparison. Same contract as _narrate, but the
    draft is checked against BOTH runs' numbers plus the changed value,
    and the fallback is the comparison template, not the single-run one."""
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": followup.build_comparison_message(baseline, variant, change, question),
        },
    ]
    try:
        provider, model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed:
        return (
            guard.template_comparison(baseline, variant, change),
            {"provider": "template", "model": None},
            False,
            [],
        )
    bad = guard.check_narrative_multi(
        text, [baseline, variant], extra=[change.get("newValue")]
    )
    if bad:
        return (
            guard.template_comparison(baseline, variant, change),
            {"provider": "template", "model": None, "rejected_provider": provider},
            True,
            bad,
        )
    return text, {"provider": provider, "model": model}, False, []


class ReportSectionRequest(BaseModel):
    """One compiled-report section: its label + the stored engine result."""

    label: str = ""
    compute_result: EngineResult


class ReportNarrateRequest(BaseModel):
    """A compiled report to explain in plain language for a client.

    `status` is the report's display status ("Draft", "In review",
    "Final") and is stated exactly as given in the narration — never
    upgraded. Sections without provenance, or whose stored run failed
    validation, are skipped (listed in `skipped`), never narrated.
    """

    title: str = ""
    project_name: str = ""
    status: str = "Draft"
    sections: list[ReportSectionRequest] = Field(default_factory=list)


def _narrate_report(
    title: str, project_name: str, status: str, sections: list[dict]
) -> tuple[str, dict, bool, list[float]]:
    """Narrate a whole report. Same contract as _narrate, but the draft is
    checked against EVERY section's numbers, and the fallback is the
    report template, not the single-run one."""
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": report.build_report_message(title, project_name, status, sections),
        },
    ]
    try:
        provider, model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed:
        return (
            guard.template_report_narrative(title, project_name, status, sections),
            {"provider": "template", "model": None},
            False,
            [],
        )
    bad = guard.check_narrative_multi(text, sections)
    if bad:
        return (
            guard.template_report_narrative(title, project_name, status, sections),
            {"provider": "template", "model": None, "rejected_provider": provider},
            True,
            bad,
        )
    return text, {"provider": provider, "model": model}, False, []


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "orchestrator",
        "providers": llm.configured_providers(),
        "engine_url_configured": bool(os.environ.get("COMPUTE_URL")),
        "rag": {
            "db_configured": bool(os.environ.get("SUPABASE_DB_URL")),
            "embedding_configured": bool(os.environ.get("GEMINI_API_KEY")),
        },
    }


@app.get("/providers")
def providers() -> dict:
    return {"providers": llm.configured_providers()}


@app.post("/extract")
def extract_photo(req: ExtractRequest) -> dict:
    """Read a photo of an engineering question. Extraction only.

    The photo is transcribed first, the text is routed against the live
    catalog (the same /route-methods index the text chat uses), and
    parameters are extracted for the routed top-k — so a photo of any
    live-catalog question extracts, not just the 16 bulk-form methods.
    A routed method with no bulk-form spec comes back route_only with
    its wizard href instead of a form the chat cannot build. The vision
    model names the method, the parameters with values + units, the
    stated assumptions, and what is unclear or missing. It never
    computes and never invents a value — a parameter the photo does not
    show comes back in `missing`. The caller shows the extraction to
    the user for review and editing before any solve; the solve itself
    runs through the compute engine on the normal path.
    """
    if not req.methods:
        return {
            "extraction": None,
            "extracted_by": {"provider": "none", "model": None},
            "route_only": False,
            "routed_method": None,
            "unavailable": "No supported methods were given for the extraction.",
        }
    if len(req.methods) > extract.EXTRACT_VOCABULARY_CAP:
        return {
            "extraction": None,
            "extracted_by": {"provider": "none", "model": None},
            "route_only": False,
            "routed_method": None,
            "unavailable": (
                f"Too many methods were given for the extraction "
                f"({len(req.methods)} — the limit is "
                f"{extract.EXTRACT_VOCABULARY_CAP})."
            ),
        }
    try:
        extract.validate_image_data_url(req.image)
    except ValueError as exc:
        return {
            "extraction": None,
            "extracted_by": {"provider": "none", "model": None},
            "route_only": False,
            "routed_method": None,
            "unavailable": str(exc),
        }
    try:
        result = extract.extract_from_photo_live(req.image, req.methods, req.context)
    except extract.ExtractionFailed:
        # Plain message only: the exception carries provider internals
        # (model names, LiteLLM errors) that must never reach the user.
        return {
            "extraction": None,
            "extracted_by": {"provider": "none", "model": None},
            "route_only": False,
            "routed_method": None,
            "unavailable": (
                "The photo couldn't be read. Try a clearer photo, or type the "
                "question in instead."
            ),
        }
    return {**result, "unavailable": None}


class JudgeRequest(BaseModel):
    """A written track-exam answer + the question's marking guide.

    The guide is the marking authority: each entry is one point the answer
    must state. The model picks which points are present; the fraction is
    computed server-side from those indices.
    """

    question: str
    guide: list[str]
    answer: str


@app.post("/judge")
def judge_written_answer(req: JudgeRequest) -> dict:
    """Mark a written track-exam answer against its marking guide.

    Judging only — never computing. The fraction is server-side arithmetic
    from the matched guide-point indices, so the model never invents a
    number. Any failure (no provider, unreadable reply, marks outside the
    guide) returns `unavailable` and the caller retries the submit — a
    mark is never faked, and a failed judge never consumes the attempt.
    """
    try:
        result = judge.judge_answer(req.question, req.guide, req.answer)
    except judge.JudgeFailed as exc:
        return {
            "fraction": None,
            "matched": [],
            "feedback": "",
            "judged_by": {"provider": "none", "model": None},
            "unavailable": str(exc),
        }
    return {**result, "unavailable": None}


@app.post("/transcribe")
async def transcribe_voice(file: UploadFile = File(...)) -> dict:
    """Transcribe a spoken question. Transcription only.

    Whisper returns text; the text goes back to the user for review in
    the chat composer, and the normal text-solve path handles everything
    after that. The audio is never stored. Failures are plain messages,
    never provider internals.
    """
    empty = {
        "text": "",
        "transcribed_by": {"provider": "none", "model": None},
        "unavailable": None,
    }
    try:
        data = await file.read()
        text = transcribe.transcribe_audio(data, file.content_type or "")
    except ValueError as exc:
        return {**empty, "unavailable": str(exc)}
    except transcribe.TranscriptionFailed as exc:
        return {**empty, "unavailable": str(exc)}
    return {
        "text": text,
        "transcribed_by": {"provider": "groq", "model": transcribe.MODEL},
        "unavailable": None,
    }


@app.post("/pick-method")
def pick_method(req: PickMethodRequest) -> dict:
    """Pick the method for a plain-words problem, then list what is missing.

    Turn 1 classifies the problem and extracts stated parameters; later
    turns parse each answer and return the updated missing list. The
    caller shows the missing parameters all at once, in one bulk form —
    a next question comes back only when an answer was unclear (re-ask
    that one field). When a scenario fits a family and names no type, the
    response carries a structured `choice` instead of a method. Nothing
    is ever guessed — a missing parameter is listed, an unclear answer is
    asked again, and a problem that matches no listed method comes back
    as methodKey "unknown" with the reason why. Every branch returns the
    same shape (missing, groups, assumed, choice, code, region included)
    so the caller never has to guess which fields exist.
    """
    # The full shape, so every branch — including the declines — returns
    # the same fields the caller reads.
    base_shape = {
        "methodKey": None,
        "known": {},
        "nextQuestion": None,
        "complete": False,
        "reason": "",
        "unclear": "",
        "blocked": False,
        "missing": [],
        "groups": [],
        "assumed": {},
        "choice": None,
        "routeOnly": False,
        "code": req.code,
        "region": req.region,
    }
    if not req.problem.strip():
        return {**base_shape, "unavailable": "Describe the problem first."}
    # 40, not 24: the retrieval path passes only the top-k (5), so the cap
    # rarely binds — it is the ceiling for the interim fallback, when the
    # caller passes the live catalog because no route index exists yet.
    # The catalog is 142 methods (84 live); no cap can carry it, which is
    # exactly why routing is retrieval.
    if not req.methods or len(req.methods) > 40:
        return {**base_shape, "unavailable": "No supported methods were given for the pick."}
    try:
        response, _picked_by = pick.pick(
            req.problem,
            req.methods,
            method_key=req.methodKey,
            known=req.known,
            question_param=req.questionParam,
            answer_text=req.answer,
            asked=req.asked,
            families=req.families,
            code=req.code,
            region=req.region,
            thread_memory=req.thread_memory,
        )
    except pick.PickFailed:
        return {
            **base_shape,
            "methodKey": req.methodKey,
            "known": req.known,
            "unavailable": (
                "The problem couldn't be read. Try describing it again in "
                "plain words."
            ),
        }
    return {**response, "unavailable": None}


class RouteMethodsRequest(BaseModel):
    """A plain-words question to route: the chat asks which live methods
    it may be, before it asks the classifier anything. `k` caps the
    shortlist (default 5, hard ceiling 12 — the /extract cap)."""

    question: str
    k: int | None = None


@app.post("/route-methods")
def route_methods(req: RouteMethodsRequest) -> dict:
    """Route a plain-words question to the top-k live methods.

    Retrieval over the `method_routes` index (see router.py): the chat's
    vocabulary is the live catalog, not a hardcoded list, so a new module
    + publish is a new route with no code change. Returns the shortlist
    with similarity scores, the top score, the runner-up score and the
    margin between them, and whether the route is confident — confident
    needs the top score to clear the threshold AND lead the runner-up
    by the margin, so a tie at a high score is not confident. Below
    confidence, the caller asks the user to choose instead of routing
    silently. The caller passes only these methods to /pick-method or
    /follow-up; the whole catalog never enters a prompt.
    """
    empty = {
        "methods": [],
        "topScore": 0.0,
        "secondScore": 0.0,
        "margin": 0.0,
        "confident": False,
        "retrieval": "none",
        "unavailable": None,
    }
    question = req.question.strip()
    if not question:
        return {**empty, "unavailable": "Ask a question first."}
    k = req.k if isinstance(req.k, int) and 1 <= req.k <= 12 else router.ROUTE_TOP_K
    try:
        methods, meta = router.retrieve_methods(question, k=k)
    except rag.RetrievalUnavailable as exc:
        return {**empty, "unavailable": str(exc)}
    except rag.RetrievalFailed as exc:
        return {**empty, "unavailable": str(exc)}
    return {
        **empty,
        "methods": methods,
        "topScore": meta["top_score"],
        "secondScore": meta["second_score"],
        "margin": meta["margin"],
        "confident": meta["confident"],
        "retrieval": meta["retrieval"],
    }


@app.post("/index-method-routes")
def index_method_routes() -> dict:
    """Rebuild the method route index from the live catalog.

    Same trust model as /ingest-knowledge — the web tier gates by admin
    (or the ops token, via auto-publish). Reads the live methods from
    Supabase, upserts their route rows (embedding kept when the route
    text is unchanged), deletes stale rows, embeds only the diff, and
    reports honest counts. Called by auto-publish after the catalog
    batches, and by the seed route after a methods batch.
    """
    try:
        counts = router.index_method_routes()
    except rag.RetrievalUnavailable as exc:
        return {"ok": False, "counts": None, "unavailable": str(exc)}
    except rag.RetrievalFailed as exc:
        return {"ok": False, "counts": None, "unavailable": str(exc)}
    return {"ok": True, "counts": counts, "unavailable": None}


class SummariseThreadRequest(BaseModel):
    """A thread's structured memory + recent user questions, to summarise
    in at most 3 sentences. The summary carries decisions and questions
    only — never a number (the structured record carries every number)."""

    memory: dict = Field(default_factory=dict)
    recent_questions: list[str] = Field(default_factory=list)


@app.post("/summarise-thread")
def summarise_thread(req: SummariseThreadRequest) -> dict:
    """Summarise a thread for compaction: the prose half of thread memory.

    The client calls this lazily, when a thread crosses the compaction
    threshold and its stored summary is stale. The summary is kept
    ALONGSIDE the structured record, never instead of it — the record is
    what lets a fresh context get up to speed exactly. A model reply
    containing a digit is rejected in code and replaced by the
    deterministic brief, so the summary can never drift a number. Never
    raises for a bad model reply: the brief is always the fallback.
    """
    text, by = summary.summarise_thread(req.memory, req.recent_questions)
    return {"summary": text, "summarised_by": by, "unavailable": None}


def _followup_unavailable(empty: dict, message: str) -> dict:
    """A follow-up that could not be answered, WITH words attached.

    The `unavailable` field alone was not enough: the web tier accepted
    a 200 with an empty answer as a success, so an engine-down what-if
    or a failed classify rendered as a silent empty bubble (live
    failure 2026-12-04). The answer carries the plain message and the
    kind is "declined", so any caller that only reads kind/answer —
    not `unavailable` — still shows the reason instead of silence.
    """
    return {**empty, "kind": "declined", "answer": message, "unavailable": message}


@app.post("/follow-up")
def follow_up(req: FollowUpRequest) -> dict:
    """Answer a plain-words question about a saved analysis.

    explain — narrate from the stored trace only. whatif — validate the
    proposed change in code, re-run the ENGINE on the modified inputs,
    and narrate the baseline-vs-variant comparison (guarded against both
    runs). new_calculation — the question asks for a DIFFERENT
    calculation than the stored result: the classifier's key is validated
    in code, and the response is routing only (no engine call, no numbers
    invented) — the caller opens the picked calculation with the stored
    inputs carried over. declined — the question needs something the
    engine cannot answer; the reason is the answer, and nothing is
    guessed. The response carries the variant result (when a what-if ran)
    so the caller can show the comparison and offer to save it as a
    variation.
    """
    empty = {
        "kind": None,
        "answer": "",
        "answered_by": {"provider": "none", "model": None},
        "guarded": False,
        "citations": [],
        "change": None,
        "methodKey": None,
        "variant": None,
        "unavailable": None,
    }
    question = req.question.strip()
    if not question:
        return _followup_unavailable(empty, "Ask a question about this result first.")
    baseline = _normalise_result(req.compute_result.model_dump(), None)
    provenance = baseline.get("provenance") or {}
    if not provenance.get("moduleKey") or not provenance.get("moduleVersion"):
        return _followup_unavailable(empty, "The stored result has no provenance, so it cannot be discussed.")
    if baseline.get("status") == "validation_error":
        return _followup_unavailable(empty, "The stored run failed validation, so there is nothing to discuss.")
    module_key = provenance.get("moduleKey")
    varyable = [
        v for v in req.varyable
        if isinstance(v, dict) and isinstance(v.get("value"), (int, float))
    ]
    headline = [
        f"{r.get('label') or r.get('key')}: {r['value']:g} {r.get('unit') or ''}"
        for r in baseline.get("results", []) or []
        if r.get("classification") == "result" and isinstance(r.get("value"), (int, float))
    ]
    # A question about the thread's own variation history is answered in
    # code, from the structured record — before the classifier is even
    # consulted, like the simplify rule. The stored result alone holds
    # no variation, so a model asked "what was the first variation?"
    # could only say it is not present (live failure 2026-12-04); the
    # record holds the whole trail, and quoting it needs no model.
    recalled = followup.recall_variations(question, req.thread_memory)
    if recalled is not None:
        return {
            **empty,
            "kind": "explain",
            "answer": recalled,
            "answered_by": {"provider": "code", "model": None},
            "citations": _citations(baseline),
        }
    try:
        # The quoted message text, when the question was sent with a
        # quote on a plain message or a follow-up answer (a result
        # quote sends none — the result itself is the context). Capped:
        # the web tier already truncates to 500 chars; the cap here is
        # defence in depth. It reaches classify() only as a labelled
        # section in the model's user text — the code-first rules run
        # on the question alone. The combined question below carries it
        # into the narration prompts (and the code-built explain
        # helpers, which read symbols from it) so the model knows what
        # "this" refers to; the number guard still checks every number
        # in a draft against the stored result's trace.
        quoted_context = (req.quoted_context or "").strip()[:1000] or None
        question_for_model = (
            question + "\n\nQuoted message the user is asking about:\n" + quoted_context
            if quoted_context
            else question
        )
        classified, classified_by = followup.classify(
            question, headline, varyable,
            methods=req.methods, current_method_key=req.current_method_key,
            quoted_context=quoted_context, quoted_result=req.quoted_result,
            thread_memory=req.thread_memory,
        )
    except followup.FollowUpFailed:
        # Plain message only — the exception carries provider internals.
        return _followup_unavailable(
            empty, "The question couldn't be read. Try asking it again in plain words."
        )
    kind = classified["kind"]
    if kind == "declined":
        return {
            **empty,
            "kind": "declined",
            "answer": classified["reason"]
            or "That question can't be answered from this result.",
            "answered_by": classified_by,
        }
    if kind == "new_calculation":
        # Routing only — no engine call, no numbers invented. The caller
        # opens the picked calculation with the stored inputs carried
        # over; the user confirms in the bulk form before it solves.
        # The key was already validated in code by classify(); look the
        # display name up from the caller's own list, never the model.
        method_key = classified.get("methodKey")
        method = next(
            (m for m in req.methods if isinstance(m, dict) and m.get("key") == method_key),
            None,
        )
        name = (method or {}).get("name") or method_key
        return {
            **empty,
            "kind": "new_calculation",
            "methodKey": method_key,
            "reason": classified["reason"] or "",
            "answer": (
                f"That asks for the {name} calculation — I'll open it with "
                "this result's values carried over."
            ),
            "answered_by": classified_by,
        }
    if kind == "simplify":
        # One short summary, built deterministically from the stored result
        # only — plain-words meaning + headline numbers, no worked steps,
        # no new computation, no LLM draft to fail the guard and duplicate
        # itself. The full answer stays on screen above; this is the short
        # version of it, not a second full answer.
        return {
            **empty,
            "kind": "simplify",
            "answer": guard.template_simple_summary(baseline),
            "answered_by": {"provider": "template", "model": None},
            "guarded": False,
            "citations": _citations(baseline),
        }
    if kind == "explain":
        # Never assert a value for a quantity no calculation produced:
        # the number guard cannot catch it, because the invented value is
        # usually borrowed from a different quantity the result DID
        # produce (live failure 2026-12-04: "V_Rd = 60 kN" on a beam
        # whose only shear number is V_max). Say plainly it was not
        # computed, and offer the check that would produce it.
        uncomputed = followup.uncomputed_symbols(question_for_model, baseline)
        if uncomputed:
            sym = uncomputed[0]
            check = followup.check_for_symbol(sym)
            if check is not None:
                noun, ask_phrase = check
                answer = (
                    f"This result doesn't include {sym} — no {noun} has been run "
                    f"for this result, so there is no {sym} to explain. Ask me to "
                    f"{ask_phrase} and I'll open it with this result's values "
                    "carried over."
                )
            else:
                answer = (
                    f"This result doesn't include {sym} — no calculation producing "
                    f"it has been run, so there is no {sym} to explain. Say which "
                    "calculation you want and I'll open it."
                )
            return {
                **empty,
                "kind": "declined",
                "answer": answer,
                "answered_by": classified_by,
            }
        # First, the code-built explanation from the stored trace: when
        # the asked value is composed of two other headline values, the
        # answer is the composition itself, quoted from the engine's own
        # numbers — no model call, so a model that re-derives the numbers
        # instead of quoting them (live failure 2026-12-04: V_s 47.36,
        # V_Rd 121.14) cannot turn the explanation into a guarded
        # fallback with no breakdown at all. Only when the trace has no
        # such composition does the question go to the LLM narration.
        traced = followup.explain_from_trace(question_for_model, baseline, quoted_result=req.quoted_result)
        if traced is not None:
            return {
                **empty,
                "kind": "explain",
                "answer": traced,
                "answered_by": {"provider": "code", "model": None},
                "guarded": False,
                "citations": _citations(baseline),
            }
        # The narration also carries the thread's decided facts, so a
        # why/how question that touches the variation trail ("why did the
        # moment go up after I changed the steel?") can be answered from
        # the record — and the guard allows the trail's own numbers, so
        # a draft quoting them is not rejected as invented.
        memory_block = structured.format_thread_memory(req.thread_memory)
        variation_numbers = structured.variation_numbers(req.thread_memory)
        narrative, narrated_by, guarded, rejected = _narrate(
            baseline,
            question_for_model,
            explain=True,
            memory_block=memory_block or None,
            extra_numbers=variation_numbers or None,
        )
        return {
            **empty,
            "kind": "explain",
            "answer": narrative,
            "answered_by": narrated_by,
            "guarded": guarded,
            "citations": _citations(baseline),
            "rejected_numbers": rejected,
        }
    # whatif — validate the change in code before spending a compute call.
    change, error = followup.validate_change(classified.get("change"), varyable, req.input_payload)
    if error:
        return {**empty, "kind": "declined", "answer": error, "answered_by": classified_by}
    key = change["key"]
    new_value = change["value"]
    current = next(v["value"] for v in varyable if v["key"] == key)
    full_change = {
        "key": key,
        "label": next(
            (v.get("label") or key for v in varyable if v["key"] == key), key
        ),
        "oldValue": current,
        "newValue": new_value,
    }
    new_inputs = followup.apply_change(req.input_payload, key, new_value)
    try:
        variant = _normalise_result(
            compute_client.compute(
                module_key, new_inputs, provenance.get("standard") or None
            ),
            module_key,
        )
    except compute_client.EngineUnreachable:
        # Plain message only — str(exc) carries httpx internals.
        return _followup_unavailable(
            empty,
            "The compute engine couldn't be reached — it may be waking up "
            "after idle. Try again in a minute.",
        )
    except compute_client.EngineError as exc:
        return _followup_unavailable(empty, str(exc))
    if variant.get("status") not in ("ok", "anomaly"):
        return _followup_unavailable(empty, "The engine could not run these inputs.")
    # A variant that shares no headline result with the baseline has
    # nothing to compare — the table would be all "—". Say so in words
    # instead of returning a comparison with no numbers (live failure
    # 2026-12-04: four what-ifs showed dashes and no explanation).
    base_keys = {
        r.get("key")
        for r in baseline.get("results", []) or []
        if r.get("classification") == "result"
    }
    var_keys = {
        r.get("key")
        for r in variant.get("results", []) or []
        if r.get("classification") == "result"
    }
    if not (base_keys & var_keys):
        return _followup_unavailable(
            empty,
            "The change ran, but the engine returned no numbers to compare "
            "with the original — try again in a minute.",
        )
    narrative, narrated_by, guarded, rejected = _narrate_multi(
        baseline, variant, full_change, question_for_model
    )
    return {
        **empty,
        "kind": "whatif",
        "answer": narrative,
        "answered_by": narrated_by,
        "guarded": guarded,
        "citations": list(dict.fromkeys(_citations(baseline) + _citations(variant))),
        "change": full_change,
        "variant": variant,
        "rejected_numbers": rejected,
    }


@app.post("/narrate-report")
def narrate_report(req: ReportNarrateRequest) -> dict:
    """Explain a compiled report in plain language for a non-engineer client.

    One narration over every section's stored engine result, guarded
    against all of them at once. A section without provenance, or whose
    stored run failed validation, is skipped (listed in `skipped`) rather
    than narrated. The report's review status is stated exactly as given.
    """
    empty = {
        "narrative": "",
        "narrated_by": {"provider": "none", "model": None},
        "guarded": False,
        "citations": [],
        "skipped": [],
        "unavailable": None,
    }
    title = req.title.strip() or "Report"
    sections: list[dict] = []
    skipped: list[dict] = []
    for section in req.sections:
        label = section.label.strip() or "Section"
        result = _normalise_result(section.compute_result.model_dump(), None)
        result["label"] = label
        provenance = result.get("provenance") or {}
        if not provenance.get("moduleKey") or not provenance.get("moduleVersion"):
            skipped.append({"label": label, "reason": "The section has no provenance, so it cannot be narrated."})
            continue
        if result.get("status") == "validation_error":
            skipped.append({"label": label, "reason": "The section's stored run failed validation, so there is nothing to narrate."})
            continue
        sections.append(result)
    if not sections:
        return {**empty, "skipped": skipped, "unavailable": "There is nothing in this report that can be narrated yet."}
    narrative, narrated_by, guarded, rejected = _narrate_report(
        title, req.project_name.strip(), req.status.strip() or "Draft", sections
    )
    citations: list[str] = []
    for section in sections:
        for c in _citations(section):
            if c not in citations:
                citations.append(c)
    return {
        **empty,
        "narrative": narrative,
        "narrated_by": narrated_by,
        "guarded": guarded,
        "citations": citations,
        "skipped": skipped,
        "rejected_numbers": rejected,
    }


class AskStandardsRequest(BaseModel):
    question: str
    standard_code: str | None = None
    domain: str | None = None


@app.post("/ask-standards")
def ask_standards(req: AskStandardsRequest) -> dict:
    """Answer a question about the standards, from the library only.

    Retrieval (pgvector over knowledge_chunks, keyword fallback) feeds a
    LangChain chain — retrieve -> draft -> verify — and the answer is
    guarded against the retrieved passages. A question the passages do
    not cover is declined, never answered from general knowledge.
    """
    empty = {
        "kind": "declined",
        "answer": "",
        "answered_by": {"provider": "none", "model": None},
        "guarded": False,
        "citations": [],
        "retrieved": 0,
        "retrieval": "none",
        "unavailable": None,
    }
    question = req.question.strip()
    if not question:
        return {**empty, "unavailable": "Ask a question about the standards first."}
    try:
        result = rag.ask(
            question,
            standard_code=(req.standard_code or "").strip() or None,
            domain=(req.domain or "").strip() or None,
        )
    except rag.RetrievalUnavailable as exc:
        return {**empty, "unavailable": str(exc)}
    except rag.RetrievalFailed as exc:
        return {**empty, "unavailable": str(exc)}
    return {**empty, **result}


@app.post("/ingest-knowledge")
def ingest_knowledge() -> dict:
    """Rebuild the standards search index from the reference library.

    Same trust model as the other orchestrator endpoints — the web tier
    gates by admin. Content rows are stored even when embedding fails,
    so keyword search keeps working; the counts say so honestly.
    """
    try:
        counts = rag.ingest()
    except rag.RetrievalUnavailable as exc:
        return {"ok": False, "counts": None, "unavailable": str(exc)}
    except rag.RetrievalFailed as exc:
        return {"ok": False, "counts": None, "unavailable": str(exc)}
    return {"ok": True, "counts": counts, "unavailable": None}


@app.post("/orchestrate")
def orchestrate(req: OrchestrateRequest) -> dict:
    goal = req.goal.strip()
    if not goal:
        return {
            "plan": PLAN,
            "selected": None,
            "citations": [],
            "compute_calls": [],
            "narrative": "",
            "narrated_by": {"provider": "none", "model": None},
            "guarded": False,
            "goal": req.goal,
            "unavailable": "No goal was given.",
        }

    # 1-2. Classify + retrieve: the module is named by the caller; the
    # citation set comes from the engine's own steps and provenance.
    if req.compute_result is not None:
        result = _normalise_result(req.compute_result.model_dump(), None)
        provenance = result.get("provenance") or {}
        if not provenance.get("moduleKey") or not provenance.get("moduleVersion"):
            return {
                "plan": PLAN,
                "selected": None,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": "The stored result has no provenance, so it cannot be narrated.",
            }
        if result.get("status") == "validation_error":
            return {
                "plan": PLAN,
                "selected": provenance.get("moduleKey"),
                "citations": _citations(result),
                "compute_calls": [
                    {"module_key": provenance.get("moduleKey"), "status": "reused"}
                ],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": "The stored run failed validation, so there is nothing to narrate.",
            }
        compute_calls = [{"module_key": provenance.get("moduleKey"), "status": "reused"}]
        selected = provenance.get("moduleKey")
    else:
        if not req.module_key or req.inputs is None:
            return {
                "plan": PLAN,
                "selected": None,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": "Give a module and inputs, or a stored engine result, to narrate.",
            }
        # Validate the module exists before spending a compute call.
        try:
            modules = compute_client.list_modules()
        except compute_client.EngineUnreachable as exc:
            return {
                "plan": PLAN,
                "selected": req.module_key,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": str(exc),
            }
        known = {m.get("key") for m in modules}
        if req.module_key not in known:
            return {
                "plan": PLAN,
                "selected": None,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": f"Unknown module: {req.module_key}.",
            }
        # 3. Compute — the engine, never the LLM.
        try:
            result = _normalise_result(
                compute_client.compute(
                    req.module_key, req.inputs, req.standard_citation
                ),
                req.module_key,
            )
        except compute_client.EngineError as exc:
            return {
                "plan": PLAN,
                "selected": req.module_key,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": str(exc),
            }
        if result.get("status") not in ("ok", "anomaly"):
            return {
                "plan": PLAN,
                "selected": req.module_key,
                "citations": [],
                "compute_calls": [{"module_key": req.module_key, "status": "failed"}],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": "The engine could not run these inputs.",
            }
        compute_calls = [{"module_key": req.module_key, "status": "ok"}]
        selected = req.module_key

    # 4. Verify: failed engine checks are surfaced to the narrative, never hidden.
    # 5. Draft: LLM words only, over engine numbers only, with the guard.
    narrative, narrated_by, guarded, rejected = _narrate(result, goal)
    return {
        "plan": PLAN,
        "selected": selected,
        "citations": _citations(result),
        "compute_calls": compute_calls,
        "narrative": narrative,
        "narrated_by": narrated_by,
        "guarded": guarded,
        "rejected_numbers": rejected,
        "goal": goal,
        "unavailable": None,
    }
