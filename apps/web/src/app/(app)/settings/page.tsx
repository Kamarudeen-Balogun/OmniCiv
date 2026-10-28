import { PageHeader } from "@/components/layout/PageHeader";
import { Chip } from "@/components/ui/Chip";
import { AppearanceCard } from "@/components/settings/AppearanceCard";
import { ProfileCard } from "@/components/settings/ProfileCard";
import { BrandingCard } from "@/components/settings/BrandingCard";
import { ReseedCatalog } from "@/components/settings/ReseedCatalog";
import { getCurrentUserView } from "@/lib/auth-server";
import { getDbContext } from "@/lib/db/context";
import { fetchWorkspaceInfo } from "@/lib/db/workspace";
import { fetchWorkspaceBranding } from "@/lib/db/branding";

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
  const [user, workspace, branding, ctx] = await Promise.all([
    getCurrentUserView(),
    fetchWorkspaceInfo(),
    fetchWorkspaceBranding(),
    getDbContext(),
  ]);
  const { data: profile } = await ctx.db
    .from("profiles")
    .select("role_global")
    .eq("id", ctx.userId)
    .maybeSingle();
  const isAdmin = profile?.role_global === "admin";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        subtitle="Manage your account and workspace."
      />

      <div className="space-y-4">
        {isAdmin ? <ReseedCatalog workspaceName={workspace.name} /> : null}
        {/* Profile — DB-backed identity with inline name editing */}
        <ProfileCard user={user} />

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

        {/* Report branding — decorates report covers/exports (presentation only) */}
        <BrandingCard initial={branding} />
      </div>
    </div>
  );
}
