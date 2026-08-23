import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getSessionProfile } from "@/lib/supabase/server";
import { toUserView } from "@/lib/auth";

/**
 * Layout for the authenticated application surface. Resolves the signed-in
 * user on the server and threads a minimal view of them into the shell (top
 * bar account menu + sidebar identity card). Every page in the (app) route
 * group renders inside the responsive AppShell, so pages return content only.
 */
export default async function AppGroupLayout({ children }: { children: ReactNode }) {
  const { user, profile } = await getSessionProfile();
  const userView = toUserView(user, profile);
  return <AppShell user={userView}>{children}</AppShell>;
}
