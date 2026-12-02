import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { resolveLoginDestination } from "@/lib/auth/login-destination";
import { publicAppUrl } from "@/lib/app-url";

/**
 * OAuth / email-confirmation callback. Supabase redirects here with a `code`
 * we exchange for a session (cookies are set on the response). Then we send
 * the user on to `next` (or the dashboard).
 *
 * The redirect is built from the configured public site URL
 * (NEXT_PUBLIC_APP_URL, same default as the rest of the app), not from the
 * request URL: behind the Render proxy the request URL resolves to
 * localhost, which sent confirmed users to a dead localhost address
 * instead of the live site — the exact bug already fixed in
 * app/auth/signout/route.ts. `next` goes through the shared allowlist
 * (lib/auth/login-destination): an unknown or dead target falls back to
 * /dashboard instead of landing on a 404 (2026-12-02: ?next=/app).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/dashboard";
  const siteUrl = publicAppUrl();
  const dest = resolveLoginDestination(next);

  if (code) {
    const supabase = getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(dest, siteUrl));
      }
    }
  }

  return NextResponse.redirect(new URL("/login?error=callback", siteUrl));
}
