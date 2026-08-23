import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

/**
 * Layout for the authenticated application surface. Every page in the (app)
 * route group renders inside the responsive AppShell (top bar + sidebar on
 * desktop, bottom tab bar on mobile), so pages return content only.
 */
export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
