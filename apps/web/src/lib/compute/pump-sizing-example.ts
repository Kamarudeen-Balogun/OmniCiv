import type { WorkedExample } from "./types";

/**
 * Verifiable example: pump sizing for a pumped water line
 * (module hyd.pump_sizing, Darcy–Weisbach / Colebrook–White).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_pump_sizing.py) so the fallback shows
 * exactly what the live engine returns for the same duty.
 *
 * Golden duty (Q = 0.05 m³/s through 200 m of 150 mm commercial-steel
 * pipe, static lift 20 m, residual head 5 m, ΣK = 5, η = 0.70):
 *   A = 0.0176715 m²;  V = 2.8294 m/s;  Re = 422,722;  f = 0.01648
 *   h_f = 8.965 m;  h_minor = 2.040 m;  TDH = 36.005 m
 *   P_w = 17.661 kW;  P = 25.229 kW
 *   NPSHa = 10.33 − 0.24 − 3 − 0.5 = 6.59 m vs NPSHr = 4 m (margin 2.59 m)
 *
 * No pump diagram renderer exists in v0.1.0, so this example carries no plot.
 * No pump curve is modelled: the module sizes the head and power for the
 * stated duty flow, it does not find an operating point.
 */
export const PUMP_SIZING_EXAMPLE: WorkedExample = {
  title: "Pump sizing — total dynamic head, power & NPSH",
  summary: "Sizes the head a pump must produce to deliver 0.05 m³/s through 200 m of 150 mm pipe up a 20 m static lift with 5 m residual head, the shaft power that head takes at 70% efficiency, and the NPSH margin on the suction side (3 m suction lift, NPSHr = 4 m). The friction loss is the hyd.pipe_flow kernel — the same Darcy–Weisbach / Colebrook–White calculation — so the head loss here agrees with a pipe-flow run on the same pipe.",
  status: "ok",
  inputs: [
    { label: "Method", value: "Darcy–Weisbach / Colebrook–White" },
    { label: "Duty discharge Q", value: "0.05 m³/s" },
    { label: "Static lift H_static", value: "20 m" },
    { label: "Residual head H_residual", value: "5 m" },
    { label: "Delivery-pipe length L", value: "200 m" },
    { label: "Delivery-pipe diameter D", value: "0.15 m" },
    { label: "Roughness ε", value: "0.045 mm (commercial steel)" },
    { label: "Minor-loss coefficient ΣK", value: "5" },
    { label: "Pump efficiency η", value: "0.70 (assumed — replace with the manufacturer's figure)" },
    { label: "NPSH required NPSHr", value: "4 m" },
    { label: "Suction lift", value: "3 m" },
    { label: "Suction-line loss h_f,suction", value: "0.5 m" },
  ],
  parameters: [
    { symbol: "Q", name: "Duty discharge", value: "0.05", unit: "m³/s", role: "given" },
    { symbol: "H_{static}", name: "Static lift", value: "20", unit: "m", role: "given" },
    { symbol: "H_{residual}", name: "Residual pressure head at delivery", value: "5", unit: "m", role: "given" },
    { symbol: "L", name: "Delivery-pipe length", value: "200", unit: "m", role: "given" },
    { symbol: "D", name: "Delivery-pipe diameter", value: "0.15", unit: "m", role: "given" },
    { symbol: "A", name: "Flow area", value: "0.01767", unit: "m²", role: "derived" },
    { symbol: "V", name: "Mean velocity", value: "2.8294", unit: "m/s", role: "derived" },
    { symbol: "ε", name: "Absolute roughness", value: "0.045", unit: "mm", role: "given" },
    { symbol: "ν", name: "Kinematic viscosity", value: "1.004e-06", unit: "m²/s", role: "given" },
    { symbol: "Re", name: "Reynolds number", value: "422,722", unit: "", role: "derived" },
    { symbol: "f", name: "Darcy friction factor", value: "0.01648", unit: "", role: "derived" },
    { symbol: "ΣK", name: "Minor-loss coefficient", value: "5", unit: "", role: "given" },
    { symbol: "h_f", name: "Friction head loss", value: "8.9650", unit: "m", role: "derived" },
    { symbol: "H", name: "Total dynamic head", value: "36.005", unit: "m", role: "derived" },
    { symbol: "η", name: "Pump efficiency", value: "0.7", unit: "", role: "given" },
    { symbol: "P_w", name: "Water power", value: "17.661", unit: "kW", role: "derived" },
    { symbol: "P", name: "Shaft power", value: "25.229", unit: "kW", role: "derived" },
    { symbol: "NPSH_a", name: "NPSH available", value: "6.590", unit: "m", role: "derived" },
    { symbol: "NPSH_r", name: "NPSH required", value: "4", unit: "m", role: "given" },
    { symbol: "ΔNPSH", name: "NPSH margin", value: "2.590", unit: "m", role: "derived" },
  ],
  results: [
    { key: "H", symbol: "H", label: "Total dynamic head", value: 36.005, unit: "m", classification: "result" },
    { key: "hf", symbol: "h_f", label: "Friction head loss", value: 8.965, unit: "m", classification: "result" },
    { key: "h_minor", symbol: "h_minor", label: "Minor head loss", value: 2.0402, unit: "m", classification: "result" },
    { key: "V", symbol: "V", label: "Mean velocity", value: 2.8294, unit: "m/s", classification: "result" },
    { key: "P_water", symbol: "P_w", label: "Water power", value: 17.661, unit: "kW", classification: "result" },
    { key: "P_shaft", symbol: "P", label: "Shaft power", value: 25.229, unit: "kW", classification: "result" },
    { key: "NPSHa", symbol: "NPSH_a", label: "NPSH available", value: 6.59, unit: "m", classification: "result" },
    { key: "NPSH_margin", symbol: "ΔNPSH", label: "NPSH margin", value: 2.59, unit: "m", classification: "result" },
    { key: "Re", symbol: "Re", label: "Reynolds number", value: 422722.0, unit: "", classification: "result" },
    { key: "f", symbol: "f", label: "Darcy friction factor", value: 0.01648, unit: "", classification: "result" },
  ],
  assumptions: [
    "steady, incompressible, full-bore (pressurised) flow in a straight prismatic delivery pipe",
    "the pump curve is not modelled — this module sizes the head and power for a stated duty flow, it does not find an operating point",
    "pump efficiency η = 0.70 is the default assumption when no manufacturer figure is supplied — the shaft power scales as 1/η, so replace it with the efficiency at the duty flow",
    "NPSH available uses the sea-level atmospheric head (10.33 m) and the vapour-pressure head of water at 20 °C (0.24 m) unless the user states otherwise",
    "the suction-line loss h_f,suction is taken as given (from a hyd.pipe_flow run on the suction pipe, or 0 when negligible) — it is not computed from a suction pipe here",
    "friction factor from the Colebrook–White relation; roughness and ν constant",
  ],
  steps: [
    {
      label: "Flow area",
      expression: "A = \\dfrac{\\pi}{4}\\,D^{2}",
      substituted: "A = (π/4)·0.15² = 0.01767 m²",
      value: 0.01767,
      unit: "m²",
      formulaId: "pump_area",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "Mean velocity (continuity)",
      expression: "V = \\dfrac{Q}{A}",
      substituted: "V = 0.05/0.01767 = 2.8294 m/s",
      value: 2.8294,
      unit: "m/s",
      formulaId: "pump_velocity",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "Reynolds number",
      expression: "Re = \\dfrac{V\\,D}{\\nu}",
      substituted: "Re = 2.8294·0.15/1.004e-06 = 422,722 (turbulent)",
      value: 422722.0,
      unit: null,
      formulaId: "pump_reynolds",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "Friction factor (Colebrook–White, implicit)",
      expression: "\\dfrac{1}{\\sqrt f} = -2\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7 D} + \\dfrac{2.51}{Re\\sqrt f}\\right)",
      substituted: "iterated for ε/D = 0.0003, Re = 422,722 (seed = Swamee–Jain) → f = 0.01648",
      value: 0.01648,
      unit: null,
      formulaId: "pump_friction_colebrook",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "Friction head loss (Darcy–Weisbach)",
      expression: "h_f = f\\,\\dfrac{L}{D}\\,\\dfrac{V^{2}}{2g}",
      substituted: "h_f = 0.01648·(200/0.15)·2.8294²/(2·9.81) = 8.9650 m",
      value: 8.965,
      unit: "m",
      formulaId: "pump_darcy_weisbach",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "Minor (local) losses",
      expression: "h_{minor} = \\textstyle\\sum K\\,\\dfrac{V^{2}}{2g}",
      substituted: "h_minor = 5·2.8294²/(2·9.81) = 2.0402 m",
      value: 2.0402,
      unit: "m",
      formulaId: "pump_minor_losses",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "Total dynamic head",
      expression: "H = H_{static} + h_f + h_{minor} + H_{residual}",
      substituted: "H = 20 + 8.9650 + 2.0402 + 5 = 36.005 m",
      value: 36.005,
      unit: "m",
      formulaId: "pump_total_dynamic_head",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "Water (hydraulic) power",
      expression: "P_w = \\rho\\,g\\,Q\\,H",
      substituted: "P_w = 1000·9.81·0.05·36.005/1000 = 17.661 kW",
      value: 17.661,
      unit: "kW",
      formulaId: "pump_water_power",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "Shaft power",
      expression: "P = \\dfrac{P_w}{\\eta}",
      substituted: "P = 17.661/0.7 = 25.229 kW (η = 0.70 is the default assumption — replace it with the manufacturer's efficiency at the duty flow)",
      value: 25.229,
      unit: "kW",
      formulaId: "pump_shaft_power",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "NPSH available",
      expression: "NPSH_a = H_{atm} - H_{vap} + z_{suction} - h_{f,suction}",
      substituted: "NPSHa = 10.33 − 0.24 + (-3) − 0.5 = 6.590 m",
      value: 6.59,
      unit: "m",
      formulaId: "pump_npsh_available",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
    {
      label: "NPSH margin",
      expression: "\\Delta NPSH = NPSH_a - NPSH_r",
      substituted: "ΔNPSH = 6.590 − 4 = 2.590 m",
      value: 2.59,
      unit: "m",
      formulaId: "pump_npsh_available",
      citation: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
    },
  ],
  checks: [
    { name: "velocity_positive", passed: true, detail: "V must be ≥ 0 (got 2.8294)" },
    { name: "positive_friction_loss", passed: true, detail: "hf must be ≥ 0 (got 8.965)" },
    { name: "tdh_positive", passed: true, detail: "total dynamic head H = 36.005 m must be positive" },
    { name: "power_positive", passed: true, detail: "shaft power P = 25.229 kW must be positive" },
    { name: "npsh_adequate", passed: true, detail: "NPSH available 6.590 m must reach NPSH required 4 m — otherwise the pump cavitates" },
  ],
  provenance: {
    moduleKey: "hyd.pump_sizing",
    moduleVersion: "0.1.0",
    formulaId: "pump_total_dynamic_head",
    formulaLatex: "H = H_{static} + h_f + h_{minor} + H_{residual}",
    standard: "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required",
  },
};
