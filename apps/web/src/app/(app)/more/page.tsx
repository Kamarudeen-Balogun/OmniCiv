import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon, type IconName } from "@/components/ui/Icon";
import { EngineStatusPill } from "@/components/engine/EngineStatusPill";
import { getCurrentUserView } from "@/lib/auth-server";
import { AUTH_DISABLED } from "@/lib/flags";
import { readLastKnownEngineVersion } from "@/lib/compute/health";

export const dynamic = "force-dynamic";

type MoreLink = { href: Route; label: string; icon: IconName; desc: string };

// Same headings — and the same grouping where the sidebar already places
// a link — as components/layout/SideNav.tsx. Links the sidebar does not
// carry sit with the work they belong to: Chat, the field queue, Donate
// and Settings are workspace tools; Documentation and FAQ are reference.
const GROUPS: { label: string; links: MoreLink[] }[] = [
  {
    label: "Workspace",
    links: [
      { href: "/chat" as Route, label: "Chat with OmniCiv", icon: "chat", desc: "Talk it through — photos, questions, answers in one thread" },
      { href: "/methods" as Route, label: "Methods & tests", icon: "beaker", desc: "Every standard test and analysis, by department" },
      { href: "/custom-calcs" as Route, label: "Custom calculations", icon: "table", desc: "Your own formulas, run by the engine" },
      { href: "/materials", label: "Materials", icon: "layers", desc: "Material library & properties" },
      { href: "/reports", label: "Reports", icon: "reports", desc: "Compiled, cited deliverables" },
      { href: "/offline" as Route, label: "Offline & field queue", icon: "download", desc: "Queued runs & cached results" },
      { href: "/donate" as Route, label: "Donate", icon: "star", desc: "Keep OmniCiv always-on — $21 a month" },
      { href: "/settings", label: "Settings", icon: "settings", desc: "Profile, workspace, engine" },
    ],
  },
  {
    label: "Classroom",
    links: [
      { href: "/classes" as Route, label: "Classes", icon: "users", desc: "Learn together — join with a code, track student progress" },
    ],
  },
  {
    label: "Reference",
    links: [
      { href: "/knowledge", label: "Knowledge base", icon: "knowledge", desc: "Grounded, cited answers" },
      { href: "/knowledge/saved", label: "Saved", icon: "bookmark", desc: "Guides and reference pages you bookmarked" },
      { href: "/docs" as Route, label: "Documentation", icon: "file-text", desc: "How OmniCiv works & guides" },
      { href: "/docs/faq" as Route, label: "FAQ", icon: "chat", desc: "Answers to the questions people ask most" },
    ],
  },
];

export default async function MorePage() {
  const user = await getCurrentUserView();

  return (
    <>
      <PageHeader title="More" subtitle="Everything else in your workspace." />

      <div className="flex flex-col gap-6">
        {GROUPS.map((group) => (
          <section key={group.label} aria-label={group.label}>
            <p className="pb-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-faint">
              {group.label}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {group.links.map((l) => (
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
          </section>
        ))}
      </div>

      <div className="card mt-4 p-4">
        <h2 className="text-sm font-semibold">Compute engine</h2>
        <p className="mt-0.5 text-xs text-muted">
          The engine sleeps after a while idle. Wake it here before you run a
          calculation — it takes under a minute to start. The same control
          lives in the sidebar on desktop.
        </p>
        <div className="mt-3">
          <EngineStatusPill largeWake initialLastKnownVersion={readLastKnownEngineVersion()} />
        </div>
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
