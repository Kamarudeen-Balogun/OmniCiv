import { PageHeader } from "@/components/layout/PageHeader";
import { Chip } from "@/components/ui/Chip";
import { AppearanceCard } from "@/components/settings/AppearanceCard";
import { ProfileCard } from "@/components/settings/ProfileCard";
import { PracticeCategoryCard } from "@/components/settings/PracticeCategoryCard";
import { MembersCard } from "@/components/settings/MembersCard";
import { NotificationPreferencesCard } from "@/components/settings/NotificationPreferencesCard";
import { fetchMembers } from "@/lib/db/members";
import { fetchNotificationPreferences } from "@/lib/db/notifications";
import { BrandingCard } from "@/components/settings/BrandingCard";
import { ReseedCatalog } from "@/components/settings/ReseedCatalog";
import { EngineStatusInline } from "@/components/engine/EngineStatusInline";
import { getCurrentUserView } from "@/lib/auth-server";
import { getDbContext } from "@/lib/db/context";
import { fetchMyPracticeCategory } from "@/lib/db/profile";
import { fetchWorkspaceInfo } from "@/lib/db/workspace";
import { fetchWorkspaceBranding } from "@/lib/db/branding";
import { fetchDashboardStats } from "@/lib/db/stats";
import { checkEngineHealth } from "@/lib/compute/health";
import { publicEngineUrl } from "@/lib/compute/engine-url";

// Live identity, workspace, branding and admin permissions.
export const dynamic = "force-dynamic";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

const titleCase = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export default async function SettingsPage() {
  const [user, workspace, branding, ctx, stats, engine, category, collab, notifPrefs] = await Promise.all([
    getCurrentUserView(),
    fetchWorkspaceInfo(),
    fetchWorkspaceBranding(),
    getDbContext(),
    fetchDashboardStats(),
    checkEngineHealth(),
    fetchMyPracticeCategory(),
    fetchMembers().catch(() => ({ members: [], myRole: "member" as const, invites: [] })),
    fetchNotificationPreferences(),
  ]);
  const { data: profile } = await ctx.db
    .from("profiles")
    .select("role_global")
    .eq("id", ctx.userId)
    .maybeSingle();
  const isAdmin = profile?.role_global === "admin";
  const myRole = collab.myRole;
  const canManageMembers = myRole === "owner" || myRole === "admin";
  const isOwner = myRole === "owner";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        subtitle="Manage your account and workspace."
      />

      <div className="space-y-4">
        {/* Profile — DB-backed identity with inline name editing */}
        <ProfileCard user={user} />

        {/* Practice category — the region/standards pack picked at join;
            switchable here any time. Highlights matching methods first in the
            catalog; nothing is hidden. */}
        <PracticeCategoryCard category={category} />

        <AppearanceCard />

        {/* Workspace */}
        <section className="card">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Workspace</h2>
          </header>
          <Row label="Name" value={workspace.name} />
          <div className="border-t border-border" />
          <Row
            label="Your role"
            value={<Chip variant="info">{titleCase(workspace.role)}</Chip>}
          />
          <div className="border-t border-border" />
          <Row
            label="Members"
            value={<span className="mono">{workspace.members}</span>}
          />
        </section>

        {/* Workspace members + invites — who is in the workspace, who can
            join, and who can review/approve. */}
        <MembersCard
          members={collab.members}
          invites={collab.invites}
          currentUserId={ctx.userId}
          canManage={canManageMembers}
          isOwner={isOwner}
        />

        {/* Notifications — email is the only switch; the inbox is always on. */}
        <NotificationPreferencesCard initial={notifPrefs} />

        {/* System status — moved here from the dashboard, where it crowded
            the working surface. Same live reads, one quieter home. */}
        <section className="card">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">System status</h2>
          </header>
          <div className="divide-y divide-border">
            <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
              <span className="pt-0.5 text-muted">Compute engine</span>
              <EngineStatusInline
                initialOnline={engine.online}
                initialVersion={engine.version}
                initialDirectUrl={publicEngineUrl()}
              />
            </div>
            <Row label="Live modules" value={<span className="mono">{stats.methodsLive}</span>} />
            <Row label="Methods catalogued" value={<span className="mono">{stats.methodsTotal}</span>} />
            <Row label="Departments" value={<span className="mono">{stats.domains}</span>} />
          </div>
        </section>

        {/* Report branding — decorates report covers/exports (presentation only) */}
        <BrandingCard initial={branding} />

        {/* Admin content updates — collapsed by default and last on the page:
            it is used rarely (publish after a deploy, refresh the testing
            examples) and its results list used to dominate the whole page. */}
        {isAdmin ? <ReseedCatalog workspaceName={workspace.name} /> : null}
      </div>
    </div>
  );
}
