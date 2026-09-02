import { NextResponse } from "next/server";
import { engineBaseUrl, publicEngineUrl, engineHealthUrl } from "@/lib/compute/engine-url";

// Cold-start wake trigger for the compute engine. Render's free tier spins a
// service down after ~15 min idle; the next request wakes it but takes ~30–90s.
// This route fires ONE server-side request at the engine's /health so Render's
// router boots the container, then reports what happened. The browser can't do
// this itself — the compute service sets no CORS headers — so the wake is
// proxied here. The client polls /api/health afterwards and reruns automatically
// once the engine is up.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// How long we hold this wake request open — the crux of a cold start. Render
// accepts the TCP connection for a *sleeping* free service almost instantly and
// then HOLDS the HTTP request while it boots the container (~25s, sometimes more)
// and only answers once it's ready. So the boot completes *only* for a request
// that stays connected the whole time: abort early and Render never finishes
// booting, and the client's short /api/health polls (2.5s each) can't complete it
// either. The old 20s ceiling severed this request ~4s before a measured 23.5s
// boot answered — so nothing ever brought the engine up and every wake timed out.
// We now wait well past a normal cold start; the engine answers in-request the
// moment it's live and we report online:true immediately (a wrong/unreachable URL
// still fails to connect right away → "unreachable"). The client's 90s poll
// window is only a backstop, so this is kept just under it.
const WAKE_TIMEOUT_MS = 85_000;

export async function POST() {
  const base = engineBaseUrl();
  const directUrl = publicEngineUrl();

  if (!base) {
    // Nothing to wake — the engine isn't configured for this deployment.
    return NextResponse.json(
      { triggered: false, online: false, reason: "not-configured", directUrl, diag: { ceilingMs: WAKE_TIMEOUT_MS } },
      { headers: { "cache-control": "no-store" } },
    );
  }

  // TEMP diagnostics: time the engine call and report exactly what Render did
  // (held-then-200, fast non-200, real timeout, or connect error) plus ceilingMs
  // so we can tell a stale deploy / platform cut-off apart from a genuine boot.
  // Removed together with the client-side [wake] logs once the wake is confirmed.
  const startedAt = Date.now();
  try {
    const res = await fetch(engineHealthUrl(base), {
      cache: "no-store",
      signal: AbortSignal.timeout(WAKE_TIMEOUT_MS),
    });
    const elapsedMs = Date.now() - startedAt;
    const diag = { ceilingMs: WAKE_TIMEOUT_MS, elapsedMs, httpStatus: res.status };
    // eslint-disable-next-line no-console
    console.log("[wake route] engine responded", diag);
    // If it answered, the container is already up.
    if (res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { engine_version?: string; version?: string }
        | null;
      return NextResponse.json(
        { triggered: true, online: true, version: data?.engine_version ?? data?.version, directUrl, diag },
        { headers: { "cache-control": "no-store" } },
      );
    }
    // Reached the edge but got a non-200 — the crux of the live bug: the wake was
    // returning 429 in ~136ms, which is an EDGE rejection, not a spin-up hold.
    // Cloudflare fronts Render (Server: cloudflare) and its per-IP rate limit is
    // exactly HTTP 429 "error 1015". Capture who issued it + any Retry-After so we
    // can tell an edge rate-limit apart from a Render spin-up page or an app error.
    // TEMP; removed with the other [wake] diagnostics once the cause is confirmed.
    const bodySnippet = (await res.text().catch(() => "")).slice(0, 200);
    const diagFull = {
      ...diag,
      cfRay: res.headers.get("cf-ray"),
      cfMitigated: res.headers.get("cf-mitigated"),
      retryAfter: res.headers.get("retry-after"),
      server: res.headers.get("server"),
      xRenderRouting: res.headers.get("x-render-routing"),
      bodySnippet,
    };
    // eslint-disable-next-line no-console
    console.log("[wake route] non-200 from engine", diagFull);
    return NextResponse.json(
      { triggered: true, online: false, reason: "booting", directUrl, diag: diagFull },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (err) {
    // Two very different failures land here, and conflating them is what made a
    // wrong COMPUTE_URL look like a working-but-slow wake:
    //   • timeout/abort → Render is holding the request while it boots. The wake
    //     WAS triggered; tell the client to count down and poll.
    //   • connect error (bad host, DNS failure, refused) → we never reached the
    //     engine. No amount of polling will help, so say it's unreachable and
    //     let the UI point at the URL/env instead of faking a countdown.
    const elapsedMs = Date.now() - startedAt;
    const name = (err as { name?: string } | null)?.name;
    const timedOut = name === "TimeoutError" || name === "AbortError";
    const diag = { ceilingMs: WAKE_TIMEOUT_MS, elapsedMs, errName: name ?? "unknown" };
    // eslint-disable-next-line no-console
    console.log("[wake route] engine call threw", diag);
    return NextResponse.json(
      timedOut
        ? { triggered: true, online: false, reason: "booting", directUrl, diag }
        : { triggered: false, online: false, reason: "unreachable", directUrl, diag },
      { headers: { "cache-control": "no-store" } },
    );
  }
}
