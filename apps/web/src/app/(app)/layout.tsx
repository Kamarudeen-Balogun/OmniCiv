import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentUserView } from "@/lib/auth-server";
import { fetchUnreadCount } from "@/lib/db/notifications";
import { readLastKnownEngineVersion } from "@/lib/compute/health";

/**
 * Layout for the authenticated application surface. Resolves the current user
 * on the server (via the shared resolver, which honours demo mode) and threads
 * a minimal view of them into the shell (top bar account menu + sidebar
 * identity card). Every page in the (app) route group renders inside the
 * responsive AppShell, so pages return content only.
 */
export default async function AppGroupLayout({ children }: { children: ReactNode }) {
  const [user, unreadCount] = await Promise.all([getCurrentUserView(), fetchUnreadCount()]);
  // The middleware no longer verifies the token server-side on every
  // navigation while it is fresh (fast path, 2026-12-04) — the render is
  // the verifier. A session that fails verification here is not real, so
  // send the visitor to /login exactly as the middleware used to. In demo
  // mode the view is never null, so this never fires there.
  if (!user) redirect("/login");
  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      lastKnownEngineVersion={readLastKnownEngineVersion()}
    >
      {children}
    </AppShell>
  );
}
