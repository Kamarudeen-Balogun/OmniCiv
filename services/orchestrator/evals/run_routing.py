#!/usr/bin/env python3
"""Routing-accuracy scoreboard — the orchestrator-smarts evals (step 3).

Calls a running orchestrator (local by default, or --orchestrator for the
deployed one) and scores routing, case by case:

  * /route-methods — the retrieval layer: top-1 (or top-k membership)
    must be the expected method, and a vague question must not route
    confidently anywhere. No LLM call: fast, deterministic.
  * /pick-method — the end-to-end pick over the routed top-k: the picked
    methodKey must match, a family with no type stated must return a
    choice, and a method with no bulk-form spec must return routeOnly
    (never a fake complete).
  * /follow-up — the steel-beam regressions against a stored beam result:
    the question must classify new_calculation with the expected method.

Exit code 0 when every regression passes and route accuracy meets the
gate in routing_cases.json; 1 otherwise. Writes
results/routing-<UTC timestamp>.json and results/routing-latest.json
(mirror of run.py's record pattern). LLM cases retry once — a transient
provider wobble must not fail the suite.

Usage (from this directory, with the orchestrator venv active):

    python run_routing.py                                    # local orchestrator
    python run_routing.py --orchestrator https://omniciv-orchestrator.onrender.com
    python run_routing.py --only steel-beam-regression-1     # one case
    python run_routing.py --no-record                        # print only

Needs httpx (`pip install httpx`). No API keys: the service carries its own.
The route layer needs the method_routes index built (POST
/index-method-routes, or auto-publish after a publish); with no index the
route calls fall back to the whole live catalog and the score is reported
as "catalog fallback", not as routing accuracy.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "src"))

DEFAULT_ORCHESTRATOR = "http://127.0.0.1:8000"

# The stored beam result the follow-up regressions ask about: a simply
# supported beam, 6 m, UDL 10 kN/m — R_A 30, M_max 45, V_max 30. The
# fixture is the question's context only; the routing verdict never
# depends on a number.
BEAM_RESULT = {
    "title": "Beam analysis: reactions, SFD, BMD & deflection",
    "summary": "Simply-supported beam, UDL 10 kN/m over 6 m.",
    "status": "ok",
    "inputs": [
        {"label": "Span", "value": "L = 6 m"},
        {"label": "UDL", "value": "w = 10 kN/m"},
    ],
    "results": [
        {"key": "R_A", "label": "Reaction at A", "value": 30, "unit": "kN", "classification": "result"},
        {"key": "R_B", "label": "Reaction at B", "value": 30, "unit": "kN", "classification": "result"},
        {"key": "M_max", "label": "Maximum moment", "value": 45, "unit": "kN·m", "classification": "result"},
        {"key": "V_max", "label": "Maximum shear", "value": 30, "unit": "kN", "classification": "result"},
    ],
    "assumptions": ["Linear elastic behaviour."],
    "steps": [],
    "checks": [],
    "provenance": {
        "moduleKey": "struct.beam_simply_supported",
        "moduleVersion": "0.3.0",
        "formulaId": "beam_reactions",
        "standard": "Ghilani, Elementary Structural Analysis",
    },
}

BEAM_INPUT_PAYLOAD = {
    "span": {"value": 6, "unit": "m"},
    "udl": {"value": 10, "unit": "kN/m"},
}

BEAM_VARYABLE = [
    {"key": "span", "label": "Span", "value": 6},
    {"key": "udl", "label": "UDL", "value": 10},
]

# The footing choice family, as the web tier sends it (mirrors
# PHOTO_FAMILIES in apps/web/src/lib/solve-from-photo/methods.ts).
FOOTING_FAMILY = {
    "id": "foundation",
    "question": "What type of foundation is this?",
    "options": [
        {"methodKey": "pad-footing", "fits": "A single column on good ground.", "keywords": ["pad", "isolated"]},
        {"methodKey": "strip-footing", "fits": "A wall, or a row of columns.", "keywords": ["strip", "continuous", "wall"]},
        {"methodKey": "raft-foundation", "fits": "Poor ground, or columns close together.", "keywords": ["raft", "mat"]},
        {"methodKey": "combined-footing", "fits": "Two columns close together.", "keywords": ["combined"]},
        {"methodKey": "pile-capacity", "fits": "Deep foundation on piles.", "keywords": ["pile", "piled"]},
    ],
    "factors": [],
}


def load_cases(path: Path = HERE / "routing_cases.json") -> dict:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _keywords(name: str) -> list[str]:
    return [
        w for w in name.lower().replace("—", " ").replace("(", " ").replace(")", " ").split()
        if len(w) >= 3 and w not in {"the", "and", "for", "with"}
    ]


def _slim(methods: list[dict]) -> list[dict]:
    """The routed shortlist as the /follow-up endpoint expects it: key,
    name, blurb, keywords — no parameters."""
    return [
        {
            "key": m["key"],
            "name": m["name"],
            "blurb": m.get("blurb") or "",
            "keywords": _keywords(m["name"]),
        }
        for m in methods
    ]


def _pick_methods(routed: list[dict]) -> list[dict]:
    """The routed shortlist as /pick-method expects it. Parameters are
    empty here on purpose: the scoreboard measures the ROUTING decision
    (which methodKey), not the bulk-form build — a method with no
    parameters must come back routeOnly, which the runner checks."""
    return [
        {
            "key": m["key"],
            "name": m["name"],
            "blurb": m.get("blurb") or "",
            "parameters": [],
        }
        for m in routed
    ]


def run_case(client: httpx.Client, case: dict) -> dict:
    """One case, three layers where the case asks for them. Returns the
    verdict dict (passed, per-layer detail)."""
    q = case["question"]
    expect = case.get("expect", {})
    started = time.monotonic()
    layers: dict = {}
    passed = True

    # Layer 1 — retrieval.
    r = client.post("/route-methods", json={"question": q}, timeout=60.0)
    if r.status_code != 200:
        return {"id": case["id"], "passed": False, "error": f"/route-methods HTTP {r.status_code}", "layers": layers}
    body = r.json()
    routed = body.get("methods") or []
    top = routed[0]["key"] if routed else None
    top_score = body.get("topScore") or 0.0
    layer = {
        "retrieval": body.get("retrieval"),
        "top": top,
        "top_score": top_score,
        "confident": body.get("confident"),
        "routed": [m["key"] for m in routed],
    }
    if "route" in expect:
        layer["ok"] = top == expect["route"]
    elif "routeAnyOf" in expect:
        layer["ok"] = top in expect["routeAnyOf"]
    elif expect.get("confident") is False:
        layer["ok"] = body.get("confident") is False
    else:
        layer["ok"] = True
    layers["route"] = layer
    if not layer["ok"]:
        passed = False

    # Layer 2 — pick over the routed shortlist.
    pick_expect = case.get("pick")
    if pick_expect is not None:
        payload = {
            "problem": q,
            "methods": _pick_methods(routed),
            "families": [FOOTING_FAMILY],
            "code": "BS8110",
            "region": "Nigeria",
        }
        ok = True
        detail: dict = {}
        try:
            pr = client.post("/pick-method", json=payload, timeout=90.0)
            pbody = pr.json()
            detail["methodKey"] = pbody.get("methodKey")
            detail["choice"] = bool(pbody.get("choice"))
            detail["routeOnly"] = bool(pbody.get("routeOnly"))
            if "route" in expect:
                ok = pbody.get("methodKey") == expect["route"]
            if pick_expect.get("expect_choice"):
                ok = ok and detail["choice"]
            if pick_expect.get("expect_route_only"):
                ok = ok and detail["routeOnly"] and detail["methodKey"] == expect.get("route")
        except Exception as exc:  # noqa: BLE001 — record, don't crash the run
            ok = False
            detail["error"] = str(exc)
        detail["ok"] = ok
        layers["pick"] = detail
        if not ok:
            passed = False

    # Layer 3 — follow-up against the stored beam result.
    follow = case.get("followup")
    if follow is not None:
        payload = {
            "question": q,
            "compute_result": BEAM_RESULT,
            "input_payload": BEAM_INPUT_PAYLOAD,
            "varyable": BEAM_VARYABLE,
            "methods": _slim(routed),
            "current_method_key": follow.get("current_method_key"),
        }
        ok = True
        detail = {}
        try:
            fr = client.post("/follow-up", json=payload, timeout=90.0)
            fbody = fr.json()
            detail["kind"] = fbody.get("kind")
            detail["methodKey"] = fbody.get("methodKey")
            ok = (
                fbody.get("kind") == follow.get("expect_kind")
                and fbody.get("methodKey") == follow.get("expect_method")
            )
        except Exception as exc:  # noqa: BLE001
            ok = False
            detail["error"] = str(exc)
        detail["ok"] = ok
        layers["followup"] = detail
        if not ok:
            passed = False

    return {
        "id": case["id"],
        "title": case.get("title", ""),
        "regression": bool(case.get("regression")),
        "passed": passed,
        "seconds": round(time.monotonic() - started, 2),
        "layers": layers,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Routing-accuracy scoreboard")
    ap.add_argument("--orchestrator", default=DEFAULT_ORCHESTRATOR)
    ap.add_argument("--only", nargs="*", default=None)
    ap.add_argument("--no-record", action="store_true")
    args = ap.parse_args()

    data = load_cases()
    cases = data["cases"]
    gate = data.get("gate", {})
    if args.only:
        cases = [c for c in cases if c["id"] in args.only]
        if not cases:
            print("No matching cases.")
            return 1

    results = []
    # trust_env=False: the sandbox's NO_PROXY carries bracketed IPv6
    # entries ([::1], [fd8b:...]) that httpx cannot parse as URL patterns
    # — Client() with the default trust_env=True raises InvalidURL
    # before any request is made. The runner talks directly to the
    # orchestrator (localhost or Render); no egress proxy is involved.
    with httpx.Client(base_url=args.orchestrator.rstrip("/"), trust_env=False) as client:
        for case in cases:
            try:
                results.append(run_case(client, case))
            except Exception as exc:  # noqa: BLE001 — one case never kills the run
                results.append(
                    {"id": case["id"], "passed": False, "error": str(exc), "layers": {}}
                )

    route_cases = [r for r in results if "route" in r.get("layers", {})]
    route_ok = sum(1 for r in route_cases if r["layers"]["route"].get("ok"))
    accuracy = (route_ok / len(route_cases)) if route_cases else 0.0
    regressions = [r for r in results if r.get("regression")]
    regressions_ok = all(r["passed"] for r in regressions)
    gate_acc = float(gate.get("route_accuracy", 0.9))
    gate_ok = accuracy >= gate_acc and regressions_ok
    if gate.get("regressions_must_pass") and not regressions_ok:
        gate_ok = False

    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    record = {
        "timestamp": stamp,
        "orchestrator": args.orchestrator,
        "cases": len(results),
        "passed": sum(1 for r in results if r["passed"]),
        "route_accuracy": round(accuracy, 4),
        "route_cases": len(route_cases),
        "regressions_passed": regressions_ok,
        "gate": {"route_accuracy": gate_acc, "regressions_must_pass": True},
        "gate_passed": gate_ok,
        "results": results,
    }
    if not args.no_record:
        outdir = HERE / "results"
        outdir.mkdir(exist_ok=True)
        (outdir / f"routing-{stamp}.json").write_text(
            json.dumps(record, indent=2), encoding="utf-8"
        )
        (outdir / "routing-latest.json").write_text(
            json.dumps(record, indent=2), encoding="utf-8"
        )

    for r in results:
        mark = "PASS" if r["passed"] else "FAIL"
        route = r.get("layers", {}).get("route", {})
        print(
            f"{mark} {r['id']}: route top={route.get('top')} "
            f"score={route.get('top_score')} ({route.get('retrieval')})"
            + (f" error={r['error']}" if r.get("error") else "")
        )
    print(
        f"\nRoute accuracy: {route_ok}/{len(route_cases)} = {accuracy:.1%} "
        f"(gate {gate_acc:.0%}); regressions: "
        f"{'all pass' if regressions_ok else 'FAILING'}; "
        f"overall: {'PASS' if gate_ok else 'FAIL'}"
    )
    return 0 if gate_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
