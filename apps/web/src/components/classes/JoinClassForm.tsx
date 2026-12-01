"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { joinClassAction } from "@/app/(app)/classes/actions";
import { normaliseJoinCode } from "@/lib/classes/code";

/** Join a class with the code your lecturer shared — plus your name and matric number, so your lecturer recognises you. */
export function JoinClassForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [code, setCode] = useState(normaliseJoinCode(initialCode));
  const [fullName, setFullName] = useState("");
  const [matricNumber, setMatricNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  const canSubmit = code.trim().length > 0 && fullName.trim().length > 0 && matricNumber.trim().length > 0 && !pending;

  async function submit() {
    if (!canSubmit) return;
    setError(null);
    setStatus("busy");
    const res = await joinClassAction(code, { fullName, matricNumber });
    if (res.ok) {
      toast.success("Joined class", res.className);
      setStatus("done");
      router.push(`/classes/${res.classId}` as Route);
    } else {
      setError(res.error);
      setStatus("idle");
    }
  }

  const field =
    "h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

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
        Enter the six-character code your lecturer shared, plus your full name and matric number —
        that is how your lecturer recognises you, and one matric number can only join once.
      </p>
      <p className="text-sm text-muted">
        Lecturers can&apos;t join their own class as a student — see their profile from the class
        page instead.
      </p>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Join code</span>
        <input
          value={code}
          onChange={(e) => setCode(normaliseJoinCode(e.target.value))}
          placeholder="e.g. K7Q2XA"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={6}
          className={`${field} font-mono uppercase tracking-widest`}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Full name</span>
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Ada Lovelace"
          autoComplete="name"
          maxLength={120}
          className={field}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Matric number</span>
        <input
          value={matricNumber}
          onChange={(e) => setMatricNumber(e.target.value)}
          placeholder="e.g. CVE/22/9918"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={32}
          className={`${field} uppercase`}
        />
      </label>
      <button
        type="submit"
        disabled={!canSubmit}
        className="btn btn-primary h-10 w-full disabled:opacity-60"
      >
        <Icon name={pending ? "activity" : "plus"} size={16} className={pending ? "animate-spin" : ""} />
        {status === "done" ? "Joined — opening…" : status === "busy" ? "Joining…" : "Join"}
      </button>
      {error ? (
        <p className="flex items-start gap-2 text-sm text-danger">
          <Icon name="shield" size={15} className="mt-px shrink-0" /> {error}
        </p>
      ) : null}
    </form>
  );
}
