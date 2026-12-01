import { NextResponse } from "next/server";

/**
 * CORS for the public API (v1).
 *
 * The API is key-authenticated, so allowing browser calls does not weaken
 * auth — the key is still required on every request, and the rate limits
 * and scope checks are unchanged. This only lifts the browser's origin
 * rule, so phone testers (ReqBin, Hoppscotch web, API Post web) and the
 * docs' copyable examples work from a browser page. The in-product
 * "Test this key" button is same-origin and never needed this.
 *
 * Preflights carry no Authorization (browsers never send it on a
 * preflight), so the OPTIONS answer is unconditional — authenticating it
 * would break CORS entirely. Real responses (success AND error) carry
 * Access-Control-Allow-Origin so a browser caller can read the 401/403/
 * 429 body instead of hitting a CORS error with no message.
 */
export function corsPreflight(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
    },
  });
}

/** Access-Control-Allow-Origin on a real response. */
export function withCors(res: NextResponse): NextResponse {
  res.headers.set("Access-Control-Allow-Origin", "*");
  return res;
}
