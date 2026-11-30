/**
 * Public app origin — same convention as the sign-out redirect
 * (NEXT_PUBLIC_APP_URL, production fallback). Safe to import from server and
 * client components: Next inlines NEXT_PUBLIC_* vars at build time.
 */
export function publicAppUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) return raw.replace(/\/+$/, "");
  return "https://omniciv-web.onrender.com";
}
