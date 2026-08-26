import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

/**
 * 404 for the authenticated app surface — shown whenever a page calls notFound()
 * (an unknown project/material/report/standard slug, or a stray guide URL). It
 * renders inside AppShell and routes back into the workspace, instead of the bare
 * Next.js default page.
 */
export default function AppNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center fade-in">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-muted">
        <Icon name="search" size={26} />
      </span>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">We couldn&rsquo;t find that</h1>
        <p className="mt-1 text-sm text-muted">
          The page you&rsquo;re after doesn&rsquo;t exist or may have moved. Check the link, or jump
          back into your workspace.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Link href="/dashboard" className="btn btn-primary h-10">
          <Icon name="home" size={16} /> Dashboard
        </Link>
        <Link href="/projects" className="btn btn-soft h-10">
          <Icon name="projects" size={16} /> Projects
        </Link>
      </div>
    </div>
  );
}
