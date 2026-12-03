import Link from "next/link";
import type { Route } from "next";
import { Logo } from "@/components/ui/Icon";

/**
 * SiteFooter — the shared footer for the public pages (landing, /docs,
 * /terms, /privacy). One place to keep the site nav, legal links, and the
 * OmniCiv promise line, so every public page ends the same way. The app
 * shell has its own slim one-line footer instead (see AppShell).
 * App-surface links (Dashboard, Methods, …) are fine here: a logged-out click
 * just lands on /login via middleware.
 *
 * Link map — every link lands on a real destination, never a dead link:
 *   About   → /docs/what-is-omniciv (the intro doc; there is no /about page)
 *   Privacy → /privacy
 *   Contact → mailto:kamarudeen@codeflowx.dev (the owner's public
 *             professional email)
 *   Help    → /docs (labelled "Documentation")
 *   API docs → /docs/api-overview (the API reference landing page)
 *   FAQ     → /docs/faq
 *   Donate  → /donate (the public donation page + monthly hosting goal)
 */
type FooterLink = { label: string; href: Route; external?: boolean };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Open the app", href: "/dashboard" },
      { label: "Try it free", href: "/try" },
      { label: "New analysis", href: "/analyses/new" },
      { label: "Methods catalog", href: "/methods" },
      { label: "Verify the engine", href: "/verify" },
      { label: "Learn mode", href: "/learn" },
      { label: "Donate", href: "/donate" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "/docs" as Route },
      { label: "API docs", href: "/docs/api-overview" as Route },
      { label: "FAQ", href: "/docs/faq" as Route },
      { label: "About OmniCiv", href: "/docs/what-is-omniciv" as Route },
      { label: "How verification works", href: "/docs/how-verification-works" as Route },
      { label: "Knowledge base", href: "/knowledge" },
      { label: "Contact", href: "/contact" as Route },
      { label: "Email", href: "mailto:kamarudeen@codeflowx.dev" as Route, external: true },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: "/terms" as Route },
      { label: "Privacy Policy", href: "/privacy" as Route },
      { label: "Accounts & data", href: "/docs/accounts-and-data" as Route },
    ],
  },
];

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-surface-2/30">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
          {/* Brand — full width on mobile, first column on desktop */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <Logo size={24} />
              <span className="font-semibold tracking-tight text-text">OmniCiv</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm text-muted">
              Engineering you can verify — deterministic code does the math, cited to a standard and
              checkable to the last digit.
            </p>
          </div>

          {/* Nav columns — a wrapping row on mobile (each column at least
              9rem wide, so all three sit side by side when they fit and
              one drops below when they don't), grid cells on desktop.
              lg:contents makes this wrapper vanish at the desktop
              breakpoint, so the desktop layout is unchanged. */}
          <div className="col-span-1 flex flex-wrap gap-x-8 gap-y-6 sm:col-span-2 lg:contents">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title} className="min-w-36 flex-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">{col.title}</h2>
                <ul className="mt-3 space-y-2">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      {l.external ? (
                        <a
                          href={l.href}
                          {...(l.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                          className="text-sm text-muted transition-colors hover:text-text"
                        >
                          {l.label}
                        </a>
                      ) : (
                        <Link href={l.href} className="text-sm text-muted transition-colors hover:text-text">
                          {l.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 sm:mt-8 sm:pt-6">
          {/* One string, not "© " + {year} + " OmniCiv": JSX whitespace
              around the interpolated year rendered as "©2026OmniCiv" in
              text extraction. */}
          <p className="text-xs text-faint">{`© ${year} OmniCiv`} · verifiable engineering · Built by <a href="https://codeflowx.dev" target="_blank" rel="noreferrer" className="text-muted transition-colors hover:text-text">Balogun Kamarudeen</a> · <a href="https://github.com/Kamarudeen-Balogun" target="_blank" rel="noreferrer" className="text-muted transition-colors hover:text-text">GitHub</a></p>
          <p className="text-xs text-faint">Python computes · cited to standards · you verify.</p>
        </div>
      </div>
    </footer>
  );
}
