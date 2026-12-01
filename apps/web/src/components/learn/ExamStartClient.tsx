"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { ExamRunner } from "./ExamRunner";
import { startTrackExamAction, type StartExamResult } from "@/app/(app)/learn/exam-actions";

/**
 * ExamStartClient — the exam start button and, once started, the runner.
 * The start action draws the questions server-side (fresh per attempt) and
 * fixes the expiry; this component only holds the returned attempt.
 */
export function ExamStartClient({
  trackSlug,
  trackTitle,
  courseTitles,
}: {
  trackSlug: string;
  trackTitle: string;
  courseTitles: Record<string, string>;
}) {
  const toast = useToast();
  const [starting, setStarting] = useState(false);
  const [start, setStart] = useState<Extract<StartExamResult, { ok: true }> | null>(null);

  if (start) {
    return <ExamRunner trackSlug={trackSlug} trackTitle={trackTitle} courseTitles={courseTitles} start={start} />;
  }

  return (
    <button
      type="button"
      className="btn btn-primary h-11 w-full sm:w-auto"
      disabled={starting}
      onClick={async () => {
        setStarting(true);
        const res = await startTrackExamAction(trackSlug);
        setStarting(false);
        if (!res.ok) {
          toast.error("Could not start the exam", res.error);
          return;
        }
        setStart(res);
      }}
    >
      <Icon name="play" size={17} />
      {starting ? "Starting…" : "Start the exam"}
    </button>
  );
}
