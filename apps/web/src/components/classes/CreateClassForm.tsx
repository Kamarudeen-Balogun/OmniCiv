"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { createClassAction } from "@/app/(app)/classes/actions";

/**
 * Create a class. Only the name is required; institution and term help
 * students tell one class from another. The class gets a six-character
 * join code — share it (or the join link on the class page) and students
 * join themselves.
 */
export function CreateClassForm() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [term, setTerm] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Busy state is plain useState, not useTransition: a transition's pending
  // flag only clears once the navigation's server render settles, so on a
  // slow backend the button sat on "Creating…" long after the class
  // existed. "done" keeps the button disabled with an honest label while
  // the navigation lands.
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  const canSubmit = name.trim().length > 0 && !pending;

  async function submit() {
    if (!canSubmit) return;
    setError(null);
    setStatus("busy");
    const res = await createClassAction({ name, institution, term });
    if (res.ok) {
      toast.success("Class created", name.trim());
      setStatus("done");
      router.push(`/classes/${res.classId}` as Route);
    } else {
      setError(res.error);
      setStatus("idle");
    }
  }

  const field =
    "mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

  return (
    <div className="mx-auto max-w-2xl">
      <form
        className="card space-y-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="block">
          <span className="text-xs font-medium text-faint">
            Class name <span className="text-danger">*</span>
          </span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. CVE 302 — Structural Analysis"
            className={field}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-faint">Institution</span>
            <input
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g. FUTA"
              className={field}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-faint">Term</span>
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="e.g. 2025/26 Harmattan"
              className={field}
            />
          </label>
        </div>

        {error ? (
          <p className="flex items-start gap-2 text-sm text-danger">
            <Icon name="shield" size={15} className="mt-px shrink-0" /> {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-3 pt-1">
          <Link href="/classes" className="btn btn-ghost h-10">
            Cancel
          </Link>
          <button type="submit" disabled={!canSubmit} className="btn btn-primary h-10 px-5 disabled:opacity-60">
            <Icon name={pending ? "activity" : "plus"} size={16} className={pending ? "animate-spin" : ""} />
            {status === "done" ? "Created — opening…" : status === "busy" ? "Creating…" : "Create class"}
          </button>
        </div>
      </form>

      <p className="mt-3 flex items-center gap-2 px-1 text-xs text-muted">
        <Icon name="users" size={13} className="shrink-0 text-accent" />
        Students join with the class code — you assign Learn courses and watch their progress
        on the roster. A student only ever sees their own progress.
      </p>
    </div>
  );
}
