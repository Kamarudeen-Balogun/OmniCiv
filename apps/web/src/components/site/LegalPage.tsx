import type { ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Icon } from "@/components/ui/Icon";

/**
 * Shared shell for the legal pages (/terms, /privacy). These are published as
 * TEMPLATES — working drafts with [BRACKETED] placeholders, not finalized,
 * binding agreements. A prominent banner says so on every legal page so no
 * reader mistakes them for authoritative text. Content is provided per-page.
 */
export function LegalPage({
  title,
  kind,
  intro,
  children,
}: {
  title: string;
  kind: "Terms of Service" | "Privacy Policy";
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-bg text-text">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
        {/* Template banner — must be unmissable */}
        <div className="flex gap-3 rounded-lg border border-danger/20 bg-danger-soft p-4">
          <Icon name="alert-triangle" size={18} className="mt-0.5 shrink-0 text-danger" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-danger">Template — review before relying</p>
            <p className="mt-1 text-sm text-muted">
              This {kind} is a working <strong className="font-semibold text-text">template</strong>, not a
              finalized or binding agreement. Bracketed items like{" "}
              <code className="mono rounded bg-surface-2 px-1 py-0.5 text-[0.85em]">[ENTITY]</code> are
              intentionally unfilled. Have qualified legal counsel review and complete it before it is
              relied upon. Until then, treat it as a draft describing intended practices.
            </p>
          </div>
        </div>

        <header className="mt-8 border-b border-border pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-faint">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-faint">
            Effective date: <span className="mono">[EFFECTIVE DATE]</span> · For:{" "}
            <span className="mono">[ENTITY]</span>
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">{intro}</p>
        </header>

        <div className="py-8">{children}</div>

        <p className="border-t border-border pt-6 text-sm text-muted">
          Questions about this {kind.toLowerCase()}? Contact{" "}
          <a href="mailto:kamarudeen@codeflowx.dev" className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary">kamarudeen@codeflowx.dev</a>. See also our{" "}
          {kind === "Terms of Service" ? (
            <Link href={"/privacy" as Route} className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary">Privacy Policy</Link>
          ) : (
            <Link href={"/terms" as Route} className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary">Terms of Service</Link>
          )}
          .
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}

/** A numbered legal section. */
export function LSection({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mb-7">
      <h2 className="text-lg font-semibold tracking-tight text-text">
        <span className="mono mr-2 text-faint">{n}.</span>
        {title}
      </h2>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}

/** A legal paragraph. */
export function LP({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-muted">{children}</p>;
}

/** A bulleted list within a legal section. */
export function LUL({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted">
      {items.map((it, i) => (
        <li key={i} className="list-disc marker:text-faint">{it}</li>
      ))}
    </ul>
  );
}

/** Inline placeholder token, visually marked as unfilled. */
export function PH({ children }: { children: ReactNode }) {
  return <span className="mono rounded bg-surface-2 px-1 py-0.5 text-[0.85em] text-text">[{children}]</span>;
}
