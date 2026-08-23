/**
 * Landing / entry. In the full app this redirects authenticated users to
 * /dashboard and shows marketing for anonymous visitors.
 * Kept minimal for the scaffold.
 */
export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">OmniCiv</h1>
      <p className="mt-3 text-muted">
        The verifiable civil-engineering platform. AI orchestrates the workflow;
        deterministic Python does the math; every number is cited and
        cross-checkable.
      </p>
      <ul className="mt-6 space-y-2 text-sm">
        <li>→ Practice: automate cited, reproducible engineering reports.</li>
        <li>→ Learn: interactive lessons on the same verified engine.</li>
      </ul>
      <p className="mt-8 text-xs text-muted">
        Scaffold. See <code>docs/</code> for the project brief, UI design, and
        architecture.
      </p>
    </main>
  );
}
