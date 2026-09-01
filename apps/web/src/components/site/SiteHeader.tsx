import Link from "next/link";
import type { Route } from "next";
import { Logo, Icon } from "@/components/ui/Icon";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

/**
 * SiteHeader — the top bar for public, logged-out chrome (landing, /docs,
 * /terms, /privacy). Kept deliberately separate from the authenticated AppShell
 * bar: this one is crawlable, links back to the marketing surface, and always
 * offers a way into the app. The brand and Docs links let a search visitor move
 * around the public site; "Open the app" routes to /dashboard (middleware sends
 * a logged-out visitor to /login from there).
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Logo size={26} />
          <span className="font-semibold tracking-tight">OmniCiv</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href={"/docs" as Route}
            className="hidden h-9 items-center rounded-md px-3 text-sm font-medium text-muted transition-colors hover:text-text sm:inline-flex"
          >
            Docs
          </Link>
          <ThemeToggle />
          <Link href="/dashboard" className="btn btn-primary h-9">
            Open the app
            <Icon name="arrow-right" size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}
