import { applyVaryValue } from "@/lib/compute/what-if";

/**
 * Uncertainty sampling — the caller side of POST /uncertainty/{module}.
 *
 * The user states how precisely each input was measured (± with a
 * distribution); this draws the sample payloads the engine runs. The
 * sampling lives HERE, not in the engine, because drawing a sample means
 * rebuilding a payload — and payload semantics (the beam span → support
 * rule in `applyVaryValue`) live in the web tier. The engine only runs
 * modules and summarises the spread.
 *
 * Distributions (GUM convention — stated wherever the numbers are shown):
 * - "normal": ± is the 95% expanded uncertainty, so σ = ±/2. A span
 *   measured as 8 m ± 0.02 m is Normal(8, 0.01).
 * - "uniform": ± is the half-width — the value is equally likely anywhere
 *   in [nominal − ±, nominal + ±]. For a reading taken to the nearest
 *   unit, ± is half the last digit.
 *
 * Deterministic: mulberry32 seeded from the request, so the same
 * uncertainties always draw the same samples — the seed is echoed in the
 * response and the engine's input hash covers the samples, so a run
 * reproduces exactly.
 */

export type UncertaintyDistribution = "normal" | "uniform";

export type UncertaintySpec = {
  /** Half-width / 95% expanded uncertainty, in the input's own units. */
  plusminus: number;
  distribution: UncertaintyDistribution;
};

export type UncertaintyResultRow = {
  key: string;
  symbol: string;
  label: string;
  unit: string;
  nominal: number;
  n: number;
  mean: number;
  sd: number;
  p5: number;
  p95: number;
  min: number;
  max: number;
  relative_sd: number | null;
};

export type UncertaintyDriver = { input: string; rho: number };

export type UncertaintyOutcome = {
  moduleKey: string;
  results: UncertaintyResultRow[];
  /** Top drivers per result (up to 3, by |Spearman rho|). */
  drivers: { result: string; top: UncertaintyDriver[] }[];
  /** Inputs ranked by their strongest |rho| across all results. */
  overallDrivers: { input: string; max_abs_rho: number }[];
  samplesRequested: number;
  samplesSucceeded: number;
  samplesFailed: number;
  seed: number;
};

export const UNCERTAINTY_SAMPLES = 1000;

/**
 * Map the engine's POST /uncertainty/{module} reply onto UncertaintyOutcome.
 *
 * The engine answers in snake_case (`module_key`, `overall_drivers`,
 * `samples_requested`, …); the panel reads camelCase. Reading the engine
 * keys straight off as camelCase returned `undefined` for every count, and
 * the panel then threw on `overallDrivers.length` during render — the whole
 * analysis page fell into the error boundary (2026-12-01, 3/3). This mapper
 * is the single translation point: it accepts either casing, validates the
 * shape, and returns null when the reply is unusable so the action can
 * answer with the engine's own error instead of handing the panel a
 * half-empty outcome. Arrays and counts default defensively (never
 * undefined) so a short reply can still render.
 */
export function mapUncertaintyResponse(data: unknown): UncertaintyOutcome | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  const pick = (snake: string, camel: string): unknown =>
    d[snake] !== undefined ? d[snake] : d[camel];
  const asNum = (v: unknown, fallback = 0): number =>
    typeof v === "number" && Number.isFinite(v) ? v : fallback;
  const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

  const rawResults = asArr(pick("results", "results"));
  if (rawResults.length === 0) return null;
  const results: UncertaintyResultRow[] = [];
  for (const raw of rawResults) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const r = raw as Record<string, unknown>;
    if (typeof r.key !== "string" || !r.key) continue;
    const nums = ["nominal", "n", "mean", "sd", "p5", "p95", "min", "max"].every(
      (k) => typeof r[k] === "number" && Number.isFinite(r[k] as number),
    );
    if (!nums) continue;
    results.push({
      key: r.key,
      symbol: typeof r.symbol === "string" ? r.symbol : r.key,
      label: typeof r.label === "string" ? r.label : r.key,
      unit: typeof r.unit === "string" ? r.unit : "",
      nominal: r.nominal as number,
      n: r.n as number,
      mean: r.mean as number,
      sd: r.sd as number,
      p5: r.p5 as number,
      p95: r.p95 as number,
      min: r.min as number,
      max: r.max as number,
      relative_sd:
        r.relative_sd === null || typeof r.relative_sd === "number"
          ? (r.relative_sd as number | null)
          : null,
    });
  }
  if (results.length === 0) return null;

  const drivers = asArr(pick("drivers", "drivers")).flatMap((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
    const row = raw as Record<string, unknown>;
    if (typeof row.result !== "string") return [];
    const top = asArr(row.top).flatMap((t) => {
      if (!t || typeof t !== "object" || Array.isArray(t)) return [];
      const d2 = t as Record<string, unknown>;
      return typeof d2.input === "string" && typeof d2.rho === "number" && Number.isFinite(d2.rho)
        ? [{ input: d2.input, rho: d2.rho }]
        : [];
    });
    return [{ result: row.result, top }];
  });
  const overallDrivers = asArr(pick("overall_drivers", "overallDrivers")).flatMap((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
    const row = raw as Record<string, unknown>;
    return typeof row.input === "string" &&
      typeof row.max_abs_rho === "number" &&
      Number.isFinite(row.max_abs_rho)
      ? [{ input: row.input, max_abs_rho: row.max_abs_rho }]
      : [];
  });

  return {
    moduleKey:
      typeof pick("module_key", "moduleKey") === "string"
        ? (pick("module_key", "moduleKey") as string)
        : "",
    results,
    drivers,
    overallDrivers,
    samplesRequested: asNum(pick("samples_requested", "samplesRequested")),
    samplesSucceeded: asNum(pick("samples_succeeded", "samplesSucceeded")),
    samplesFailed: asNum(pick("samples_failed", "samplesFailed")),
    seed: asNum(pick("seed", "seed")),
  };
}

/** mulberry32 — small, fast, deterministic; seed is a 32-bit int. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One normal draw (Box–Muller) from a uniform source. */
function normalDraw(rand: () => number): number {
  let u = 0;
  while (u === 0) u = rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Draw `count` sample payloads from the nominal inputs. Each uncertain key
 * is sampled independently around its nominal value; every other input
 * stays exactly as stored. A sampled span moves the supports with it
 * (applyVaryValue) — the same rule as what-if, so a sampled beam stays a
 * simply-supported beam of the sampled length.
 */
export function drawSamples(
  nominal: Record<string, unknown>,
  uncertainties: Record<string, UncertaintySpec>,
  count: number,
  seed: number,
): Record<string, unknown>[] {
  const rand = mulberry32(seed);
  const keys = Object.keys(uncertainties);
  const out: Record<string, unknown>[] = [];
  for (let i = 0; i < count; i++) {
    let payload: Record<string, unknown> = { ...nominal };
    for (const key of keys) {
      const spec = uncertainties[key];
      const current = nominal[key];
      const base =
        typeof current === "number"
          ? current
          : typeof current === "object" && current !== null && typeof (current as { value?: unknown }).value === "number"
            ? (current as { value: number }).value
            : null;
      if (base === null) continue;
      const delta =
        spec.distribution === "uniform"
          ? (rand() * 2 - 1) * spec.plusminus
          : normalDraw(rand) * (spec.plusminus / 2);
      payload = applyVaryValue(payload, key, base + delta);
    }
    out.push(payload);
  }
  return out;
}
