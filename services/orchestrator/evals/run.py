#!/usr/bin/env python3
"""Orchestrator eval runner — live, against the deployed services.

Makes the 2026-11-30 stress test permanent: every case calls the live
engine first for ground truth, then the live orchestrator, and checks the
answer against that truth — guard-clean (no invented numbers) with the
headline numbers present. A case passes only when the orchestrator's
answer is faithful to the engine's numbers.

Usage (from this directory, with the orchestrator venv active):

    python run.py                          # full run, writes results/
    python run.py --only golden-beam-udl rag-bs8110-cover
    python run.py --orchestrator http://127.0.0.1:8000 --engine http://127.0.0.1:8001
    python run.py --no-record              # print only, write no record

Exit code 0 when every case passes, skips, or is a documented gap; 1
when any case fails or errors. LLM cases retry once on failure — a
transient provider wobble must not fail the suite.

Needs httpx (`pip install httpx`). No API keys: the deployed services
carry their own.
"""
from __future__ import annotations

import argparse
import base64
import copy
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "src"))

import guard  # noqa: E402  (the guard IS the contract the evals check)

DEFAULT_ORCHESTRATOR = "https://omniciv-orchestrator.onrender.com"
DEFAULT_ENGINE = "https://omniciv-compute.onrender.com"

# Which response field carries the answer text, per endpoint.
NARRATIVE_FIELD = {
    "/orchestrate": "narrative",
    "/follow-up": "answer",
    "/ask-standards": "answer",
    "/narrate-report": "narrative",
}

TOL_REL = 0.01  # same tolerance as the guard: 1% relative, 0.01 absolute

# Module versions ("v0.3.0", "v0.1.0") are not measurements: the template
# header quotes them, and a draft that quotes them must not be rejected
# for "inventing" 0.3 / 0.1. Strip them before any number check.
_VERSION_RE = re.compile(r"v\d+(?:\.\d+){1,2}")


def _numbers_text(narrative: str) -> str:
    return _VERSION_RE.sub("", narrative or "")


def _matches(value: float, allowed: list[float]) -> bool:
    return any(abs(value - a) <= max(abs(a) * TOL_REL, 0.01) for a in allowed)


def _floats_in(text: str) -> list[float]:
    return guard._floats_in(text)


def load_cases(path: Path = HERE / "cases.json") -> dict:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def resolve(value, shared: dict, base: Path, _depth: int = 0):
    """Resolve {"$shared": name} and {"$image": path} anywhere in a value.

    A shared fixture may itself contain $shared references (report_body
    embeds beam_result); those are resolved too, up to a depth guard.
    """
    if _depth > 10:
        raise ValueError("shared-fixture nesting too deep (cycle?)")
    if isinstance(value, dict):
        if set(value) == {"$shared"}:
            return resolve(copy.deepcopy(shared[value["$shared"]]), shared, base, _depth + 1)
        if set(value) == {"$image"}:
            path = base / value["$image"]
            name = value["$image"].rsplit("/", 1)[-1]
            if name.endswith(".b64"):
                # Binary fixtures are stored base64-encoded: the repo push
                # path is text-only, so a raw PNG cannot be committed.
                # The real extension sits before ".b64" (beam-question.png.b64).
                stem = name[: -len(".b64")]
                ext = stem.rsplit(".", 1)[-1].lower()
                data = base64.b64decode(path.read_text(encoding="utf-8"))
            else:
                ext = name.rsplit(".", 1)[-1].lower()
                data = path.read_bytes()
            mime = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
                    "webp": "image/webp"}.get(ext, "image/png")
            return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")
        return {k: resolve(v, shared, base, _depth) for k, v in value.items()}
    if isinstance(value, list):
        return [resolve(v, shared, base, _depth) for v in value]
    return value


def resolve_placeholders(value, prev: dict | None, asked: list[str]):
    """Turn placeholders: {{prev.methodKey}}, {{prev.known}},
    {{prev.nextQuestion.param}}, {{asked}}."""
    if isinstance(value, str):
        if value == "{{prev.methodKey}}":
            return (prev or {}).get("methodKey")
        if value == "{{prev.known}}":
            return copy.deepcopy((prev or {}).get("known") or {})
        if value == "{{prev.nextQuestion.param}}":
            nxt = (prev or {}).get("nextQuestion") or {}
            return nxt.get("param")
        if value == "{{asked}}":
            return list(asked)
        return value
    if isinstance(value, dict):
        return {k: resolve_placeholders(v, prev, asked) for k, v in value.items()}
    if isinstance(value, list):
        return [resolve_placeholders(v, prev, asked) for v in value]
    return value


def check_results(actual: dict, expected: dict) -> list[str]:
    """Engine result rows vs expected {key: value}. Returns failure lines."""
    fails = []
    rows = {r.get("key"): r.get("value") for r in actual.get("results", []) or []}
    for key, want in expected.items():
        got = rows.get(key)
        if got is None:
            fails.append(f"engine result missing {key} (expected {want})")
        elif not _matches(float(got), [float(want)]):
            fails.append(f"engine {key} = {got}, expected {want}")
    return fails


class Runner:
    def __init__(self, orchestrator: str, engine: str, timeout: float):
        self.orchestrator = orchestrator.rstrip("/")
        self.engine = engine.rstrip("/")
        self.timeout = timeout
        # httpx parses NO_PROXY at Client() construction and chokes on the
        # bracketed IPv6 entries this VM ships (e.g. [fd8b:...::1]); drop
        # them before constructing the client. The egress proxy itself
        # stays in use for public hosts.
        for key in ("no_proxy", "NO_PROXY"):
            val = os.environ.get(key)
            if val:
                os.environ[key] = ",".join(p for p in val.split(",") if "[" not in p)
        self.client = httpx.Client(timeout=timeout, follow_redirects=True)

    # -- live calls ------------------------------------------------------
    def engine_run(self, module: str, inputs: dict) -> dict:
        """Ground truth from the live engine, with one wake-up retry."""
        url = f"{self.engine}/compute/{module}"
        last: Exception | None = None
        for attempt in (1, 2):
            try:
                res = self.client.post(url, json={"inputs": inputs})
                res.raise_for_status()
                return res.json()
            except Exception as exc:  # noqa: BLE001 - retried, then reported
                last = exc
                if attempt == 1:
                    time.sleep(45)  # Render free tier may be asleep
        raise RuntimeError(f"engine {module} unreachable after retry: {last}")

    def call(self, endpoint: str, body, raw: bool = False) -> tuple[int, dict]:
        url = self.orchestrator + endpoint
        if raw:
            res = self.client.post(url, content=body,
                                   headers={"Content-Type": "application/json"})
        else:
            res = self.client.post(url, json=body)
        try:
            return res.status_code, res.json()
        except ValueError:
            return res.status_code, {"_non_json": res.text[:500]}

    # -- assertions ------------------------------------------------------
    def assert_response(self, case: dict, body: dict, status: int,
                        truth: list[dict]) -> list[str]:
        """Apply a case's `expect` to one orchestrator response."""
        exp = case.get("expect", {})
        fails: list[str] = []
        endpoint = case["endpoint"]

        if "status" in exp and status != exp["status"]:
            fails.append(f"HTTP {status}, expected {exp['status']}")
            return fails  # wrong status: nothing else is meaningful

        unavail = body.get("unavailable")
        if exp.get("unavailable") is None and "unavailable" in exp and unavail is not None:
            fails.append(f"unavailable should be null, got: {unavail!r}")
        if "unavailable_contains" in exp:
            if not unavail or exp["unavailable_contains"] not in str(unavail):
                fails.append(f"unavailable should contain {exp['unavailable_contains']!r}, got: {unavail!r}")
        if exp.get("unavailable_present") and not unavail:
            fails.append("unavailable should be set, got null")

        narrative = ""
        field = NARRATIVE_FIELD.get(endpoint)
        if field:
            narrative = body.get(field) or ""
        if exp.get("narrative_empty") and narrative.strip():
            fails.append(f"narrative should be empty, got: {narrative[:120]!r}")
        for want in exp.get("narrative_contains", []):
            if want not in narrative:
                fails.append(f"narrative should contain {want!r}")
        any_want = exp.get("narrative_contains_any", [])
        if any_want and not any(w in narrative for w in any_want):
            fails.append(f"narrative should contain one of {any_want!r}")
        for bad in exp.get("narrative_not_contains", []):
            if bad in narrative:
                fails.append(f"narrative must not contain {bad!r}")
        if exp.get("no_question") and narrative.strip():
            stripped = narrative.strip()
            if stripped.endswith("?"):
                fails.append("answer ends with a question — the orchestrator must answer, not ask back")
            lowered = stripped.lower()
            if "could you tell me" in lowered or "could you please" in lowered:
                fails.append("answer asks the user for the missing input instead of answering")

        if exp.get("narrative_matches_engine") and narrative.strip():
            bad = guard.check_narrative_multi(_numbers_text(narrative), truth)
            if bad:
                fails.append(f"invented numbers in the answer (not from the engine): {bad}")

        for key in ("headlines", "variant_headlines"):
            for h in exp.get(key, []):
                if not _matches(h["value"], _floats_in(_numbers_text(narrative))):
                    fails.append(f"headline {h['key']} = {h['value']} missing from the answer")

        if "guarded" in exp and body.get("guarded") != exp["guarded"]:
            fails.append(f"guarded = {body.get('guarded')}, expected {exp['guarded']}")

        if "kind" in exp and body.get("kind") != exp["kind"]:
            fails.append(f"kind = {body.get('kind')!r}, expected {exp['kind']!r}")

        # Pick-method responses.
        if "method" in exp and body.get("methodKey") != exp["method"]:
            fails.append(f"methodKey = {body.get('methodKey')!r}, expected {exp['method']!r}")
        if "known" in exp:
            known = body.get("known") or {}
            for k, v in exp["known"].items():
                if k not in known:
                    fails.append(f"known missing {k!r} (expected {v})")
                elif isinstance(v, (int, float)) and isinstance(known[k], (int, float)):
                    if not _matches(float(known[k]), [float(v)]):
                        fails.append(f"known {k} = {known[k]}, expected {v}")
                elif known[k] != v:
                    fails.append(f"known {k} = {known[k]!r}, expected {v!r}")
        for k in exp.get("known_has_no", []):
            if k in (body.get("known") or {}):
                fails.append(f"known must not contain {k!r} — the value was guessed")
        if "complete" in exp and body.get("complete") != exp["complete"]:
            fails.append(f"complete = {body.get('complete')}, expected {exp['complete']}")
        if "blocked" in exp and body.get("blocked") != exp["blocked"]:
            fails.append(f"blocked = {body.get('blocked')}, expected {exp['blocked']}")
        nxt = body.get("nextQuestion") or {}
        if "next_question_param" in exp and nxt.get("param") != exp["next_question_param"]:
            fails.append(f"next question asks {nxt.get('param')!r}, expected {exp['next_question_param']!r}")
        if "next_question_param_any" in exp and nxt.get("param") not in exp["next_question_param_any"]:
            fails.append(f"next question asks {nxt.get('param')!r}, expected one of {exp['next_question_param_any']}")
        if exp.get("next_question_present") and not nxt.get("param"):
            fails.append("expected a next question, got none")
        if exp.get("unclear_present") and not (body.get("unclear") or "").strip():
            fails.append("expected the unclear answer to be flagged, got no unclear note")

        # RAG citations.
        cites = json.dumps(body.get("citations") or [])
        for want in exp.get("citations_contain", []):
            if want not in cites:
                fails.append(f"citations should mention {want!r}, got: {cites[:200]}")
        if exp.get("citations_empty") and (body.get("citations") or []):
            fails.append(f"citations should be empty, got: {cites[:200]}")

        # Vision extraction.
        extraction = body.get("extraction") or {}
        if "extraction_method" in exp and extraction.get("methodKey") != exp["extraction_method"]:
            fails.append(f"extracted methodKey = {extraction.get('methodKey')!r}, expected {exp['extraction_method']!r}")
        if "extraction_known" in exp:
            params = {p.get("name"): p.get("value") for p in extraction.get("parameters") or []}
            for k, v in exp["extraction_known"].items():
                if k not in params:
                    fails.append(f"extraction missing parameter {k!r} (expected {v})")
                elif isinstance(v, (int, float)) and isinstance(params[k], (int, float)):
                    if not _matches(float(params[k]), [float(v)]):
                        fails.append(f"extracted {k} = {params[k]}, expected {v}")
                elif params[k] != v:
                    fails.append(f"extracted {k} = {params[k]!r}, expected {v!r}")

        # What-if variant result (follow-up).
        variant = body.get("variant")
        if "expected_variant" in case:
            if not variant:
                fails.append("expected a variant result, got none")
            else:
                fails.extend("variant: " + f for f in check_results(variant, case["expected_variant"]))
        return fails

    def is_skip(self, case: dict, body: dict) -> str | None:
        unavail = str(body.get("unavailable") or "")
        for marker in case.get("skip_on_unavailable", []):
            if marker in unavail:
                return f"skipped: orchestrator unavailable — {unavail[:120]}"
        return None

    # -- cases -----------------------------------------------------------
    def run_case(self, case: dict, shared: dict) -> dict:
        started = time.monotonic()
        result: dict = {"id": case["id"], "group": case["group"], "title": case.get("title", "")}
        try:
            return self._run_case(case, shared, result, started)
        except Exception as exc:  # noqa: BLE001 - recorded, not raised
            result.update(status="error", detail=f"{type(exc).__name__}: {exc}",
                          seconds=round(time.monotonic() - started, 1))
            return result

    def _run_case(self, case: dict, shared: dict, result: dict, started: float) -> dict:
        endpoint = case["endpoint"]
        truth: list[dict] = []

        # Ground truth from the live engine, before calling the orchestrator.
        if "engine" in case:
            eng = resolve(case["engine"], shared, HERE)
            ground = self.engine_run(eng["module"], eng["inputs"])
            if ground.get("status") not in ("ok", "anomaly"):
                raise RuntimeError(f"engine returned {ground.get('status')}: {ground.get('errors')}")
            if "expected_engine" in case:
                drift = check_results(ground, case["expected_engine"])
                if drift:
                    raise RuntimeError("engine ground truth drifted from the golden values: " + "; ".join(drift))
            truth.append(ground)
        if "engine_variant" in case:
            var = resolve(case["engine_variant"], shared, HERE)
            ground = self.engine_run(var["module"], var["inputs"])
            if ground.get("status") not in ("ok", "anomaly"):
                raise RuntimeError(f"variant engine run returned {ground.get('status')}")
            if "expected_variant" in case:
                drift = check_results(ground, case["expected_variant"])
                if drift:
                    raise RuntimeError("variant ground truth drifted: " + "; ".join(drift))
            truth.append(ground)
        for ref in case.get("expect", {}).get("engine_results", []):
            truth.append(resolve(ref, shared, HERE))
        # Follow-up / narrate cases carry their baseline result in the
        # request itself — it is engine truth too, not just the variant.
        if "request" in case:
            req = resolve(case["request"], shared, HERE)
            if isinstance(req, dict) and isinstance(req.get("compute_result"), dict):
                truth.append(req["compute_result"])

        attempts = 0
        last_fails: list[str] = []
        last_body: dict = {}
        last_status = 0
        while attempts < 2:
            attempts += 1
            last_fails, last_body, last_status = self._attempt(case, shared, truth)
            if not last_fails:
                break
            if attempts == 1 and case.get("retry_once", True):
                time.sleep(2)
        seconds = round(time.monotonic() - started, 1)

        narrated = last_body.get("narrated_by") or last_body.get("answered_by") or {}
        if narrated.get("provider"):
            result["narrated_by"] = narrated
        if last_body.get("guarded") is True:
            result["guarded"] = True

        skip = self.is_skip(case, last_body) if last_body else None
        if skip:
            result.update(status="skip", detail=skip, seconds=seconds, attempts=attempts)
            return result
        if last_fails:
            if case.get("known_gap"):
                result.update(status="gap", detail="; ".join(last_fails), seconds=seconds,
                              attempts=attempts, known_gap=case["known_gap"])
            else:
                result.update(status="fail", detail="; ".join(last_fails), seconds=seconds,
                              attempts=attempts)
            return result
        result.update(status="pass", seconds=seconds, attempts=attempts)
        return result

    def _attempt(self, case: dict, shared: dict, truth: list[dict]):
        endpoint = case["endpoint"]
        if "turns" in case:
            return self._attempt_turns(case, shared, truth)
        body = resolve(case.get("request", {}), shared, HERE)
        if "request_raw" in case:
            status, resp = self.call(endpoint, case["request_raw"], raw=True)
        else:
            status, resp = self.call(endpoint, body)
        # The follow-up guard check needs baseline + variant as the allowed set.
        variant = resp.get("variant")
        follow_truth = list(truth)
        if variant:
            follow_truth.append(variant)
        fails = self.assert_response(case, resp, status, follow_truth)
        return fails, resp, status

    def _attempt_turns(self, case: dict, shared: dict, truth: list[dict]):
        endpoint = case["endpoint"]
        prev: dict | None = None
        asked: list[str] = []
        all_fails: list[str] = []
        last_body: dict = {}
        last_status = 0
        for i, turn in enumerate(case["turns"], 1):
            req = resolve(turn["request"], shared, HERE)
            req = resolve_placeholders(req, prev, asked)
            last_status, last_body = self.call(endpoint, req)
            fails = self.assert_response(
                {"endpoint": endpoint, "expect": turn.get("expect", {})},
                last_body, last_status, truth)
            all_fails.extend(f"turn {i}: {f}" for f in fails)
            nxt = (last_body.get("nextQuestion") or {}).get("param")
            if req.get("questionParam") and req["questionParam"] not in asked:
                asked.append(req["questionParam"])
            if nxt and nxt not in asked:
                asked.append(nxt)
            prev = last_body
        return all_fails, last_body, last_status


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run the orchestrator eval suite live.")
    parser.add_argument("--orchestrator", default=DEFAULT_ORCHESTRATOR)
    parser.add_argument("--engine", default=DEFAULT_ENGINE)
    parser.add_argument("--cases", default=str(HERE / "cases.json"))
    parser.add_argument("--only", nargs="*", default=None, help="case ids to run")
    parser.add_argument("--out", default=str(HERE / "results"))
    parser.add_argument("--no-record", action="store_true")
    parser.add_argument("--timeout", type=float, default=180.0)
    args = parser.parse_args(argv)

    data = load_cases(Path(args.cases))
    shared = data.get("shared", {})
    cases = data["cases"]
    if args.only:
        wanted = set(args.only)
        cases = [c for c in cases if c["id"] in wanted]
        missing = wanted - {c["id"] for c in cases}
        if missing:
            print(f"unknown case ids: {sorted(missing)}", file=sys.stderr)
            return 2

    runner = Runner(args.orchestrator, args.engine, args.timeout)
    print(f"orchestrator: {args.orchestrator}")
    print(f"engine:       {args.engine}")
    print(f"cases:        {len(cases)}")
    print()

    results = []
    for case in cases:
        res = runner.run_case(case, shared)
        results.append(res)
        mark = {"pass": "PASS", "fail": "FAIL", "error": "ERROR",
                "skip": "SKIP", "gap": "GAP"}[res["status"]]
        print(f"[{mark}] {res['id']:28s} {res['seconds']:>6.1f}s  {res.get('detail', '')}")
        if res.get("narrated_by"):
            nb = res["narrated_by"]
            print(f"       narrated by {nb.get('provider')} ({nb.get('model')})"
                  + (" — GUARDED (template)" if res.get("guarded") else ""))

    counts: dict[str, int] = {}
    for r in results:
        counts[r["status"]] = counts.get(r["status"], 0) + 1
    total = len(results)
    passed = counts.get("pass", 0)
    rate = round(100 * passed / total, 1) if total else 0.0
    groups: dict[str, dict[str, int]] = {}
    for r in results:
        g = groups.setdefault(r["group"], {"total": 0, "pass": 0})
        g["total"] += 1
        if r["status"] == "pass":
            g["pass"] += 1
    print()
    print(f"pass rate: {passed}/{total} = {rate}%  "
          f"(fail {counts.get('fail', 0)}, error {counts.get('error', 0)}, "
          f"skip {counts.get('skip', 0)}, gap {counts.get('gap', 0)})")
    for name, g in sorted(groups.items()):
        print(f"  {name:14s} {g['pass']}/{g['total']}")

    if not args.no_record:
        outdir = Path(args.out)
        outdir.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        record = {
            "run": stamp,
            "orchestrator": args.orchestrator,
            "engine": args.engine,
            "cases_file": str(Path(args.cases).name),
            "total": total, "pass": passed, "pass_rate_pct": rate,
            "fail": counts.get("fail", 0), "error": counts.get("error", 0),
            "skip": counts.get("skip", 0), "gap": counts.get("gap", 0),
            "groups": groups,
            "results": results,
        }
        dated = outdir / f"{stamp}.json"
        dated.write_text(json.dumps(record, indent=2), encoding="utf-8")
        (outdir / "latest.json").write_text(json.dumps(record, indent=2), encoding="utf-8")
        print(f"\nrecord: {dated}")
    return 0 if counts.get("fail", 0) == 0 and counts.get("error", 0) == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
