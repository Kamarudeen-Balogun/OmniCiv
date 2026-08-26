"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

/**
 * Error boundary for the authenticated app surface. It renders in place of the
 * page content but still inside AppShell, so the sidebar/top bar stay put. Next's
 * reset() re-renders the failed segment (a real retry), and there's an escape to
 * the dashboard. Honest by design: nothing here recomputes or overwrites on its
 * own, so a failed render never corrupts saved work.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // No telemetry backend yet — surface it in the console for debugging.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center fade-in">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-danger/10 text-danger">
        <Icon name="x" size={26} />
      </span>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="mt-1 text-sm text-muted">
          This page hit an unexpected error. Your saved work is safe — nothing here recomputes or
          overwrites on its own. Try again, or head back to the dashboard.
        </p>
        {error.digest ? (
          <p className="mono mt-2 text-xs text-faint">Reference: {error.digest}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={reset} className="btn btn-primary h-10">
          <Icon name="refresh" size={16} /> Try again
        </button>
        <Link href="/dashboard" className="btn btn-soft h-10">
          <Icon name="home" size={16} /> Go to dashboard
        </Link>
      </div>
    </div>
  );
}
