import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { ProfileCard } from "@/components/settings/ProfileCard";
import { BrandingCard } from "@/components/settings/BrandingCard";
import { ReseedCatalog } from "@/components/settings/ReseedCatalog";
import { getCurrentUserView } from "@/lib/auth-server";
import { getSessionProfile } from "@/lib/supabase/server";
import { fetchWorkspaceInfo } from "@/lib/db/workspace";
import { fetchWorkspaceBranding } from "@/lib/db/branding";
import { fetchCatalog } from "@/lib/db/methods";

// Live reads (identity, workspace, registered compute modules).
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
  const [user, workspace, branding, catalog, { profile }] = await Promise.all([
    getCurrentUserView(),
    fetchWorkspaceInfo(),
    fetchWorkspaceBranding(),
    fetchCatalog(),
    getSessionProfile(),
  ]);
  const liveModules = catalog.methods.filter((m) => m.status === "live");
  const isAdmin = profile?.role_global === "admin";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Workspace" title="Settings" subtitle="Manage your profile, workspace, and the compute engine." />

      <div className="space-y-4">
        {/* Profile — DB-backed identity with inline name editing */}
        <ProfileCard user={user} />

        {/* Appearance */}
        <section className="card">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Appearance</h2>
          </header>
          <Row
            label="Theme"
            value={
              <span className="inline-flex items-center gap-1.5 text-muted">
                <Icon name="sun" size={15} /> / <Icon name="moon" size={15} /> Toggle in the top bar
              </span>
            }
          />
          <div className="border-t border-border" />
          <Row label="Numeric display" value="JetBrains Mono · tabular figures" />
        </section>

        {/* Workspace */}
        <section className="card">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Workspace</h2>
          </header>
          <Row label="Name" value={workspace.name} />
          <div className="border-t border-border" />
          <Row label="Your role" value={<Chip variant="info">{titleCase(workspace.role)}</Chip>} />
          <div className="border-t border-border" />
          <Row label="Members" value={<span className="mono">{workspace.members}</span>} />
        </section>

        {/* Report branding — decorates report covers/exports (presentation only) */}
        <BrandingCard initial={branding} />

        {/* Compute modules — live from the catalog */}
        <section className="card">
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Compute engine</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-accent">
              <span className="h-2 w-2 rounded-full bg-accent" /> Ready
            </span>
          </header>
          {liveModules.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted">No modules registered yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {liveModules.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-muted">
                    <Icon name="cpu" size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="mono text-sm font-medium">{m.moduleKey ?? m.name}</p>
                    <p className="mono truncate text-xs text-faint">
                      {m.outputs.length > 0 ? `outputs ${m.outputs.join(", ")}` : m.name}
                    </p>
                  </div>
                  <Chip variant="verified">Registered</Chip>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Catalog maintenance — admin-only reseed (no raw URL) */}
        {isAdmin ? <ReseedCatalog /> : null}

        {/* About */}
        <section className="card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Icon name="shield" size={16} className="text-faint" />
              <span className="text-muted">OmniCiv</span>
              <span className="mono text-faint">v0.1.0</span>
            </div>
            <span className="text-xs text-faint">Python computes · cited to standards · you verify</span>
          </div>
        </section>
      </div>
    </div>
  );
}
