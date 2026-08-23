import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Workspace" title="Settings" subtitle="Manage your profile, workspace, and the compute engine." />

      <div className="space-y-4">
        {/* Profile */}
        <section className="card">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Profile</h2>
          </header>
          <div className="flex items-center gap-4 p-4">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-primary text-lg font-bold text-primary-fg">
              OC
            </span>
            <div className="flex-1">
              <p className="font-medium">Demo Engineer</p>
              <p className="text-sm text-muted">engineer@omniciv.dev</p>
            </div>
            <button type="button" className="btn btn-ghost h-9">
              Edit
            </button>
          </div>
        </section>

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
          <Row label="Name" value="Acme Geotechnical" />
          <div className="border-t border-border" />
          <Row label="Your role" value={<Chip variant="info">Owner</Chip>} />
          <div className="border-t border-border" />
          <Row label="Members" value={<span className="mono">1</span>} />
        </section>

        {/* Compute modules */}
        <section className="card">
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Compute engine</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-accent">
              <span className="h-2 w-2 rounded-full bg-accent" /> Ready
            </span>
          </header>
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-surface-2 text-muted">
              <Icon name="cpu" size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="mono text-sm font-medium">geotech.triaxial</p>
              <p className="mono text-xs text-faint">v0.1.0 · outputs phi_prime, c_prime</p>
            </div>
            <Chip variant="verified">Registered</Chip>
          </div>
        </section>

        {/* About */}
        <section className="card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Icon name="shield" size={16} className="text-faint" />
              <span className="text-muted">OmniCiv</span>
              <span className="mono text-faint">v0.1.0</span>
            </div>
            <span className="text-xs text-faint">AI orchestrates · Python computes · you verify</span>
          </div>
        </section>
      </div>
    </div>
  );
}
