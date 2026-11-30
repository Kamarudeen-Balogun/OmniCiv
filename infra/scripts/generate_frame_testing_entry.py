"""Add the struct.frame_2d entry to verified-testing-examples.json.

The entry mirrors the truss one: {example (live-run title/summary), inputPayload
(the engine inputs buildInputs produces for the default frame inputs), inputHash
(the engine's own provenance hash), slugBasis (the web's local hash), engineVersion}.
Run from the repo root: PYTHONPATH=services/compute:infra/scripts python3 infra/scripts/generate_frame_testing_entry.py
"""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "services" / "compute"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from generate_frame_example import FORMULA_LATEX, PORTAL, RESULT_META, _map_plot  # noqa: E402
from omniciv_compute.modules.structural.frame import run  # noqa: E402
from omniciv_compute.schemas.structural.frame import FrameInput  # noqa: E402

STANDARD = "Hibbeler — Structural Analysis"


def main() -> None:
    model = FrameInput.model_validate(PORTAL)
    out = run(model)
    assert out["status"] == "ok", out
    inputs = model.model_dump()
    # buildInputs (run.ts) sends exactly these keys, in this order.
    input_payload = {
        "joints": inputs["joints"],
        "members": inputs["members"],
        "joint_loads": inputs["joint_loads"],
        "member_udls": inputs["member_udls"],
        "member_point_loads": inputs["member_point_loads"],
        "length_unit": inputs["length_unit"],
        "force_unit": inputs["force_unit"],
    }
    results = []
    for r in out["results"]:
        symbol, label = RESULT_META.get(r["key"], (r["symbol"], r["symbol"]))
        results.append(
            {
                "key": r["key"],
                "symbol": symbol,
                "value": r["value"],
                "unit": r["unit"],
                "classification": r.get("classification", "result"),
                "label": label,
            }
        )
    steps = [
        {
            "label": s["label"],
            "expression": s["expression"],
            "substituted": s.get("substituted"),
            "value": s.get("value"),
            "unit": s.get("unit"),
            "formulaId": s.get("formula_id"),
            "citation": s.get("citation"),
            "note": s.get("note"),
        }
        for s in out["steps"]
    ]
    parameters = [
        {
            "symbol": p["symbol"],
            "name": p["name"],
            "value": p.get("value"),
            "unit": p.get("unit"),
            "role": p["role"],
        }
        for p in out.get("parameters", [])
    ]
    example = {
        "title": "Planar frame — reactions, member forces & deflection",
        "summary": "Support reactions, member forces and deflections for the entered frame. Axial force is tension +ve; bending moment is sagging +ve. Review the worked steps and checks below.",
        "status": out["status"],
        "inputs": [
            {"label": "Joints", "value": "4 (units: m)"},
            {"label": "Members", "value": "3"},
            {"label": "Supports", "value": "A fixed, D fixed"},
            {"label": "Distributed loads", "value": "B–C: -10 kN/m"},
        ],
        "parameters": parameters,
        "results": results,
        "assumptions": out["assumptions"],
        "steps": steps,
        "plot": _map_plot(out["plots"][0]),
        "checks": out["checks"],
        "provenance": {
            "moduleKey": "struct.frame_2d",
            "moduleVersion": out["provenance"]["module_version"],
            "formulaId": out["provenance"]["formula_id"],
            "formulaLatex": FORMULA_LATEX[out["provenance"]["formula_id"]],
            "standard": out["provenance"]["standard_citation"],
        },
    }
    # The web's localHash: sha256 hex of JSON.stringify({moduleKey, inputs, standard}).
    local = json.dumps(
        {"moduleKey": "struct.frame_2d", "inputs": input_payload, "standard": STANDARD},
        separators=(",", ":"),
        ensure_ascii=False,
    )
    slug_basis = hashlib.sha256(local.encode("utf-8")).hexdigest()
    entry = {
        "example": example,
        "inputPayload": input_payload,
        "inputHash": out["provenance"]["input_hash"],
        "slugBasis": slug_basis,
        "engineVersion": out["provenance"]["engine_version"],
    }
    dest = (
        Path(__file__).resolve().parents[2]
        / "apps"
        / "web"
        / "src"
        / "lib"
        / "compute"
        / "verified-testing-examples.json"
    )
    data = json.loads(dest.read_text())
    data["struct.frame_2d"] = entry
    dest.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    print(f"added struct.frame_2d to {dest} (slugBasis {slug_basis[:12]}…)")


if __name__ == "__main__":
    main()
