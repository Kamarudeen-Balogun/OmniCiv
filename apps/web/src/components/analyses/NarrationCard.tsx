"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { OrchestratorWakePanel } from "@/components/orchestrator/OrchestratorWakePanel";
import { dedupeCitations } from "@/lib/compute/narration";
import {
  isNarrationCitation,
  normalizeNarrationCitations,
  type NarrationCitation,
} from "@/lib/orchestrator/standards-citations";

/**
 * Narration card on the analysis detail page. "Explain this result" asks
 * the orchestrator to narrate the saved analysis's engine result in plain
 * language. Every number in the text comes from the compute engine — the
 * language model only wrote the words around them, and the orchestrator's
 * number guard replaces any draft that invents a number.
 *
 * States are honest: while the orchestrator wakes or is unconfigured the
 * card says so instead of showing a made-up summary. When the orchestrator
 * can't be reached (the free-tier service sleeps after ~15 min idle), the
 * card shows the wake panel — it wakes the service, counts down, and
 * re-asks automatically once it's back — instead of a dead error. While
 * waking, no narrative is shown at all: never a stale one, never a template
 * presented as a real narration. The template only appears when the
 * orchestrator answers and no provider key is configured.
 */
type NarrationState =
  | { kind: "idle" }
  | { kind: "loading" }
  | {
      kind: "done";
      narrative: string;
      provider: string;
      model: string | null;
      guarded: boolean;
      citations: NarrationCitation[];
    }
  | {
      kind: "error";
      message: string;
      reason: "unreachable" | "not-configured" | "other";
    };

export function NarrationCard({
  projectSlug,
  analysisSlug,
}: {
  projectSlug: string;
  analysisSlug: string;
}) {
  const [state, setState] = useState<NarrationState>({ kind: "idle" });

  async function explain() {
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/analyses/narrate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ projectSlug, analysisSlug }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        narrative?: unknown;
        provider?: unknown;
        model?: unknown;
        guarded?: unknown;
        citations?: unknown;
        error?: unknown;
        reason?: unknown;
      };
      if (!res.ok || typeof body.narrative !== "string") {
        const reason =
          body.reason === "unreachable" || body.reason === "not-configured"
            ? body.reason
            : "other";
        setState({
          kind: "error",
          message:
            typeof body.error === "string"
              ? body.error
              : "The narration service could not explain this result.",
          reason,
        });
        return;
      }
      setState({
        kind: "done",
        narrative: body.narrative,
        provider: typeof body.provider === "string" ? body.provider : "template",
        model: typeof body.model === "string" ? body.model : null,
        guarded: body.guarded === true,
        citations: Array.isArray(body.citations)
          ? body.citations.filter(isNarrationCitation)
          : [],
      });
    } catch {
      setState({
        kind: "error",
        message:
          "The narration service couldn't be reached — it may be waking up after idle. Try again in a minute.",
        reason: "unreachable",
      });
    }
  }

  return (
    <section className="rounded-lg border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="sparkle" size={16} className="text-primary" /> Explained in plain language
      </p>
      <p className="mt-1 text-xs text-muted">
        The orchestrator narrates this result from the engine&apos;s own numbers. The language
        model never computes — it only writes the words around the results.
      </p>

      {state.kind === "idle" ? (
        <button
          type="button"
          onClick={explain}
          className="btn btn-soft mt-3 h-9 px-4 text-sm"
        >
          Explain this result
        </button>
      ) : null}

      {state.kind === "loading" ? (
        <p className="mt-3 text-sm text-muted" role="status">
          Asking the orchestrator to explain this result…
        </p>
      ) : null}

      {state.kind === "error" ? (
        state.reason === "unreachable" ? (
          <div className="mt-3">
            <OrchestratorWakePanel message={state.message} onRetry={explain} />
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-sm text-muted">{state.message}</p>
            {state.reason === "not-configured" ? (
              <p className="mt-1 text-xs text-faint">
                There is nothing to wake — the orchestrator has no URL configured for this
                deployment.
              </p>
            ) : null}
            <button
              type="button"
              onClick={explain}
              className="btn btn-soft mt-2 h-8 px-3 text-xs"
            >
              Try again
            </button>
          </div>
        )
      ) : null}

      {state.kind === "done" ? (
        <div className="mt-3 space-y-3">
          {state.narrative.split(/\n\n+/).map((para, i) => (
            <p key={i} className="text-sm leading-relaxed">
              {dedupeCitations(para)}
            </p>
          ))}
          {state.guarded ? (
            <p className="text-xs text-muted">
              The draft was checked against the engine&apos;s numbers and replaced with a plain
              summary, because it contained a number the engine did not produce.
            </p>
          ) : null}
          {state.citations.length > 0 ? (
            <p className="text-xs text-faint">
              Sources:{" "}
              {normalizeNarrationCitations(state.citations).map((c, i) => (
                <span key={i}>
                  {i > 0 ? " · " : null}
                  {c.href ? (
                    <Link
                      href={c.href as Route}
                      className="font-medium text-primary underline"
                    >
                      {c.text}
                    </Link>
                  ) : (
                    c.text
                  )}
                </span>
              ))}
            </p>
          ) : null}
          <p className="text-xs text-faint">
            {state.provider === "template"
              ? "Written from the engine's own results — no language model was used."
              : `Narrated by ${state.provider}${state.model ? ` · ${state.model}` : ""}.`}
          </p>
        </div>
      ) : null}
    </section>
  );
}
