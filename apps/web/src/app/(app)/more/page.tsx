import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon, type IconName } from "@/components/ui/Icon";

const LINKS: { href: Route; label: string; icon: IconName; desc: string }[] = [
  { href: "/reports", label: "Reports", icon: "reports", desc: "Compiled, cited deliverables" },
  { href: "/knowledge", label: "Knowledge base", icon: "knowledge", desc: "Grounded, cited answers" },
  { href: "/projects", label: "Projects", icon: "projects", desc: "All your workspace projects" },
  { href: "/settings", label: "Settings", icon: "settings", desc: "Profile, workspace, engine" },
];

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" subtitle="Everything else in your workspace." />

      <div className="grid gap-3 sm:grid-cols-2">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="card card-hover flex items-center gap-3 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
              <Icon name={l.icon} size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{l.label}</p>
              <p className="text-xs text-muted">{l.desc}</p>
            </div>
            <Icon name="arrow-right" size={17} className="text-faint" />
          </Link>
        ))}
      </div>

      <div className="card mt-4 flex items-center gap-3 p-4">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-sm font-bold text-primary-fg">
          OC
        </span>
        <div className="flex-1">
          <p className="font-medium">Demo Engineer</p>
          <p className="text-xs text-muted">engineer@omniciv.dev</p>
        </div>
        <button type="button" className="btn btn-ghost h-9">
          <Icon name="external" size={15} /> Sign out
        </button>
      </div>
    </>
  );
}
