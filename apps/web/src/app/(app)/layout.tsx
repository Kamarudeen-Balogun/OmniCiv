import type { ReactNode } from "react";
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
