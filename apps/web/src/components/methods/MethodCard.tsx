"use client";

import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { ClauseText } from "@/components/orchestrator/ClauseText";
import type { Method } from "@/lib/data/methods";

/**
 * One method card, as rendered in the catalog's department sections and in
 * the shortcut sections (Favourites / Recently used) — and on the
 * /methods/recent view-all page, which must show the full recent list with
 * the SAME item actions (Run / Try it, star toggle) as the top item has.
 * Extracted from MethodsCatalog.tsx (2026-12-03, recently-used cap) so the
 * card is defined once and reused, never copied.
 */
export function MethodCard({
  method: m,
  favourite,
  onToggleFavourite,
  onOpenMethod,
}: {
  method: Method;
  favourite: boolean;
  onToggleFavourite: (id: string) => void;
  onOpenMethod: (id: string) => void;
}) {
  const live = m.status === "live";
  const tryHref =
    live && m.href ? (`${m.href}${m.href.includes("?") ? "&" : "?"}try=1` as Route) : null;

  // The star sits OUTSIDE the card link (a button inside an anchor is invalid
  // HTML), so the header row is not part of the link; the title/summary area
  // links to the wizard, and Try it / Run are explicit footer links.
  const body = (
    <>
      <h3 className="break-words font-semibold leading-snug">{m.name}</h3>
      <p className="break-words text-sm leading-relaxed text-muted">
        <ClauseText text={m.summary} />
      </p>

      {/* Outputs — symbol labels (M_Rd, A_sw/s) render as real equations,
          like the summary above; "(design)" and "at N_Ed" stay plain text. */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[0.7rem] font-medium text-faint">Returns</span>
        {m.outputs.map((o) => (
          <span key={o} className="mono rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.72rem] text-text/80">
            <ClauseText text={o} />
          </span>
        ))}
      </div>
    </>
  );

  return (
    // min-w-0: a grid item defaults to min-width auto, so a card whose
    // content is wider than its column refuses to shrink and its text runs
    // off the right edge instead of wrapping.
    <div className="card flex min-w-0 flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-faint">{m.category}</p>
          {live ? (
            <Chip variant="verified" icon="cpu">Live</Chip>
          ) : (
            <Chip variant="neutral">Planned</Chip>
          )}
        </div>
        <button
          type="button"
          onClick={() => onToggleFavourite(m.id)}
          aria-pressed={favourite}
          aria-label={favourite ? `Remove ${m.name} from favourites` : `Save ${m.name} as a favourite`}
          title={favourite ? "Remove from favourites" : "Save as favourite"}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-md transition-colors hover:bg-surface-2"
        >
          <Icon
            name="star"
            size={17}
            fill={favourite ? "currentColor" : "none"}
            className={favourite ? "text-warning" : "text-faint"}
          />
        </button>
      </div>

      {live && m.href ? (
        <Link prefetch={false}
          href={m.href as Route}
          onClick={() => onOpenMethod(m.id)}
          aria-label={`Run ${m.name}`}
          className="flex min-w-0 flex-1 flex-col gap-3"
        >
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-3">{body}</div>
      )}

      <div className="mt-auto flex items-end justify-between gap-3 pt-1">
        {/* Standards cited up front */}
        <div className="flex min-w-0 flex-wrap gap-1">
          {m.standards.map((s) => (
            <Chip key={s} variant="citation">{s}</Chip>
          ))}
        </div>
        {live && m.href ? (
          <span className="flex shrink-0 items-center gap-2">
            {tryHref ? (
              <Link prefetch={false}
                href={tryHref}
                onClick={() => onOpenMethod(m.id)}
                className="btn btn-ghost h-9"
                title="Open the wizard with the worked example's values filled in"
              >
                <Icon name="play" size={15} /> Try it
              </Link>
            ) : null}
            <Link prefetch={false}
              href={m.href as Route}
              onClick={() => onOpenMethod(m.id)}
              aria-label={`Run ${m.name}`}
              className="btn btn-primary h-9"
            >
              <Icon name="play" size={15} /> Run
            </Link>
          </span>
        ) : (
          <span className="inline-flex h-9 shrink-0 flex-col items-end justify-center gap-0.5 rounded-md border border-dashed border-border px-3 text-xs text-faint">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="clock" size={14} /> Coming soon
            </span>
            {/* Expected live date (shutdown re-run improvement, Kofi): the
                date when one is known, "date not set" when it isn't — never
                invented. No planned method has a date today. */}
            <span>Expected live: {m.expectedLive ?? "date not set"}</span>
          </span>
        )}
      </div>
    </div>
  );
}
