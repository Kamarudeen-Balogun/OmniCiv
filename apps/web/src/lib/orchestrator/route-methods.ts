import "server-only";

/**
 * Live-catalog method routing, via the orchestrator's /route-methods.
 *
 * The chat's vocabulary is the live catalog, not a hardcoded list: a
 * plain-words question is routed to the top-k live methods (vector
 * retrieval over the method_routes index, keyword fallback, whole
 * catalog when no index exists yet) before the classifier sees
 * anything. A new module + publish is a new route with no code change.
 *
 * Each returned method carries the catalog slug as `key`, the engine
 * `moduleKey` (the join key to the photo form specs — never the slug),
 * the wizard `href`, and the similarity `score` (null on the catalog
 * fallback). `confident` is the orchestrator's own verdict — the web
 * tier never re-thresholds the score itself.
 *
 * Honest failure, by design: an unconfigured orchestrator, an
 * unreachable one, or an `unavailable` answer throws, so callers fall
 * back to the photo-spec vocabulary instead of routing on nothing.
 */

export type RoutedMethod = {
  /** Catalog slug (e.g. "beam-simply-supported") — the key only when
   *  no photo spec exists for this method's moduleKey. */
  key: string;
  name: string;
  blurb: string;
  /** Wizard link from the catalog, null when the catalog has none. */
  href: string | null;
  /** Engine module key (e.g. "struct.beam_simply_supported") — the
   *  join key to the photo form specs. */
  moduleKey: string | null;
  /** Similarity score, null on the catalog fallback. */
  score: number | null;
};

export type RouteMethodsResult = {
  methods: RoutedMethod[];
  topScore: number;
  confident: boolean;
  retrieval: "vector" | "keyword" | "catalog" | "none";
};

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export async function routeMethods(
  question: string,
  k = 5,
): Promise<RouteMethodsResult> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "Method routing is not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const res = await fetch(`${base}/route-methods`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question, k }),
    signal: AbortSignal.timeout(30_000),
  }).catch(() => {
    throw new Error(
      "Method routing couldn't be reached — it may be waking up after idle. Try again in a minute.",
    );
  });
  const body = (await res.json().catch(() => ({}))) as {
    methods?: unknown;
    topScore?: unknown;
    confident?: unknown;
    retrieval?: unknown;
    unavailable?: unknown;
  };
  if (!res.ok || (typeof body.unavailable === "string" && body.unavailable)) {
    throw new Error(
      typeof body.unavailable === "string" && body.unavailable
        ? body.unavailable
        : "The question couldn't be routed to a calculation.",
    );
  }
  const methods: RoutedMethod[] = Array.isArray(body.methods)
    ? body.methods.filter(isRecord).map((m) => ({
        key: typeof m.key === "string" ? m.key : "",
        name: typeof m.name === "string" ? m.name : "",
        blurb: typeof m.blurb === "string" ? m.blurb : "",
        href: typeof m.href === "string" && m.href ? m.href : null,
        moduleKey: typeof m.moduleKey === "string" && m.moduleKey ? m.moduleKey : null,
        score: typeof m.score === "number" && Number.isFinite(m.score) ? m.score : null,
      })).filter((m) => m.key && m.name)
    : [];
  const retrieval =
    body.retrieval === "vector" ||
    body.retrieval === "keyword" ||
    body.retrieval === "catalog"
      ? body.retrieval
      : "none";
  return {
    methods,
    topScore:
      typeof body.topScore === "number" && Number.isFinite(body.topScore)
        ? body.topScore
        : 0,
    confident: body.confident === true,
    retrieval,
  };
}
