"use client";

import { Component, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * ErrorBoundary — isolate one section so a render failure inside it can
 * never take down the whole page.
 *
 * Added 2026-12-01 after the uncertainty panel crashed the entire analysis
 * page 3/3: the panel threw while rendering its (malformed) outcome and
 * the error boundary at the page level swallowed the calculation, the
 * narration, the comments and everything else with it. Wrap a panel that
 * renders data it did not itself validate — the fallback names the section,
 * offers a retry that remounts it, and the rest of the page stays usable.
 */
export class ErrorBoundary extends Component<
  { children: ReactNode; title?: string; message?: string },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error };
  }

  componentDidCatch(error: Error): void {
    console.error("ErrorBoundary caught a render failure:", error);
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div
          role="alert"
          className="rounded-lg border border-danger/40 bg-danger-soft/50 p-4"
        >
          <p className="flex items-center gap-2 text-sm font-semibold text-danger">
            <Icon name="alert-triangle" size={16} /> {this.props.title ?? "This section couldn't load"}
          </p>
          <p className="mt-1 text-sm text-muted">
            {this.props.message ??
              "Something went wrong inside this section — the rest of the page is unaffected."}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="btn btn-soft mt-3 h-9 px-4 text-sm"
          >
            Try this section again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
