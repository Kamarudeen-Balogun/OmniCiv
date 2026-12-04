#!/usr/bin/env node
/**
 * Auto Publish + Recalculate for OmniCiv.
 *
 * Drives the site's own POST /api/dev/seed endpoint (the same endpoint the
 * Settings "Publish reference content" and "Refresh my calculations" buttons
 * call). Used by .github/workflows/auto-publish.yml on every relevant push
 * to main.
 *
 * Modes (one per invocation):
 *   check-secrets  Verify SEED_TOKEN is set; fail clearly naming the secret
 *                  and where to create it.
 *   wait-web       Poll the live seed plan until it proves the deployed web
 *                  build is the checked-out code (see below), or fail after
 *                  the timeout.
 *   publish        GET the seed plan, then POST every catalog batch
 *                  (methods, library, tracks, courses) it lists. Each
 *                  batch retries transient 5xx (502/503/504) up to 3
 *                  attempts with backoff, so one bad response no longer
 *                  kills the whole publish (runs #23/#24, 2026-12-04).
 *                  When the batches land, the orchestrator hooks run:
 *                  the route index is rebuilt (the chat's vocabulary is
 *                  the live catalog) and the knowledge library is
 *                  re-ingested (bulk feeding) — both best-effort, so a
 *                  failed index never fails a publish that succeeded.
 *   index-routes   Rebuild the orchestrator's method route index only
 *                  (manual re-run when the post-publish hook warned).
 *   refresh        POST every testing example (scope=examples), retrying
 *                  version-mismatch / 5xx failures until the deadline.
 *   dry-run        With publish/refresh: enumerate the calls from the local
 *                  checkout (no network, no token) and print them instead
 *                  of sending anything. Requires apps/web/node_modules.
 *
 * How wait-web proves the new build is live (no Render API key needed):
 * the plan GET returns the testing examples with their module versions,
 * which come from the deployed web code's bundled example files. The script
 * computes the expected versions from the local checkout (same loader the
 * fallback generator uses) and compares. The FIRST poll's versions are
 * recorded as the baseline: if the expected versions differ from the
 * baseline, the push changed a version, so matching versions later PROVE
 * the new build is serving. If they are identical, the push is
 * version-neutral (e.g. a pure methods/references change), so the script
 * additionally waits until 5 minutes have elapsed since it started — longer
 * than the ~3-4 min a web deploy takes — before proceeding. A version
 * mismatch that never resolves fails clearly after the timeout.
 *
 * Env: APP_URL (default https://omniciv-web.onrender.com),
 *      ORCHESTRATOR_URL (default https://omniciv-orchestrator.onrender.com),
 *      SEED_TOKEN (ops token for /api/dev/seed, x-seed-token header).
 *
 * The secret value is never printed — only whether it is set.
 * Node 20+ (global fetch). No dependencies.
 */
"use strict";

const APP_URL = (process.env.APP_URL || "https://omniciv-web.onrender.com").replace(/\/$/, "");
const ORCHESTRATOR_URL = (process.env.ORCHESTRATOR_URL || "https://omniciv-orchestrator.onrender.com").replace(/\/$/, "");

const args = process.argv.slice(2);
const mode = args[0] || "";
const flags = {};
for (let i = 1; i < args.length; i++) {
  const m = args[i].match(/^--([a-z-]+)(?:=(.*))?$/);
  if (!m) fail(`Unexpected argument: ${args[i]}`);
  if (m[2] !== undefined) {
    flags[m[1]] = m[2];
  } else if (i + 1 < args.length && !args[i + 1].startsWith("--")) {
    flags[m[1]] = args[++i]; // space-separated value: --service srv-xxx
  } else {
    flags[m[1]] = true; // bare flag: --dry-run
  }
}
const DRY_RUN = flags["dry-run"] === true || flags["dry-run"] === "true";

function fail(message) {
  console.error(`auto-publish: ERROR: ${message}`);
  process.exit(1);
}
function log(message) {
  console.log(`auto-publish: ${message}`);
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
function secretStatus(name) {
  const v = process.env[name];
  return v && v.length > 0 ? `set (${v.length} chars)` : "MISSING";
}

/** fetch with a per-request timeout; returns { status, text, json }. */
async function timedFetch(url, options, timeoutMs = 120000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* non-JSON body (e.g. an error page) — keep the raw text */
    }
    return { status: res.status, text, json };
  } finally {
    clearTimeout(timer);
  }
}

// ── Secrets ─────────────────────────────────────────────────────────────────

function checkSecrets() {
  log(`SEED_TOKEN: ${secretStatus("SEED_TOKEN")}`);
  if (!process.env.SEED_TOKEN) {
    fail(
      `Missing secret: SEED_TOKEN. Set the same random value as the SEED_TOKEN ` +
        `env var on the omniciv-web service in Render AND as a GitHub repo secret ` +
        `(Settings → Secrets and variables → Actions). Add it, then re-run this ` +
        `workflow from the Actions tab (Run workflow).`,
    );
  }
  log("All required secrets are set.");
}

// ── Wait for the new web build ──────────────────────────────────────────────

// Expected testing-example versions from the local checkout, via the same TS
// loader the fallback generator uses. Keyed by "module" or "module:example".
function expectedVersions() {
  const loadWeb = require("./web-runtime.cjs");
  const { getTestingExamples } = loadWeb("lib/db/testing-seed.ts");
  const map = new Map();
  for (const ex of getTestingExamples()) {
    map.set(ex.exampleId ? `${ex.key}:${ex.exampleId}` : ex.key, ex.version);
  }
  return map;
}

function planVersions(plan) {
  const map = new Map();
  for (const ex of plan.examples || []) {
    map.set(ex.exampleId ? `${ex.key}:${ex.exampleId}` : ex.key, ex.version);
  }
  return map;
}

function versionsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
}

function versionsDiff(expected, live) {
  const diffs = [];
  for (const [k, v] of expected) {
    if (!live.has(k)) diffs.push(`${k} (missing live)`);
    else if (live.get(k) !== v) diffs.push(`${k} (want ${v}, live ${live.get(k)})`);
  }
  for (const k of live.keys()) if (!expected.has(k)) diffs.push(`${k} (unexpected live)`);
  return diffs;
}

// Poll the live seed plan until it proves the deployed web build is this
// checkout (see the header comment). Never fails on a transient plan error —
// the service may be waking from sleep — just keeps polling to the deadline.
async function waitWeb() {
  const timeoutMin = Number(flags["timeout-min"] || 30);
  // Test overrides (not used by the workflow): WAIT_FLOOR_MIN, WAIT_POLL_SEC.
  const floorMin = Number(process.env.WAIT_FLOOR_MIN || 5); // minimum wait for version-neutral pushes (web deploys take ~3-4 min)
  const pollSec = Number(process.env.WAIT_POLL_SEC || 30);
  const started = Date.now();
  const deadline = started + timeoutMin * 60_000;
  const expected = expectedVersions();
  log(`Waiting up to ${timeoutMin} min for the deployed web build to match this checkout (${expected.size} testing examples)…`);
  let baseline = null;
  for (;;) {
    let plan = null;
    let planError = null;
    try {
      plan = await getPlan();
    } catch (err) {
      planError = String((err && err.message) || err);
      if (/rejected the token/i.test(planError)) fail(planError);
    }
    if (plan) {
      const live = planVersions(plan);
      if (baseline === null) {
        baseline = live;
        if (versionsEqual(expected, live)) {
          log("First poll already matches the expected versions — this push is version-neutral; applying the 5-minute floor.");
        } else {
          log(`Baseline (old build) recorded; waiting for versions to flip: ${versionsDiff(expected, live).slice(0, 5).join("; ")}${versionsDiff(expected, live).length > 5 ? "…" : ""}`);
        }
      }
      if (versionsEqual(expected, live)) {
        const versionChanged = !versionsEqual(expected, baseline);
        const floorReached = Date.now() - started >= floorMin * 60_000;
        if (versionChanged || floorReached) {
          log(
            versionChanged
              ? "Live plan versions match the checkout — the new web build is serving."
              : `Live plan versions match and the ${floorMin}-minute floor has passed — proceeding.`,
          );
          return;
        }
        log(`Versions match but the ${floorMin}-minute floor has not passed yet — still waiting…`);
      } else {
        log(`Versions still differ — still waiting… (${versionsDiff(expected, live).slice(0, 3).join("; ")})`);
      }
    } else {
      log(`Plan GET failed (will keep polling until the deadline): ${planError.slice(0, 200)}`);
    }
    if (Date.now() > deadline) {
      fail(
        `Timed out after ${timeoutMin} min waiting for the deployed web build to match this checkout. ` +
          `The Render deploy may still be building, or auto-deploy may be off — check the omniciv-web deploys in the Render dashboard, then re-run this workflow from the Actions tab.`,
      );
    }
    await sleep(pollSec * 1000);
  }
}

// ── Seed endpoint ───────────────────────────────────────────────────────────

function seedHeaders() {
  const token = process.env.SEED_TOKEN;
  if (!token) fail("SEED_TOKEN is not set (see check-secrets).");
  return { Accept: "application/json", "x-seed-token": token };
}

/** POST one seed batch; throws on failure so callers can retry or fail fast. */
async function seedPost(path, label) {
  const url = `${APP_URL}/api/dev/seed${path}`;
  const { status, text, json } = await timedFetch(url, { method: "POST", headers: seedHeaders() });
  if (status === 401 || status === 403)
    throw new Error(
      `${label}: the seed endpoint rejected the token (HTTP ${status}). The SEED_TOKEN GitHub secret must match the SEED_TOKEN env var on the omniciv-web service in Render.`,
    );
  if (status < 200 || status >= 300)
    throw new Error(`${label}: HTTP ${status}: ${(json && json.error) || text.slice(0, 300)}`);
  if (!json || json.ok !== true)
    throw new Error(`${label}: unexpected response: ${text.slice(0, 300)}`);
  return json;
}

/**
 * A seed POST failure worth retrying: the live site answered with a
 * transient 5xx (502/503/504 — Render free tier under load, or a deploy
 * transition). Runs #23/#24 (2026-12-04) both died in publish() on
 * exactly this: an HTTP 502 HTML page from /api/dev/seed, a different
 * batch each time, after 28 and 34 batches had already succeeded — a
 * transient server-side failure, not a content defect. Anything else
 * (401/403 token rejection, 400, a DB-registration error) fails fast
 * and is never retried.
 */
function isTransient5xx(message) {
  return /HTTP (502|503|504)\b/.test(message || "");
}

// Delays between publish retries (ms). Test override (not used by the
// workflow): PUBLISH_RETRY_DELAY_MS, comma-separated, e.g. "10,20".
function publishRetryDelays() {
  const raw = process.env.PUBLISH_RETRY_DELAY_MS;
  if (raw) {
    const parsed = raw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0);
    if (parsed.length) return parsed;
  }
  return [10_000, 30_000];
}

/**
 * POST one seed batch, retrying transient 5xx responses with backoff —
 * up to 3 attempts total. One bad response used to kill the whole
 * 43-batch publish: publish() had no retry at all, while refresh()
 * retries 5xx until its deadline. A batch that still fails after its
 * retries throws, so a genuinely broken batch still fails the run
 * loudly instead of being silently skipped.
 */
async function seedPostWithRetry(query, label) {
  const delays = publishRetryDelays();
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await seedPost(query, label);
    } catch (err) {
      lastErr = err;
      const message = String((err && err.message) || err);
      if (!isTransient5xx(message) || attempt === 3) throw err;
      const waitMs = delays[Math.min(attempt - 1, delays.length - 1)];
      log(
        `  retryable 5xx on ${label} (attempt ${attempt}/3): ${message.slice(0, 200)} — waiting ${Math.round(waitMs / 1000)}s before retry…`,
      );
      await sleep(waitMs);
    }
  }
  throw lastErr; // unreachable — the loop always returns or throws
}

// ── Orchestrator hooks (smarts build, 2026-12-04) ─────────────────────────
// After the catalog batches land, the chat's routing vocabulary and its
// reference library must be re-indexed from the new catalog, or the chat
// keeps routing against yesterday's methods. Both calls are BEST-EFFORT
// from publish(): a warning is logged and the run continues — a failed
// index must never fail a publish that already succeeded (the admin can
// re-run the index-routes mode by hand, or the next publish re-indexes
// again). The orchestrator may be asleep (Render free tier) — the index
// calls allow 5 minutes, which covers the ~1 min wake plus the embed
// batches. No auth: same trust model as the orchestrator's other
// endpoints — the web tier gates by admin, and these calls only rebuild
// indexes from data the publish already wrote.

async function orchestratorPost(path, label) {
  const url = `${ORCHESTRATOR_URL}${path}`;
  const { status, text, json } = await timedFetch(
    url,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" },
    300000,
  );
  if (status < 200 || status >= 300)
    throw new Error(`${label}: HTTP ${status}: ${(json && (json.detail || json.error)) || text.slice(0, 300)}`);
  return json || {};
}

/**
 * Rebuild the method route index from the live catalog. With fatal=false
 * (the post-publish hook) a failure only warns and returns null; with
 * fatal=true (the index-routes mode) it throws so the run fails loudly.
 */
async function indexMethodRoutes({ fatal = false } = {}) {
  try {
    const res = await orchestratorPost("/index-method-routes", "index-method-routes");
    if (res.unavailable) throw new Error(res.unavailable);
    const c = res.counts || {};
    log(
      `Route index rebuilt: ${c.total ?? "?"} methods, ${c.newly_embedded ?? "?"} newly embedded, ` +
        `${c.removed_stale ?? 0} stale removed${c.embedding_error ? `, embedding error: ${String(c.embedding_error).slice(0, 200)}` : ""}.`,
    );
    return res;
  } catch (err) {
    const message = String((err && err.message) || err).slice(0, 300);
    if (fatal) throw new Error(`Route index rebuild failed: ${message}`);
    log(`WARNING: route index rebuild failed (the publish itself succeeded): ${message} — re-run \`node infra/scripts/auto-publish.cjs index-routes\` once the orchestrator is up.`);
    return null;
  }
}

/** Re-ingest the knowledge library (bulk feeding — incremental, the
 * orchestrator embeds only the diff). Best-effort, like the route index. */
async function ingestKnowledge() {
  try {
    const res = await orchestratorPost("/ingest-knowledge", "ingest-knowledge");
    if (res.unavailable) throw new Error(res.unavailable);
    const c = res.counts || {};
    log(
      `Knowledge ingest: ${c.total ?? "?"} chunks, ${c.embedded ?? "?"} embedded, ` +
        `${c.removed_stale ?? 0} stale removed${c.embedding_error ? `, embedding error: ${String(c.embedding_error).slice(0, 200)}` : ""}.`,
    );
    return res;
  } catch (err) {
    log(`WARNING: knowledge ingest failed (the publish itself succeeded): ${String((err && err.message) || err).slice(0, 300)} — re-run it from Settings → Admin once the orchestrator is up.`);
    return null;
  }
}

async function getPlan() {
  const url = `${APP_URL}/api/dev/seed`;
  const { status, text, json } = await timedFetch(url, { headers: seedHeaders() });
  if (status === 401 || status === 403)
    throw new Error(`Plan GET: the seed endpoint rejected the token (HTTP ${status}). The SEED_TOKEN GitHub secret must match the SEED_TOKEN env var on the omniciv-web service in Render.`);
  if (status < 200 || status >= 300 || !json || json.ok !== true)
    // Throw (do NOT fail()) so waitWeb can treat this as transient and keep
    // polling to its deadline: during a Render deploy transition the site can
    // briefly answer the plan GET with its HTML app shell (HTTP 200) instead
    // of JSON. Failing fast here killed run #2 in 3s for exactly that. The
    // token case above still fails fast via waitWeb's /rejected the token/ check.
    // In publish()/refresh() a throw reaches main's .catch and fails the run,
    // same as before.
    throw new Error(`Plan GET failed (HTTP ${status}): ${(json && json.error) || text.slice(0, 300)}`);
  return json;
}

function catalogCalls(plan) {
  return (plan.catalog || []).map((entry) => {
    let query = `?scope=catalog&part=${entry.part}`;
    if (entry.part === "course") query += `&course=${encodeURIComponent(entry.id)}`;
    if (entry.part === "track") query += `&track=${encodeURIComponent(entry.id)}`;
    return { label: `catalog ${entry.part}${entry.id ? ` ${entry.id}` : ""} (${entry.title})`, query };
  });
}

function exampleCalls(plan) {
  return (plan.examples || []).map((ex) => {
    let query = `?scope=examples&module=${encodeURIComponent(ex.key)}`;
    if (ex.exampleId) query += `&example=${encodeURIComponent(ex.exampleId)}`;
    return { label: `example ${ex.key}${ex.exampleId ? `:${ex.exampleId}` : ""} (${ex.title})`, query, key: ex.key, exampleId: ex.exampleId };
  });
}

// Dry-run enumerates from the local checkout instead of the live plan, so it
// needs no network and no token. Uses the same TS loader as the fallback
// generator (infra/scripts/web-runtime.cjs).
function localPlan() {
  const loadWeb = require("./web-runtime.cjs");
  const { getTestingExamples } = loadWeb("lib/db/testing-seed.ts");
  const { METHODS } = loadWeb("lib/data/methods.ts");
  const { COURSES, TRACKS } = loadWeb("lib/data/learn.ts");
  void METHODS;
  return {
    examples: getTestingExamples(),
    catalog: [
      { part: "methods", title: "Methods" },
      { part: "library", title: "Materials and standards" },
      ...TRACKS.map((t) => ({ part: "track", id: t.slug, title: t.title })),
      ...COURSES.map((c) => ({ part: "course", id: c.id, title: c.title })),
    ],
  };
}

async function publish() {
  let calls;
  if (DRY_RUN) {
    const plan = localPlan();
    calls = catalogCalls(plan);
    log(`DRY RUN — would POST ${calls.length} catalog batches to ${APP_URL}/api/dev/seed (no requests sent):`);
    for (const c of calls) log(`  POST ${c.query}   # ${c.label}`);
    log(`DRY RUN — would then POST ${ORCHESTRATOR_URL}/index-method-routes and ${ORCHESTRATOR_URL}/ingest-knowledge (best-effort hooks).`);
    log("Dry run complete. Nothing was sent.");
    return;
  }
  const plan = await getPlan();
  calls = catalogCalls(plan);
  log(`Publishing ${calls.length} catalog batches…`);
  let done = 0;
  for (const c of calls) {
    const res = await seedPostWithRetry(c.query, c.label);
    const counts = Object.entries(res.seeded || {}).map(([k, v]) => `${k}=${v}`).join(", ");
    log(`  ok: ${c.label}${counts ? ` [${counts}]` : ""}`);
    done++;
  }
  log(`Publish complete: ${done}/${calls.length} batches.`);
  // Re-index what the publish changed: the route index (the chat's
  // vocabulary is the live catalog) and the knowledge library (bulk
  // feeding, incremental — only the diff is embedded). Best-effort:
  // either hook warning must not fail a publish that already succeeded.
  await indexMethodRoutes();
  await ingestKnowledge();
}

function isVersionMismatch(message) {
  return /Deploy the matching engine and retry/i.test(message || "");
}
function isDbRegistration(message) {
  return /Apply the database registration/i.test(message || "");
}

async function refresh() {
  const deadlineMin = Number(flags["deadline-min"] || 30);
  if (DRY_RUN) {
    const plan = localPlan();
    const calls = exampleCalls(plan);
    log(`DRY RUN — would POST ${calls.length} testing examples to ${APP_URL}/api/dev/seed (no requests sent):`);
    for (const c of calls) log(`  POST ${c.query}   # ${c.label}`);
    log("Dry run complete. Nothing was sent.");
    return;
  }
  const plan = await getPlan();
  const calls = exampleCalls(plan);
  log(`Refreshing ${calls.length} testing examples (deadline ${deadlineMin} min)…`);
  const deadline = Date.now() + deadlineMin * 60_000;
  // Test override (not used by the workflow): REFRESH_RETRY_SEC, default 60.
  const retrySec = Number(process.env.REFRESH_RETRY_SEC || 60);
  const pending = new Map(calls.map((c) => [c.query, c]));
  const done = [];
  let pass = 0;
  while (pending.size) {
    pass++;
    const failures = [];
    for (const [query, c] of [...pending]) {
      try {
        const res = await seedPost(query, c.label);
        const a = res.analysis || {};
        log(`  ok: ${c.label} → ${a.slug || ""}${a.changed ? " (changed)" : " (unchanged)"}`);
        pending.delete(query);
        done.push(c.label);
      } catch (err) {
        failures.push({ query, label: c.label, message: String(err && err.message ? err.message : err) });
      }
    }
    if (!pending.size) break;
    // Classify the failures: version mismatch / 5xx / timeout → retry;
    // anything else (e.g. missing DB registration) → fail fast.
    const retryable = [];
    for (const f of failures) {
      if (isDbRegistration(f.message)) {
        fail(
          `${f.message} — apply the named migration to the live database, then re-run this workflow from the Actions tab.`,
        );
      }
      if (/rejected the token|Choose a registered testing module/i.test(f.message)) {
        fail(`${f.message} — not retryable; fix the cause and re-run this workflow from the Actions tab.`);
      }
      log(`  retryable failure: ${f.label}: ${f.message.slice(0, 200)}`);
      retryable.push(f);
    }
    if (!retryable.length) fail(`Refresh failed on ${failures.length} example(s); see the failures above.`);
    if (Date.now() > deadline)
      fail(
        `Timed out after ${deadlineMin} min with ${pending.size} example(s) still failing (${[...pending.values()].map((c) => c.label).join(", ")}). ` +
          `The compute service is probably still deploying an older engine — check its deploys in the Render dashboard, then re-run this workflow from the Actions tab.`,
      );
    log(`Pass ${pass} done: ${done.length}/${calls.length} refreshed, ${pending.size} still failing — waiting ${retrySec}s before retry…`);
    await sleep(retrySec * 1000);
  }
  log(`Refresh complete: ${done.length}/${calls.length} testing examples.`);
}

// ── Main ────────────────────────────────────────────────────────────────────

(async () => {
  switch (mode) {
    case "check-secrets":
      checkSecrets();
      break;
    case "wait-web":
      await waitWeb();
      break;
    case "publish":
      await publish();
      break;
    case "index-routes":
      await indexMethodRoutes({ fatal: true });
      break;
    case "refresh":
      await refresh();
      break;
    case "dry-run":
      fail("Use --dry-run with publish or refresh, e.g. node infra/scripts/auto-publish.cjs publish --dry-run");
      break;
    case "":
      fail("Usage: node infra/scripts/auto-publish.cjs <check-secrets|wait-web|publish|index-routes|refresh> [--dry-run] [--timeout-min n] [--deadline-min n]");
      break;
    default:
      fail(`Unknown mode: ${mode}`);
  }
})().catch((err) => {
  fail(err && err.message ? err.message : String(err));
});
