import { PageHeader } from "@/components/layout/PageHeader";
import { Chip } from "@/components/ui/Chip";
import { AppearanceCard } from "@/components/settings/AppearanceCard";
import { ProfileCard } from "@/components/settings/ProfileCard";
import { PracticeCategoryCard } from "@/components/settings/PracticeCategoryCard";
import { UnitPreferencesCard } from "@/components/settings/UnitPreferencesCard";
import { NotificationPreferencesCard } from "@/components/settings/NotificationPreferencesCard";
import { ApiAccessCard } from "@/components/settings/ApiAccessCard";
import { fetchNotificationPreferencesState } from "@/lib/db/notifications";
import { listApiKeys } from "@/lib/db/api-keys";
import { listWebhookEndpoints } from "@/lib/db/webhooks";
import { BrandingCard } from "@/components/settings/BrandingCard";
import { DonationsCard } from "@/components/settings/DonationsCard";
import { listDonationsAdmin } from "@/lib/db/donations";
import { CalculationReportsAdminCard } from "@/components/settings/CalculationReportsAdminCard";
import { MyCalculationReportsCard } from "@/components/settings/MyCalculationReportsCard";
import { fetchMyReports, fetchReportsAdminPage } from "@/lib/db/calculation-reports";
import { ReseedCatalog } from "@/components/settings/ReseedCatalog";
import { EngineStatusInline } from "@/components/engine/EngineStatusInline";
import { getCurrentUserView } from "@/lib/auth-server";
import { getDbContext } from "@/lib/db/context";
import { fetchMyPracticeCategory, fetchMyUnitPreferences } from "@/lib/db/profile";
import { fetchWorkspaceInfo } from "@/lib/db/workspace";
import { fetchWorkspaceBranding } from "@/lib/db/branding";
import { fetchDashboardStats } from "@/lib/db/stats";
import { publicEngineUrl } from "@/lib/compute/engine-url";
import { readLastKnownEngineVersion } from "@/lib/compute/health";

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
  // No server-side engine probe here: checkEngineHealth() used to sit in
  // this Promise.all and gate the whole page on a live fetch to the compute
  // service (up to its 2.5 s timeout when the free-tier engine is asleep —
  // usually the slowest call here). EngineStatusInline below re-verifies
  // on mount from the browser and shows a "checking…" state meanwhile, so
  // the page now renders on DB time only and the status fills in a moment
  // later. The probe itself still lives in lib/compute/health.ts and is
  // used by /api/health.
  const [user, workspace, branding, ctx, stats, category, unitPrefs, notifPrefs, apiKeys, endpoints, donations, adminReportsPage, myReports] = await Promise.all([
    getCurrentUserView(),
    fetchWorkspaceInfo(),
    fetchWorkspaceBranding(),
    getDbContext(),
    fetchDashboardStats(),
    fetchMyPracticeCategory(),
    fetchMyUnitPreferences(),
    fetchNotificationPreferencesState(),
    listApiKeys(),
    listWebhookEndpoints(),
    listDonationsAdmin(),
    fetchReportsAdminPage({}),
    fetchMyReports(),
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
        {/* Profile — DB-backed identity with inline name editing */}
        <ProfileCard user={user} />

        {/* Practice category — the region/standards pack picked at join;
            switchable here any time. Highlights matching methods first in the
            catalog; nothing is hidden. */}
        <PracticeCategoryCard category={category} />

        {/* Units — how headline results and report documents show units.
            Display only; the worked calculation keeps the engine's units. */}
        <UnitPreferencesCard initial={unitPrefs} />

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
        </section>

        {/* Sharing lives on each project now — the People section on a
            project page invites members, lists them and sets roles. The
            workspace is just the account container. */}

        {/* Notifications — email is the only switch; the inbox is always on. */}
        <NotificationPreferencesCard initial={notifPrefs.prefs} hasSaved={notifPrefs.hasSaved} />

        {/* API keys + outbound webhooks — personal keys for /api/v1 and
            signed event deliveries for the owner's own projects. */}
        <ApiAccessCard initialKeys={apiKeys} initialEndpoints={endpoints} />

        {/* System status — moved here from the dashboard, where it crowded
            the working surface. Same live reads, one quieter home. */}
        <section className="card">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">System status</h2>
          </header>
          <div className="divide-y divide-border">
            <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
              <span className="pt-0.5 text-muted">Compute engine</span>
              {/* Shared engine-status store (see useEngineStatus): this shows
                  "checking…" only while no surface knows the state yet — if
                  the sidebar already resolved it, this reads the known
                  state at once instead of a frozen snapshot. The
                  last-known version comes from the server cookie (no live
                  probe — reading it costs nothing), so the first paint
                  already shows it while re-checking. */}
              <EngineStatusInline
                initialDirectUrl={publicEngineUrl()}
                initialLastKnownVersion={readLastKnownEngineVersion()}
              />
            </div>
            <Row label="Live modules" value={<span className="mono">{stats.methodsLive}</span>} />
            <Row label="Methods catalogued" value={<span className="mono">{stats.methodsTotal}</span>} />
            <Row label="Departments" value={<span className="mono">{stats.domains}</span>} />
          </div>
        </section>

        {/* Report branding — decorates report covers/exports (presentation only) */}
        <BrandingCard initial={branding} />

        {/* Donations — admin only: record gifts received so /donate shows a real total and wall */}
        {isAdmin ? <DonationsCard initial={donations.rows} /> : null}

        {/* Calculation reports — the admin review surface (admin only) and
            the reporter's own list (everyone): a flagged calculation waits
            here until an admin reviews it. */}
        {isAdmin ? <CalculationReportsAdminCard initialPage={adminReportsPage} /> : null}
        <MyCalculationReportsCard initial={myReports} />

        {/* Admin content updates — collapsed by default and last on the page:
            it is used rarely (publish after a deploy, refresh the testing
            examples) and its results list used to dominate the whole page. */}
        {isAdmin ? <ReseedCatalog workspaceName={workspace.name} /> : null}
      </div>
    </div>
  );
}
