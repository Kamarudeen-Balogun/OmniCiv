import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getSessionProfile } from "@/lib/supabase/server";
import { toUserView, type UserView } from "@/lib/auth";
import { AUTH_DISABLED } from "@/lib/flags";

/** Stand-in identity shown while auth is disabled (see @/lib/flags). */
const DEMO_USER: UserView = { name: "Demo Engineer", email: "demo@omniciv.app", initials: "DE" };

/**
 * Layout for the authenticated application surface. Resolves the signed-in
 * user on the server and threads a minimal view of them into the shell (top
 * bar account menu + sidebar identity card). Every page in the (app) route
 * group renders inside the responsive AppShell, so pages return content only.
 *
 * When auth is disabled we skip the Supabase round-trip entirely and render a
 * demo identity, so the app is fully browsable without a session.
 */
export default async function AppGroupLayout({ children }: { children: ReactNode }) {
  if (AUTH_DISABLED) {
    return <AppShell user={DEMO_USER}>{children}</AppShell>;
  }
  const { user, profile } = await getSessionProfile();
  const userView = toUserView(user, profile);
  return <AppShell user={userView}>{children}</AppShell>;
}
