import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Icon";
import { SiteHeader } from "@/components/site/SiteHeader";

/**
 * Auth surface layout — a two-column split: a brand panel that states the
 * OmniCiv thesis (desktop) and the form column. No AppShell here; auth pages
 * live outside the authenticated chrome. The public SiteHeader sits above
 * the split (2026-12-20: every public page carries the top nav) — it owns
 * the logo, search, Docs link, theme toggle and "Open the app", so the form
 * column no longer carries its own mobile logo row.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="grid min-h-[calc(100dvh-3.5rem)] bg-bg text-text lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel — desktop only */}
      <aside className="blueprint relative hidden overflow-hidden border-r border-border bg-surface lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo size={30} />
          <span className="text-lg font-semibold tracking-tight">OmniCiv</span>
        </Link>

        <div className="max-w-md">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-1 text-xs font-medium text-muted backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Verifiable engineering intelligence
          </p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Python computes.
            <br />
            Cited to standards.
            <br />
            <span className="text-primary">You verify.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Every number OmniCiv produces is computed by a deterministic, sandboxed
            engine — cited to a standard and shown with its full worked calculation,
            so you can cross-check the math yourself. No hallucinated results. Ever.
          </p>

          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-border pt-6">
            {[
              ["100%", "cited results"],
              ["0", "hallucinated numbers"],
              ["Every step", "cross-checkable"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="mono text-lg font-semibold text-text">{v}</dt>
                <dd className="text-xs text-muted">{l}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="text-xs text-faint">
          Civil &amp; geotechnical engineering · standards-aware · audit-ready
        </p>
      </aside>

      {/* Form column — no top row here: the SiteHeader above already
          carries the logo, search, Docs link and theme toggle. */}
      <main className="relative flex flex-col">
        <div className="flex flex-1 items-center justify-center px-4 pb-16 pt-10 sm:px-6">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
    </div>
    </>
  );
}
