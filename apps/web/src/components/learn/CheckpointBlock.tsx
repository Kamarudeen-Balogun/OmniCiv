"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Math } from "@/components/compute/Math";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { recordCheckpointAction } from "@/app/(app)/learn/actions";
import { formatMultiplier } from "@/lib/learn/rewards";
import {
  checkFillValue,
  notifyCheckpointPassed,
  type CheckpointData,
  type CheckpointState,
} from "@/lib/learn/checkpoints";

/**
 * CheckpointBlock — the interactive half of a lesson. The teaching blocks
 * above already showed the concept, the formula and the worked calculation;
 * this asks the student to do one step of it themselves, and the engine's own
 * step value (fill-value, ±1%) or formula (pick-formula) is the answer key.
 * A passed checkpoint is recorded server-side and gates "Mark complete".
 *
 * The expected value is already visible in the worked calculation above, so
 * checking client-side leaks nothing — the point is doing the step, not
 * hiding the number. The server still validates that the checkpoint key
 * exists in this lesson before recording anything.
 */
export function CheckpointBlock({
  data,
  courseId,
  lessonId,
  initial,
}: {
  data: CheckpointData;
  courseId: string;
  lessonId: string;
  initial: CheckpointState;
}) {
  const router = useRouter();
  const toast = useToast();
  const [passed, setPassed] = useState(initial.correct);
  const [attempts, setAttempts] = useState(initial.attempts);
  const [wrong, setWrong] = useState(false);
  const [saving, setSaving] = useState(false);
  const [input, setInput] = useState("");
  const [selected, setSelected] = useState<number | null>(null);

  /** Record one attempt; returns the recorded correct flag, or null on failure. */
  const save = async (correct: boolean): Promise<boolean | null> => {
    setSaving(true);
    try {
      const res = await recordCheckpointAction(courseId, lessonId, data.key, data.kind, correct);
      if (!res.ok) {
        toast.error("Could not save", res.error);
        return null;
      }
      setAttempts(res.attempts);
      if (res.correct) {
        setPassed(true);
        // Name the points only when this pass banked them (first pass) —
        // a repeat of an already-passed check pays nothing.
        if (res.pointsAwarded != null) {
          toast.success(
            res.restored ? "Check passed — streak restored" : "Check passed",
            `+${res.pointsAwarded} points${
              res.multiplier != null && res.multiplier > 1
                ? ` (${formatMultiplier(res.multiplier)} streak)`
                : ""
            }.`,
          );
        }
        // Tell the lesson footer at once — its "n of N done" count updates
        // with the pass instead of waiting for the server refresh to land.
        // The refresh below still re-reads the saved state for the gate.
        notifyCheckpointPassed(lessonId, data.key);
        router.refresh();
      }
      return res.correct;
    } finally {
      setSaving(false);
    }
  };

  const checkFill = async () => {
    if (data.kind !== "fill-value" || saving) return;
    const n = Number(input.trim().replace(",", "."));
    if (input.trim() === "" || !Number.isFinite(n)) {
      toast.error("Enter a number first.");
      return;
    }
    const correct = checkFillValue(n, data.expected);
    const recorded = await save(correct);
    if (recorded === false) setWrong(true);
  };

  const checkPick = async () => {
    if (data.kind !== "pick-formula" || saving || selected === null) return;
    const correct = selected === data.answerIndex;
    const recorded = await save(correct);
    if (recorded === false) setWrong(true);
  };

  if (passed) {
    return (
      <div className="rounded-lg border border-accent/40 bg-accent-soft/40 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-accent">
          <Icon name="check" size={16} /> Correct
        </p>
        {data.kind === "fill-value" ? (
          <p className="mt-1.5 text-sm text-muted">
            {data.label} — <Math>{data.symbol}</Math> = {data.expected}
            {data.unit ? ` ${data.unit}` : ""}
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <Math display className="block text-sm text-text">
              {data.choices[data.answerIndex]}
            </Math>
          </div>
        )}
        <p className="mt-1.5 text-xs text-faint">
          Solved in {attempts} {attempts === 1 ? "attempt" : "attempts"}.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <p className="flex items-center gap-2 text-xs font-medium text-faint">
        <Icon name="target" size={14} /> Check yourself
      </p>

      {data.kind === "fill-value" ? (
        <>
          <p className="mt-2 text-sm font-semibold">{data.prompt ?? data.label}</p>
          <div className="mt-2 overflow-x-auto rounded-md border border-border bg-surface-2/50 px-3 py-2">
            <Math display className="block text-text">
              {data.expression}
            </Math>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm">
              <Math>{data.symbol}</Math> =
            </span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setWrong(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void checkFill();
                }
              }}
              aria-label={`Value for ${data.label}`}
              placeholder="?"
              className="h-10 w-28 rounded-md border border-border bg-surface px-3 text-sm text-text placeholder:text-faint focus:border-primary focus:outline-none"
            />
            {data.unit ? <span className="text-sm text-muted">{data.unit}</span> : null}
            <button
              type="button"
              onClick={() => void checkFill()}
              disabled={saving}
              className="btn btn-primary h-10 px-4 disabled:opacity-60"
            >
              {saving ? "Checking…" : "Check"}
            </button>
          </div>
          {wrong ? (
            <p className="mt-2 text-sm text-danger">
              Not quite — the inputs are all in the worked calculation above. Try again.
            </p>
          ) : null}
        </>
      ) : (
        <>
          <p className="mt-2 text-sm font-semibold">
            {data.prompt ?? "Which formula computes this step?"}
          </p>
          <div className="mt-3 space-y-2" role="group" aria-label="Formula choices">
            {data.choices.map((latex, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setSelected(i);
                  setWrong(false);
                }}
                aria-pressed={selected === i}
                className={`block w-full overflow-x-auto rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  selected === i
                    ? "border-primary bg-primary-soft/40"
                    : "border-border bg-surface hover:border-primary/50"
                }`}
              >
                <Math className="text-text">{latex}</Math>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void checkPick()}
            disabled={saving || selected === null}
            className="btn btn-primary mt-3 h-10 px-4 disabled:opacity-60"
          >
            {saving ? "Checking…" : "Check"}
          </button>
          {wrong ? (
            <p className="mt-2 text-sm text-danger">
              Not that one — find the step in the worked calculation above and try again.
            </p>
          ) : null}
        </>
      )}

      {attempts > 0 ? (
        <p className="mt-2 text-xs text-faint">
          {attempts} {attempts === 1 ? "attempt" : "attempts"} so far.
        </p>
      ) : null}
    </div>
  );
}
