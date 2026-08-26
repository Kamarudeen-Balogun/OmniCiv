import type { User } from "@supabase/supabase-js";

/**
 * A minimal, serializable view of the signed-in user for rendering in the
 * shell (avatar, name, email). Derived on the server and passed into client
 * components so we never ship the full Supabase user object to the browser.
 */
export type UserView = {
  name: string;
  email: string;
  initials: string;
};

/** Stand-in identity shown while auth is disabled (see @/lib/flags). Exported as
 *  plain data (client-safe) so the layout and any page render one identity. */
export const DEMO_USER: UserView = { name: "Demo Engineer", email: "demo@omniciv.app", initials: "DE" };

function initialsFrom(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return "OC";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function toUserView(
  user: User | null,
  profile: { full_name?: string | null } | null,
): UserView | null {
  if (!user) return null;
  const email = user.email ?? "";
  const name =
    profile?.full_name?.trim() ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "") ||
    email.split("@")[0] ||
    "Engineer";
  return { name, email, initials: initialsFrom(name, email) };
}

/** The demo identity view, using a DB-backed display name when one is present
 *  (so editing the profile is reflected in the shell) and falling back to the
 *  DEMO_USER defaults otherwise. */
export function demoUserView(fullName?: string | null): UserView {
  const name = fullName?.trim() || DEMO_USER.name;
  return { name, email: DEMO_USER.email, initials: initialsFrom(name, DEMO_USER.email) };
}
