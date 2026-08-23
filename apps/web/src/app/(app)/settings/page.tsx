import { AppShell } from "@/components/layout/AppShell";

// Settings: profile, workspace, theme, standard preferences. Scaffold stub.
export default function SettingsPage() {
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">Settings</h1>
      <p className="mt-1 text-sm text-muted">Profile, workspace, theme, and defaults.</p>
    </AppShell>
  );
}
