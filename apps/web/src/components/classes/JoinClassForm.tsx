"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { joinClassAction } from "@/app/(app)/classes/actions";
import { normaliseJoinCode } from "@/lib/classes/code";

/** Join a class with the code your lecturer shared. */
export function JoinClassForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [code, setCode] = useState(normaliseJoinCode(initialCode));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const canSubmit = code.trim().length > 0 && !pending;

  function submit() {
    if (!canSubmit) return;
    setError(null);
    start(async () => {
      const res = await joinClassAction(code);
      if (res.ok) {
        toast.success("Joined class", res.className);
        router.push(`/classes/${res.classId}` as Route);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <form
      className="card space-y-3 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <p className="font-medium">Join a class</p>
      <p className="text-sm text-muted">
        Enter the six-character code your lecturer shared — no email invite needed.
      </p>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(normaliseJoinCode(e.target.value))}
          placeholder="e.g. K7Q2XA"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={6}
          className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 font-mono text-sm uppercase tracking-widest outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="btn btn-primary h-10 shrink-0 disabled:opacity-60"
        >
          <Icon name={pending ? "activity" : "plus"} size={16} className={pending ? "animate-spin" : ""} />
          {pending ? "Joining…" : "Join"}
        </button>
      </div>
      {error ? (
        <p className="flex items-start gap-2 text-sm text-danger">
          <Icon name="shield" size={15} className="mt-px shrink-0" /> {error}
        </p>
      ) : null}
    </form>
  );
}
