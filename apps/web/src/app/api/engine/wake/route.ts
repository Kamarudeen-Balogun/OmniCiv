import { NextResponse } from "next/server";
import { engineBaseUrl, publicEngineUrl, engineHealthUrl } from "@/lib/compute/engine-url";

// Cold-start wake trigger for the compute engine. Render's free tier spins a
// service down after ~15 min idle; the next request wakes it but takes ~25s. The
// browser can't do this itself — the compute service sets no CORS headers — so the
// wake is proxied here.
//
// The hard-won lesson (see the wake saga): a hibernating Render service RATE-LIMITS
// requests to wake it — it answers a burst with `429 Too Many Requests` and
// `x-render-routing: hibernate-rate-limited`, and throttles *every* request in the
// burst, including the one that would have triggered the boot. The old design fired
// a storm (this POST + a health poll every 3s + the status surfaces' own polls) and
// so could never wake a sleeping engine. The cure is the opposite: send ONE request
// and HOLD it — Render holds a single request open while it boots (~25s) and answers
// when ready. This route does exactly that, retrying gently (spaced, never bursty)
// if it still meets the rate-limit, all within one held request the client waits on.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Total server-side time budget for a wake, across attempts. Kept just under the
// client's 90s countdown so the POST always resolves before the UI gives up.
const WAKE_BUDGET_MS = 85_000;
// Per-attempt ceiling. Render HOLDS a single request while the container boots and
// answers when ready, so one attempt must be allowed to run well past a cold start
// (measured ~23.5s). 35s covers it with margin; a slow boot rolls into a 2nd attempt.
const ATTEMPT_TIMEOUT_MS = 35_000;
// Pause after a hibernate rate-limit (429) before the next single attempt. The only
// thing that clears the throttle is to stop bursting and let the window pass, so we
// wait — honoring an explicit Retry-After when Render sends one.
const RETRY_BACKOFF_MS = 15_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST() {
  const base = engineBaseUrl();
  const directUrl = publicEngineUrl();

  if (!base) {
    // Nothing to wake — the engine isn't configured for this deployment.
    return NextResponse.json(
      { triggered: false, online: false, reason: "not-configured", directUrl },
      { headers: { "cache-control": "no-store" } },
    );
  }

  const startedAt = Date.now();
  const deadline = startedAt + WAKE_BUDGET_MS;
  let attempts = 0;
  let lastStatus = 0;
  let lastRouting: string | null = null;

  while (Date.now() < deadline) {
    attempts += 1;
    const remaining = deadline - Date.now();
    try {
      const res = await fetch(engineHealthUrl(base), {
        cache: "no-store",
        signal: AbortSignal.timeout(Math.min(ATTEMPT_TIMEOUT_MS, remaining)),
      });
      lastStatus = res.status;
      lastRouting = res.headers.get("x-render-routing");

      // Answered → the container is up.
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { engine_version?: string; version?: string }
          | null;
        return NextResponse.json(
          {
            triggered: true,
            online: true,
            version: data?.engine_version ?? data?.version,
            directUrl,
            diag: { attempts, elapsedMs: Date.now() - startedAt, lastStatus },
          },
          { headers: { "cache-control": "no-store" } },
        );
      }

      // Non-200 — for a sleeping service this is the hibernate rate-limit (429).
      // The boot was NOT triggered; the only cure is to wait out the window and
      // try again with a single request. Never burst.
      const retryAfter = Number(res.headers.get("retry-after"));
      await res.text().catch(() => ""); // drain the body so the socket frees
      const waitMs =
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : RETRY_BACKOFF_MS;
      if (Date.now() + waitMs >= deadline) break;
      await sleep(waitMs);
    } catch (err) {
      const name = (err as { name?: string } | null)?.name;
      const timedOut = name === "TimeoutError" || name === "AbortError";
      if (!timedOut) {
        // Never reached the engine (bad host / DNS / refused): a wrong COMPUTE_URL,
        // not a boot. No amount of retrying helps — say so honestly.
        return NextResponse.json(
          {
            triggered: false,
            online: false,
            reason: "unreachable",
            directUrl,
            diag: { attempts, elapsedMs: Date.now() - startedAt, errName: name ?? "unknown" },
          },
          { headers: { "cache-control": "no-store" } },
        );
      }
      // Held-but-slow: Render was booting and didn't answer within the attempt
      // window. That's progress, not a rate-limit — loop straight into another
      // held attempt while budget remains (no backoff).
    }
  }

  // Budget spent without a 200 — still booting or still throttled. The client
  // surfaces this as "still starting" with a Wake-again button.
  return NextResponse.json(
    {
      triggered: true,
      online: false,
      reason: "booting",
      directUrl,
      diag: { attempts, elapsedMs: Date.now() - startedAt, lastStatus, lastRouting },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
