import Link from "next/link";
import type { Route } from "next";
import { Logo, Icon } from "@/components/ui/Icon";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { CommandTrigger } from "@/components/layout/CommandTrigger";
import { CommandPalette } from "@/components/command/CommandPalette";

/**
 * SiteHeader — the top bar for public, logged-out chrome (landing, /docs,
 * /terms, /privacy). Kept deliberately separate from the authenticated AppShell
 * bar: this one is crawlable, links back to the marketing surface, and always
 * offers a way into the app. The brand and Docs links let a search visitor move
 * around the public site; "Open the app" routes to /dashboard (middleware sends
 * a logged-out visitor to /login from there).
 *
 * Search lives here too, not just in the app shell: the trigger opens the same
 * ⌘K palette from any public page (the palette mounts with this header), so
 * anything — a method, a course, a standard — is one keystroke away before
 * signing in. On a signed-out visit the palette still navigates and runs
 * actions; its live index degrades gracefully when there is no workspace to
 * search.
 */
export function SiteHeader() {
  return (
    <>
      <CommandPalette />
      <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Logo size={26} />
            <span className="font-semibold tracking-tight">OmniCiv</span>
          </Link>

          <CommandTrigger variant="bar" />

          <div className="flex flex-1 items-center justify-end gap-1 sm:gap-2">
            <Link
              href={"/docs" as Route}
              className="hidden h-9 items-center rounded-md px-3 text-sm font-medium text-muted transition-colors hover:text-text sm:inline-flex"
            >
              Docs
            </Link>
            <CommandTrigger variant="icon" />
            <ThemeToggle />
            <Link href="/dashboard" className="btn btn-primary h-9">
              Open the app
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
