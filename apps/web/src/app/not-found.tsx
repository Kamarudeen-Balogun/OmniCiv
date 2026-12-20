import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { SiteHeader } from "@/components/site/SiteHeader";

/**
 * Root 404 — shown for any unmatched URL outside the authenticated app
 * surface (a mistyped address, a stale link, a bad share token). The (app)
 * group has its own not-found page; without this one those routes fell back
 * to the bare framework default with nowhere useful to go. Same centred-card
 * style as the in-app one, with links for a signed-in user and for a visitor.
 */
export default function RootNotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center gap-4 px-4 py-16 text-center fade-in">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-muted">
        <Icon name="search" size={26} />
      </span>
      <div>
        <p className="mono text-xs font-semibold uppercase tracking-wider text-faint">404</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">We couldn&rsquo;t find that page</h1>
        <p className="mt-1 text-sm text-muted">
          The address doesn&rsquo;t exist or may have moved. Check the link for a typo, or jump to
          somewhere useful below.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Link href="/" className="btn btn-primary h-10">
          <Icon name="home" size={16} /> Back to homepage
        </Link>
        <Link href="/dashboard" className="btn btn-soft h-10">
          <Icon name="home" size={16} /> Go to dashboard
        </Link>
        <Link href="/learn" className="btn btn-soft h-10">
          <Icon name="learn" size={16} /> Learn
        </Link>
        <Link href="/methods" className="btn btn-soft h-10">
          <Icon name="beaker" size={16} /> Methods &amp; tests
        </Link>
      </div>
    </main>
    </>
  );
}
