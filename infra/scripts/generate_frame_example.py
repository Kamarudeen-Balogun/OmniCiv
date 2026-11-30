"""Generate apps/web/src/lib/compute/frame-example.ts from the engine.

Mirrors the web's mapEngine/mapPlot (lib/compute/run.ts) so the fallback
example is exactly what a live run of the same inputs returns. Run from the
repo root: PYTHONPATH=services/compute python3 infra/scripts/generate_frame_example.py
(kept next to the other example generators; the file it writes is committed).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "services" / "compute"))

from omniciv_compute.modules.structural.frame import run  # noqa: E402
from omniciv_compute.schemas.structural.frame import FrameInput  # noqa: E402

RESULT_META = {
    "M_max": ("M_max", "Maximum bending moment"),
    "V_max": ("V_max", "Maximum shear force"),
    "N_max_tension": ("N_max,T", "Maximum member tension"),
    "N_max_compression": ("N_max,C", "Maximum member compression"),
    "delta_max": ("δ_max", "Maximum deflection"),
}

FORMULA_LATEX = {
    "frame_stiffness": "\\\\mathbf{K\\\\,u = F};\\\\quad \\\\text{reactions from equilibrium at restrained joints}",
}

PORTAL = {
    "joints": [
        {"name": "A", "x": 0, "y": 0, "support": "fixed"},
        {"name": "B", "x": 0, "y": 3, "support": "free"},
        {"name": "C", "x": 6, "y": 3, "support": "free"},
        {"name": "D", "x": 6, "y": 0, "support": "fixed"},
    ],
    "members": [
        {"start": "A", "end": "B", "E": 200.0, "A": 0.08, "I": 0.001},
        {"start": "B", "end": "C", "E": 200.0, "A": 0.08, "I": 0.001},
        {"start": "C", "end": "D", "E": 200.0, "A": 0.08, "I": 0.001},
    ],
    "member_udls": [{"member": ["B", "C"], "w_start": -10, "direction": "Fy"}],
}


def _map_plot(p: dict) -> dict:
    members = []
    for q in p["members"]:
        members.append(
            {
                "start": q["start"],
                "end": q["end"],
                "length": q["length"],
                "ny": q["ny"],
                "x": q["x"],
                "N": q["N"],
                "V": q["V"],
                "M": q["M"],
                "d": q["d"],
                "N_i": q["N_i"],
                "N_j": q["N_j"],
                "V_i": q["V_i"],
                "V_j": q["V_j"],
                "M_i": q["M_i"],
                "M_j": q["M_j"],
                "M_max": q["M_max"],
                "M_min": q["M_min"],
                "V_max": q["V_max"],
                "delta_max": q["delta_max"],
            }
        )
    member_loads = []
    for q in p.get("member_loads", []):
        if "magnitude" in q:
            member_loads.append(
                {
                    "member": q["member"],
                    "magnitude": q["magnitude"],
                    "position": q["position"],
                    "direction": q.get("direction", "Fy"),
                }
            )
        else:
            member_loads.append(
                {
                    "member": q["member"],
                    "w_start": q["w_start"],
                    "w_end": q.get("w_end", q["w_start"]),
                    "direction": q.get("direction", "Fy"),
                    "x_start": q.get("x_start", 0.0),
                    "x_end": q.get("x_end"),
                }
            )
    return {
        "kind": "frame_diagram",
        "lengthUnit": p.get("length_unit", "m"),
        "forceUnit": p.get("force_unit", "kN"),
        "joints": [
            {
                "name": q["name"],
                "x": q["x"],
                "y": q["y"],
                "support": q["support"],
                "rollerNormalDeg": q.get("roller_normal_deg", 90),
            }
            for q in p["joints"]
        ],
        "members": members,
        "loads": [
            {"joint": q["joint"], "fx": q.get("fx", 0), "fy": q.get("fy", 0), "mz": q.get("mz", 0)}
            for q in p.get("loads", [])
        ],
        "memberLoads": member_loads,
        "reactions": [
            {"joint": q["joint"], "fx": q.get("fx", 0), "fy": q.get("fy", 0), "mz": q.get("mz", 0)}
            for q in p.get("reactions", [])
        ],
        "displacements": p.get("displacements", {}),
        "maxMoment": p.get("max_moment", 0),
        "maxShear": p.get("max_shear", 0),
        "maxDeflection": p.get("max_deflection", 0),
    }


def main() -> None:
    out = run(FrameInput.model_validate(PORTAL))
    assert out["status"] == "ok", out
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
        "title": "Portal frame by the direct stiffness method (fixed bases, UDL on the beam)",
        "summary": "Verified example: fixed bases at A and D carry a 10 kN/m downward load on the 6 m beam. Follow the engine's reactions, member forces and SFD/BMD/deflection below. This example is separate from any user-entered analysis.",
        "status": out["status"],
        "inputs": [
            {"label": "Geometry", "value": "A(0,0), B(0,3), C(6,3), D(6,0) m"},
            {"label": "Supports", "value": "Fixed A; fixed D"},
            {"label": "Members", "value": "AB, BC, CD — E 200 GPa, A 0.08 m², I 0.001 m⁴ each"},
            {"label": "Load", "value": "BC: UDL 10 kN/m downward"},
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
    dest = Path(__file__).resolve().parents[2] / "apps" / "web" / "src" / "lib" / "compute" / "frame-example.ts"
    dest.write_text(
        'import type { WorkedExample } from "./types";\n\n'
        "// Generated by infra/scripts/generate_frame_example.py.\n"
        "export const FRAME_EXAMPLE: WorkedExample = "
        + json.dumps(example, indent=2, ensure_ascii=False)
        + ";\n"
    )
    print(f"wrote {dest} ({len(results)} results, {len(steps)} steps)")


if __name__ == "__main__":
    main()
