import type { WorkedExample } from "./types";

/**
 * Hand-verified worked examples for the strength-of-materials course.
 *
 * There is no engine module for axial stress, bending stress, torsion or
 * shear stress, so these are worked by hand — every number below was
 * checked by hand against the stated inputs (and re-checked with a
 * calculator before authoring). Each example says so in its summary, its
 * assumptions and its provenance: they are teaching calculations, not
 * engine runs. The buckling lesson reuses the engine's own
 * COLUMN_BUCKLING_EXAMPLE instead.
 */

export const SOM_AXIAL_EXAMPLE: WorkedExample = {
  title: "Axial load — stress, strain and extension",
  summary:
    "A steel bar in tension: stress from P/A, strain from Hooke's law, extension from strain times length, with the PL/AE check. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Axial load P", value: "120 kN (tension)" },
    { label: "Cross-sectional area A", value: "600 mm²" },
    { label: "Modulus of elasticity E", value: "200 GPa (steel)" },
    { label: "Bar length L", value: "2 m" },
  ],
  parameters: [
    { symbol: "P", name: "Axial load", value: "120", unit: "kN", role: "given" },
    { symbol: "A", name: "Cross-sectional area", value: "600", unit: "mm²", role: "given" },
    { symbol: "E", name: "Modulus of elasticity", value: "200", unit: "GPa", role: "given" },
    { symbol: "L", name: "Bar length", value: "2", unit: "m", role: "given" },
    { symbol: "\\sigma", name: "Axial stress", value: "200", unit: "MPa", role: "derived" },
    { symbol: "\\epsilon", name: "Axial strain", value: "0.001", unit: "", role: "derived" },
    { symbol: "\\delta", name: "Extension", value: "2.0", unit: "mm", role: "derived" },
  ],
  results: [
    { key: "sigma", symbol: "\\sigma", label: "Axial stress", value: 200, unit: "MPa", classification: "result" },
    { key: "epsilon", symbol: "\\epsilon", label: "Axial strain", value: 0.001, unit: "", classification: "result" },
    { key: "delta", symbol: "\\delta", label: "Extension", value: 2.0, unit: "mm", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Uniform stress over the cross-section; load applied concentrically.",
    "Linear-elastic behaviour: 200 MPa is below the yield strength of structural steel.",
  ],
  steps: [
    {
      label: "Axial stress",
      expression: "\\sigma = \\frac{P}{A}",
      substituted: "120,000 N ÷ 600 mm² = 200 N/mm² = 200 MPa",
      value: 200,
      unit: "MPa",
      formulaId: "axial-stress",
      note: "Tension positive. 1 N/mm² is exactly 1 MPa.",
    },
    {
      label: "Axial strain (Hooke's law)",
      expression: "\\epsilon = \\frac{\\sigma}{E}",
      substituted: "200 ÷ 200,000 = 0.001",
      value: 0.001,
      unit: "",
      formulaId: "hookes-law",
      note: "Strain has no units — millimetres per millimetre.",
    },
    {
      label: "Extension",
      expression: "\\delta = \\epsilon L",
      substituted: "0.001 × 2,000 mm = 2.0 mm",
      value: 2.0,
      unit: "mm",
      formulaId: "axial-deformation",
      note: "The bar gets 2 mm longer under the 120 kN pull.",
    },
    {
      label: "Check — PL/AE in one step",
      expression: "\\delta = \\frac{PL}{AE}",
      substituted: "120,000 × 2,000 ÷ (600 × 200,000) = 2.0 mm — agrees",
      value: 2.0,
      unit: "mm",
      formulaId: "axial-deformation-check",
      note: "Two routes to the same 2.0 mm — the arithmetic closes.",
    },
  ],
  checks: [
    {
      name: "Two routes agree",
      passed: true,
      detail: "εL and PL/AE both give 2.0 mm.",
    },
    {
      name: "Below yield",
      passed: true,
      detail: "σ = 200 MPa is below the yield strength of structural steel, so Hooke's law applies.",
    },
  ],
  provenance: {
    moduleKey: "hand.strength-of-materials",
    moduleVersion: "1.0",
    formulaId: "axial-stress",
    formulaLatex: "\\sigma = \\frac{P}{A}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const SOM_BENDING_EXAMPLE: WorkedExample = {
  title: "Bending stress — the flexure formula",
  summary:
    "A rectangular section under a 20 kN·m moment: second moment of area, section modulus, and the maximum fibre stress by M/Z, cross-checked by My/I. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Bending moment M", value: "20 kN·m (sagging)" },
    { label: "Section", value: "Rectangle, b = 100 mm, d = 200 mm" },
  ],
  parameters: [
    { symbol: "b", name: "Section width", value: "100", unit: "mm", role: "given" },
    { symbol: "d", name: "Section depth", value: "200", unit: "mm", role: "given" },
    { symbol: "M", name: "Bending moment", value: "20", unit: "kN·m", role: "given" },
    { symbol: "I", name: "Second moment of area", value: "66.67", unit: "×10⁶ mm⁴", role: "derived" },
    { symbol: "Z", name: "Section modulus", value: "666,667", unit: "mm³", role: "derived" },
    { symbol: "\\sigma_{max}", name: "Maximum fibre stress", value: "30", unit: "MPa", role: "derived" },
  ],
  results: [
    { key: "sigma_max", symbol: "\\sigma_{max}", label: "Maximum bending stress", value: 30, unit: "MPa", classification: "result" },
    { key: "I", symbol: "I", label: "Second moment of area", value: 66.67, unit: "×10⁶ mm⁴", classification: "intermediate" },
    { key: "Z", symbol: "Z", label: "Section modulus", value: 666667, unit: "mm³", classification: "intermediate" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Pure bending; plane sections remain plane; linear-elastic material.",
    "Sagging moment: top fibres in compression, bottom fibres in tension — equal magnitude for a symmetric section.",
  ],
  steps: [
    {
      label: "Second moment of area",
      expression: "I = \\frac{bd^3}{12}",
      substituted: "100 × 200³ ÷ 12 = 66.67 × 10⁶ mm⁴",
      value: 66.67,
      unit: "×10⁶ mm⁴",
      formulaId: "second-moment",
      note: "Depth matters cubed — doubling the depth multiplies I by eight.",
    },
    {
      label: "Section modulus",
      expression: "Z = \\frac{I}{y_{max}} = \\frac{bd^2}{6}",
      substituted: "66.67 × 10⁶ ÷ 100 = 666,667 mm³",
      value: 666667,
      unit: "mm³",
      formulaId: "section-modulus",
      note: "y_max is half the depth, 100 mm, for a symmetric rectangle.",
    },
    {
      label: "Maximum fibre stress",
      expression: "\\sigma_{max} = \\frac{M}{Z}",
      substituted: "20 × 10⁶ N·mm ÷ 666,667 mm³ = 30 N/mm² = 30 MPa",
      value: 30,
      unit: "MPa",
      formulaId: "bending-stress",
      note: "Tension at the bottom fibre, compression at the top, zero at the neutral axis.",
    },
    {
      label: "Check — My/I",
      expression: "\\sigma = \\frac{My}{I}",
      substituted: "20 × 10⁶ × 100 ÷ 66.67 × 10⁶ = 30 MPa — agrees",
      value: 30,
      unit: "MPa",
      formulaId: "flexure-formula",
      note: "M/Z and My/I are the same formula — Z is just I/y_max.",
    },
  ],
  checks: [
    {
      name: "Two routes agree",
      passed: true,
      detail: "M/Z and My/I both give 30 MPa.",
    },
  ],
  provenance: {
    moduleKey: "hand.strength-of-materials",
    moduleVersion: "1.0",
    formulaId: "bending-stress",
    formulaLatex: "\\sigma = \\frac{My}{I}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const SOM_SHEAR_EXAMPLE: WorkedExample = {
  title: "Shear stress in a rectangular beam",
  summary:
    "A rectangular beam under 30 kN shear: the maximum shear stress sits at the neutral axis and is one-and-a-half times the average — but only for a rectangle. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Shear force V", value: "30 kN" },
    { label: "Section", value: "Rectangle, b = 100 mm, d = 200 mm" },
  ],
  parameters: [
    { symbol: "V", name: "Shear force", value: "30", unit: "kN", role: "given" },
    { symbol: "b", name: "Section width", value: "100", unit: "mm", role: "given" },
    { symbol: "d", name: "Section depth", value: "200", unit: "mm", role: "given" },
    { symbol: "\\tau_{max}", name: "Maximum shear stress (neutral axis)", value: "2.25", unit: "MPa", role: "derived" },
  ],
  results: [
    { key: "tau_max", symbol: "\\tau_{max}", label: "Maximum shear stress", value: 2.25, unit: "MPa", classification: "result" },
    { key: "tau_avg", symbol: "\\tau_{avg}", label: "Average shear stress", value: 1.5, unit: "MPa", classification: "intermediate" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Rectangular section only — the 1.5 factor is a property of the rectangle's parabolic shear distribution, not a general rule.",
    "Shear stress is zero at the top and bottom fibres, maximum at the neutral axis.",
  ],
  steps: [
    {
      label: "Average shear stress",
      expression: "\\tau_{avg} = \\frac{V}{A}",
      substituted: "30,000 N ÷ (100 × 200 mm²) = 1.5 N/mm² = 1.5 MPa",
      value: 1.5,
      unit: "MPa",
      formulaId: "shear-stress-average",
      note: "The average is only the starting point — shear is not uniform across the depth.",
    },
    {
      label: "Maximum shear stress (rectangle)",
      expression: "\\tau_{max} = 1.5\\,\\tau_{avg}",
      substituted: "1.5 × 1.5 = 2.25 MPa at the neutral axis",
      value: 2.25,
      unit: "MPa",
      formulaId: "shear-stress-rect",
      note: "For a rectangle the distribution is a parabola peaking at the neutral axis — 1.5× the average. For an I-beam the web carries nearly all the shear and this factor does not apply.",
    },
    {
      label: "Shear stress at the outer fibres",
      expression: "\\tau = 0 \\text{ at } y = \\pm d/2",
      substituted: "0 MPa at the top and bottom faces",
      value: 0,
      unit: "MPa",
      formulaId: "shear-stress-profile",
      note: "No material beyond the face to carry shear — the parabola meets zero at both extremes.",
    },
  ],
  checks: [
    {
      name: "Maximum exceeds the average",
      passed: true,
      detail: "τ_max = 2.25 MPa > τ_avg = 1.5 MPa, as a parabolic distribution requires.",
    },
  ],
  provenance: {
    moduleKey: "hand.strength-of-materials",
    moduleVersion: "1.0",
    formulaId: "shear-stress-rect",
    formulaLatex: "\\tau_{max} = 1.5\\,\\frac{V}{A}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const SOM_TORSION_EXAMPLE: WorkedExample = {
  title: "Torsion — shear stress and angle of twist",
  summary:
    "A solid circular shaft under a 1 kN·m torque: polar second moment, maximum shear stress at the surface, and the angle of twist over 1.5 m. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Torque T", value: "1 kN·m" },
    { label: "Shaft diameter d", value: "50 mm (solid circular)" },
    { label: "Shear modulus G", value: "79 GPa (steel)" },
    { label: "Shaft length L", value: "1.5 m" },
  ],
  parameters: [
    { symbol: "T", name: "Applied torque", value: "1", unit: "kN·m", role: "given" },
    { symbol: "d", name: "Shaft diameter", value: "50", unit: "mm", role: "given" },
    { symbol: "G", name: "Shear modulus", value: "79", unit: "GPa", role: "given" },
    { symbol: "L", name: "Shaft length", value: "1.5", unit: "m", role: "given" },
    { symbol: "J", name: "Polar second moment of area", value: "613,592", unit: "mm⁴", role: "derived" },
    { symbol: "\\tau_{max}", name: "Maximum shear stress", value: "40.7", unit: "MPa", role: "derived" },
    { symbol: "\\phi", name: "Angle of twist", value: "1.77", unit: "°", role: "derived" },
  ],
  results: [
    { key: "tau_max", symbol: "\\tau_{max}", label: "Maximum shear stress", value: 40.7, unit: "MPa", classification: "result" },
    { key: "phi", symbol: "\\phi", label: "Angle of twist", value: 1.77, unit: "°", classification: "result" },
    { key: "J", symbol: "J", label: "Polar second moment of area", value: 613592, unit: "mm⁴", classification: "intermediate" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Solid circular shaft; linear-elastic material; torque applied about the shaft axis.",
    "Shear stress is zero at the centre and maximum at the outer surface — the torsion analogue of the bending-stress profile.",
  ],
  steps: [
    {
      label: "Polar second moment of area",
      expression: "J = \\frac{\\pi d^4}{32}",
      substituted: "π × 50⁴ ÷ 32 = 613,592 mm⁴",
      value: 613592,
      unit: "mm⁴",
      formulaId: "polar-moment",
      note: "For a solid circle J is twice the bending I about a diameter — the same geometry, summed over both axes.",
    },
    {
      label: "Maximum shear stress",
      expression: "\\tau_{max} = \\frac{Tr}{J}",
      substituted: "1 × 10⁶ N·mm × 25 mm ÷ 613,592 mm⁴ = 40.7 N/mm² = 40.7 MPa",
      value: 40.7,
      unit: "MPa",
      formulaId: "torsion-stress",
      note: "r is the outer radius, 25 mm — the stress grows linearly from zero at the centre to this maximum at the surface.",
    },
    {
      label: "Shear stress halfway out",
      expression: "\\tau = \\frac{Tr}{J}",
      substituted: "1 × 10⁶ N·mm × 12.5 mm ÷ 613,592 mm⁴ = 20.4 N/mm² = 20.4 MPa",
      value: 20.4,
      unit: "MPa",
      formulaId: "torsion-stress-mid",
      note: "At half the radius the stress is half the maximum — the linear profile, checked at a second point.",
    },
    {
      label: "Angle of twist",
      expression: "\\phi = \\frac{TL}{GJ}",
      substituted: "1 × 10⁶ × 1,500 ÷ (79,000 × 613,592) = 0.0309 rad = 1.77°",
      value: 1.77,
      unit: "°",
      formulaId: "angle-of-twist",
      note: "Twist grows with length and torque, and falls as the shaft gets stiffer (G) or fatter (J).",
    },
  ],
  checks: [
    {
      name: "Stress below yield in shear",
      passed: true,
      detail: "τ_max = 40.7 MPa is well below the shear yield of structural steel, so the elastic torsion formulas apply.",
    },
  ],
  provenance: {
    moduleKey: "hand.strength-of-materials",
    moduleVersion: "1.0",
    formulaId: "torsion-stress",
    formulaLatex: "\\tau = \\frac{Tr}{J}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
