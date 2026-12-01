import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon, type IconName } from "@/components/ui/Icon";
import { getCurrentUserView } from "@/lib/auth-server";
import { AUTH_DISABLED } from "@/lib/flags";

export const dynamic = "force-dynamic";

const LINKS: { href: Route; label: string; icon: IconName; desc: string }[] = [
  { href: "/chat" as Route, label: "Chat with OmniCiv", icon: "chat", desc: "Talk it through — photos, questions, answers in one thread" },
  { href: "/analyses/solve-from-photo" as Route, label: "Solve from a photo", icon: "upload", desc: "Snap a question, check the numbers, solve it" },
  { href: "/analyses/method-picker" as Route, label: "Describe a problem", icon: "sparkle", desc: "Plain words in, the right calculation out" },
  { href: "/methods" as Route, label: "Methods & tests", icon: "beaker", desc: "Every standard test and analysis, by department" },
  { href: "/materials", label: "Materials", icon: "layers", desc: "Material library & properties" },
  { href: "/reports", label: "Reports", icon: "reports", desc: "Compiled, cited deliverables" },
  { href: "/knowledge", label: "Knowledge base", icon: "knowledge", desc: "Grounded, cited answers" },
  { href: "/offline" as Route, label: "Offline & field queue", icon: "download", desc: "Queued runs & cached results" },
  { href: "/docs" as Route, label: "Documentation", icon: "file-text", desc: "How OmniCiv works & guides" },
  { href: "/settings", label: "Settings", icon: "settings", desc: "Profile, workspace, engine" },
];

export default async function MorePage() {
  const user = await getCurrentUserView();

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
          {user?.initials ?? "OC"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{user?.name ?? "Guest"}</p>
          <p className="truncate text-xs text-muted">
            {user?.email ?? (AUTH_DISABLED ? "Sign-in disabled (demo mode)" : "Not signed in")}
          </p>
        </div>
      </div>
    </>
  );
}
