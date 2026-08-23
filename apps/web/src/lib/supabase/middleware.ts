import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase auth session on every request and returns the current
 * user plus the response carrying any refreshed session cookies. Called from
 * the root middleware. If Supabase env is absent we report `configured:false`
 * so the middleware can fall back to an open app (dev convenience) rather than
 * locking everyone out.
 */
export async function updateSession(request: NextRequest): Promise<{
  response: NextResponse;
  user: Awaited<ReturnType<ReturnType<typeof createServerClient>["auth"]["getUser"]>>["data"]["user"];
  configured: boolean;
}> {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { response, user: null, configured: false };
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // IMPORTANT: getUser() (not getSession) so the token is verified server-side.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user, configured: true };
}
