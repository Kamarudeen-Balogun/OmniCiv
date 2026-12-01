import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { engineBaseUrl, publicEngineUrl, engineHealthUrl } from "@/lib/compute/engine-url";

// Server-side FALLBACK wake for the compute engine, used only when the browser
// can't trigger the boot itself (no public https engine URL to hit). The primary
// wake path is client-side: the browser sends one real request straight to the
// engine — the way Render actually wakes a hibernating free service — and this
// route is not called (see useEngineStatus.ts / [[engine-cold-start-wake]]).
//
// The hard-won lesson: a hibernating Render service RATE-LIMITS server-to-server
// wake requests — `429` with `x-render-routing: hibernate-rate-limited` — and a
// *burst* keeps that window tripped so it never boots. So this does the opposite
// of the old poll storm: it sends ONE request and HOLDS it through the cold boot
// (~25s), and if it still meets the rate-limit it says so honestly and STOPS —
// retrying would only sustain the throttle. No retry loop, ever.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// How long to hold the single request while the container boots. Kept under the
// client's 90s wake window so the POST resolves before the UI gives up.
const WAKE_HOLD_MS = 85_000;

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "engine-wake", 10, 60_000);
  if (limited) return limited;
  const base = engineBaseUrl();
  const directUrl = publicEngineUrl();

  if (!base) {
    // Nothing to wake — the engine isn't configured for this deployment.
    return NextResponse.json(
      { triggered: false, online: false, reason: "not-configured", directUrl },
      { headers: { "cache-control": "no-store" } },
    );
  }

  try {
    // ONE held request. Render holds a single request open while it spins the
    // container up and answers when ready — so this can legitimately run for the
    // whole cold start. No retry: if we get throttled, retrying re-trips it.
    const res = await fetch(engineHealthUrl(base), {
      cache: "no-store",
      signal: AbortSignal.timeout(WAKE_HOLD_MS),
    });

    if (res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { engine_version?: string; version?: string }
        | null;
      return NextResponse.json(
        { triggered: true, online: true, version: data?.engine_version ?? data?.version, directUrl },
        { headers: { "cache-control": "no-store" } },
      );
    }

    // Non-200 from Render's edge — for a sleeping service this is the hibernate
    // rate-limit (429). The boot was NOT triggered. Report it and STOP; the only
    // cure is to stop touching it and let the window drain, then wake once more.
    await res.text().catch(() => ""); // drain the body so the socket frees
    const throttled =
      res.status === 429 || res.headers.get("x-render-routing") === "hibernate-rate-limited";
    return NextResponse.json(
      { triggered: false, online: false, reason: throttled ? "throttled" : "booting", directUrl },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (err) {
    const name = (err as { name?: string } | null)?.name;
    const timedOut = name === "TimeoutError" || name === "AbortError";
    if (timedOut) {
      // Held through the whole window but never answered — Render was booting and
      // just didn't finish in time. That's progress, not a failure: still coming up.
      return NextResponse.json(
        { triggered: true, online: false, reason: "booting", directUrl },
        { headers: { "cache-control": "no-store" } },
      );
    }
    // Never reached the engine (bad host / DNS / refused): a wrong COMPUTE_URL,
    // not a boot. No amount of retrying helps — say so honestly.
    return NextResponse.json(
      { triggered: false, online: false, reason: "unreachable", directUrl },
      { headers: { "cache-control": "no-store" } },
    );
  }
}
