import { NextResponse } from "next/server";

// Cold-start wake trigger for the compute engine. Render's free tier spins a
// service down after ~15 min idle; the next request wakes it but takes ~30–60s.
// This route fires ONE server-side request at the engine's /health so Render's
// router boots the container, then reports whether it answered in time. The
// browser can't do this itself — the compute service sets no CORS headers — so
// the wake must be proxied here. The client polls /api/health afterwards and
// reruns automatically once the engine is up.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A little longer than checkEngineHealth's 1.5s probe: give a booting container
// a chance to answer within the request, but return promptly so the client can
// start its countdown/poll regardless.
const WAKE_TIMEOUT_MS = 9000;

function engineUrl(): string | undefined {
  const url = process.env.COMPUTE_URL ?? process.env.NEXT_PUBLIC_COMPUTE_URL;
  return url ? url.replace(/\/+$/, "") : undefined;
}

function publicEngineUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_COMPUTE_URL ?? process.env.COMPUTE_URL;
  return url && /^https:\/\//i.test(url) ? url.replace(/\/+$/, "") : undefined;
}

export async function POST() {
  const url = engineUrl();
  const directUrl = publicEngineUrl();

  if (!url) {
    // Nothing to wake — the engine isn't configured for this deployment.
    return NextResponse.json(
      { triggered: false, online: false, directUrl },
      { headers: { "cache-control": "no-store" } },
    );
  }

  try {
    const res = await fetch(`${url}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(WAKE_TIMEOUT_MS),
    });
    // If it answered, the container is already up.
    if (res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { engine_version?: string; version?: string }
        | null;
      return NextResponse.json(
        { triggered: true, online: true, version: data?.engine_version ?? data?.version, directUrl },
        { headers: { "cache-control": "no-store" } },
      );
    }
    // Reached Render but got a non-200 (still booting / proxy page): the boot
    // was triggered; the client should keep polling.
    return NextResponse.json(
      { triggered: true, online: false, directUrl },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    // Timed out or connection error — the request still hit Render's router and
    // kicked the spin-up. Report "triggered" so the client counts down and polls.
    return NextResponse.json(
      { triggered: true, online: false, directUrl },
      { headers: { "cache-control": "no-store" } },
    );
  }
}
