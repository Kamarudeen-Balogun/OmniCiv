"use client";

import { useEffect, useState } from "react";
import type { BoqResolved } from "@/lib/compute/boq";
import type { BoqSource } from "@/lib/db/reports";
import { BoqSection } from "@/components/reports/BoqSection";
import { BoqEditor } from "@/components/reports/BoqEditor";

/**
 * BoqBlock — the bill on the report detail page: table + editor, sharing
 * one bill held in local state. A save paints the table from the action's
 * own answer at once (the editor hands the saved bill up via onSaved)
 * instead of waiting on router.refresh() + the revalidated server render
 * — the 2026-12-01 live check saw the new line appear only seconds after
 * the save settled. The refresh still runs as a backup; when the server
 * render arrives with a different bill, the block re-seeds from it.
 * The public share page keeps using BoqSection directly (read-only).
 */
export function BoqBlock({
  projectSlug,
  reportSlug,
  sectionId,
  boq,
  sources,
}: {
  projectSlug: string;
  reportSlug: string;
  sectionId: string;
  boq: BoqResolved;
  sources: BoqSource[];
}) {
  const [bill, setBill] = useState(boq);
  const signature = boq.lines.map((l) => `${l.id}:${l.rate}:${l.description}`).join("|");
  useEffect(() => {
    setBill(boq);
    // Re-seed only when the server bill actually changes — the effect
    // deliberately reads `signature`, not the bill object, so a save
    // applied locally isn't overwritten by its own re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return (
    <>
      <BoqSection boq={bill} projectSlug={projectSlug} />
      <div className="mt-4">
        <BoqEditor
          projectSlug={projectSlug}
          reportSlug={reportSlug}
          sectionId={sectionId}
          boq={bill}
          sources={sources}
          onSaved={setBill}
        />
      </div>
    </>
  );
}
