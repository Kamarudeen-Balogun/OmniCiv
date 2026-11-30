import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Signs the user out and returns them to the landing page.
 *
 * The redirect is built from the configured public site URL
 * (NEXT_PUBLIC_APP_URL, same default as the rest of the app), not from the
 * request URL: behind the Render proxy the request URL resolves to
 * localhost, which sent signed-out users to a dead localhost address
 * instead of the live site.
 */
export async function POST() {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://omniciv-web.onrender.com";
  return NextResponse.redirect(new URL("/", siteUrl), { status: 303 });
}
