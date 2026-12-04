/**
 * AppShell — the responsive application chrome (docs/UI_DESIGN.md §4.2).
 *   • mobile (base):  top app bar + elevated bottom tab bar (thumb-reachable)
 *   • desktop (lg+):  sticky top bar + persistent grouped sidebar (+ optional inspector)
 *
 * Server component; interactive bits (command palette, nav active state, theme,
 * account menu) are client islands. The signed-in `user` is resolved on the
 * server (in the (app) layout) and threaded through to the client controls.
 */
import type { ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon, Logo } from "@/components/ui/Icon";
import type { UserView } from "@/lib/auth";
import { SideNav } from "./SideNav";
import { TabBar } from "./TabBar";
import { ThemeToggle } from "./ThemeToggle";
import { CommandTrigger } from "./CommandTrigger";
import { UserMenu } from "./UserMenu";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ServiceWorkerRegister } from "@/components/offline/ServiceWorkerRegister";
import { OfflineSyncer } from "@/components/offline/OfflineSyncer";
import { OfflineBanner } from "@/components/offline/OfflineBanner";
import { CommandPalette } from "@/components/command/CommandPalette";
import { GuidedTour } from "@/components/onboarding/GuidedTour";

export function AppShell({
  children,
  inspector,
  user = null,
  unreadCount = 0,
  lastKnownEngineVersion,
}: {
  children: ReactNode;
  inspector?: ReactNode;
  user?: UserView | null;
  /** Unread inbox count for the bell badge (0 pre-migration). */
  unreadCount?: number;
  /** Last engine version seen online, from the server cookie — threaded to
   *  the sidebar pill so its first paint already shows it while
   *  re-checking (re-run failure 10). Display only, never a live claim. */
  lastKnownEngineVersion?: string;
}) {
  const year = new Date().getFullYear();
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      {/* Command palette (mounts hidden; ⌘K opens) */}
      <CommandPalette />

      {/* Guided onboarding tour (auto-starts once per device on the dashboard) */}
      <GuidedTour />

      {/* Offline shell: registers the service worker, syncs the field queue
          when back online, and says plainly when the user is offline. */}
      <ServiceWorkerRegister />
      <OfflineSyncer />

      {/* Top app bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface print:hidden">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-3 px-4 sm:px-6">
          {/* Desktop: the logo is the left third of the bar (the flex-1
              below), so the search sits in the middle third and the
              actions in the right third — a clean three-zone header.
              Below desktop this is just the plain logo link, as before. */}
          <Link href="/dashboard" className="flex items-center gap-2 lg:flex-1">
            <Logo size={26} />
            <span className="text-[0.95rem] font-semibold tracking-tight">OmniCiv</span>
          </Link>

          {/* Search zone: below desktop the wrapper is display-contents,
              so the trigger is a direct child of the bar exactly as
              before; at desktop the wrapper becomes the middle third and
              centers the trigger inside it. The trigger keeps its 448px
              cap, so at 1024px it fills its ~317px zone and at 1440px and
              up it is 448px, centred on the bar in both cases. The ml-0
              below cancels the trigger's ml-4, which would otherwise push
              it 8px off-centre. */}
          <div className="contents lg:flex lg:flex-1 lg:justify-center">
            <CommandTrigger variant="bar" className="lg:ml-0" />
          </div>

          <div className="flex flex-1 items-center justify-end gap-2 md:flex-none lg:flex-1 lg:gap-3">
            {/* Start an analysis from anywhere — desktop only (lg+). Below lg the
                bottom TabBar is visible with its center "New" tab, so this would
                be redundant there; the two are mutually exclusive by breakpoint. */}
            <Link
              href={"/analyses/new" as Route}
              className="btn btn-primary hidden h-9 lg:inline-flex"
            >
              <Icon name="beaker" size={16} />
              New analysis
            </Link>
            {/* Desktop (lg+): the cluster is flex-1 so the actions anchor to the
                right edge of the bar instead of crowding in behind the search;
                the divider separates the primary action from the utility icons. */}
            <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-border lg:block" />
            <CommandTrigger variant="icon" />
            <NotificationBell initialUnread={unreadCount} />
            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </div>
      </header>

      {/* Offline strip — renders nothing while online with an empty queue. */}
      <OfflineBanner />

      <div className="mx-auto flex w-full max-w-[1600px] flex-1">
        {/* Sidebar — desktop only */}
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-border px-3 py-5 lg:block print:hidden">
          <SideNav user={user} lastKnownEngineVersion={lastKnownEngineVersion} />
        </aside>

        {/* Main content — the mobile bottom padding clears the fixed TabBar
            (56px bar + the centre "+" button raised 20px above it + the
            device safe-area), so the last line of a page never sits under
            the button. The sm:pb repeats the base pb explicitly: in the
            Tailwind v3 cascade `sm:p-6` (emitted after the base utilities)
            would otherwise collapse the bottom padding to 24px at
            640–1023px — exactly where the TabBar is still visible (it
            hides only at lg) — leaving the last line under the nav
            (verified against the generated CSS 2026-12-03: base pb rule
            line 686, sm:p-6 line 945, later wins). lg:pb-8 is fine: the
            TabBar is gone at lg. */}
        <main className="min-w-0 flex-1 p-4 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(7rem+env(safe-area-inset-bottom))] lg:p-8 lg:pb-8 print:p-0 print:pb-0">{children}</main>

        {/* Right inspector — xl+ */}
        {inspector ? (
          <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-80 shrink-0 overflow-y-auto border-l border-border p-5 xl:block print:hidden">
            {inspector}
          </aside>
        ) : null}
      </div>

      {/* Slim app footer — one line only. The full SiteFooter lives on the
          public pages; inside the app the legal links just need to stay one
          tap away. The mobile bottom padding clears the fixed TabBar;
          desktop needs none. On short pages flex-1 above pins the footer
          to the bottom. */}
      <div className="pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0 print:hidden">
        <footer className="border-t border-border">
          <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:px-6">
            <p className="text-xs text-faint">© {year} OmniCiv</p>
            <Link href={"/donate" as Route} className="text-xs text-muted transition-colors hover:text-text">
              Donate
            </Link>
            <Link href={"/docs/api-overview" as Route} className="text-xs text-muted transition-colors hover:text-text">
              API docs
            </Link>
            <Link href={"/terms" as Route} className="text-xs text-muted transition-colors hover:text-text">
              Terms
            </Link>
            <Link href={"/privacy" as Route} className="text-xs text-muted transition-colors hover:text-text">
              Privacy
            </Link>
            <Link href={"/contact" as Route} className="text-xs text-muted transition-colors hover:text-text">
              Contact
            </Link>
            <a
              href="mailto:kamarudeen@codeflowx.dev"
              className="text-xs text-muted transition-colors hover:text-text"
            >
              Email
            </a>
          </div>
        </footer>
      </div>

      <div className="print:hidden">
        <TabBar />
      </div>
    </div>
  );
}
