"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { offlineDb, indexedDbAvailable } from "@/lib/offline/db";
import { buildOutboxItem } from "@/lib/offline/outbox";
import type { ComputeBody } from "@/lib/compute/run";

export type QueueProject = { id: string; name: string };

/**
 * "Queue this run" — the field-capture card on the wizard's Run step, shown
 * only while the browser is offline. The run can't reach the engine from the
 * field, so instead of failing it the inputs are stored in the outbox with
 * the project they belong to and an optional field note. When the browser is
 * back online the syncer re-runs the stored inputs through the engine and
 * saves the result — the numbers are always engine-computed, never queued
 * as a result.
 *
 * Queueing needs an existing project: a new project can only be created
 * server-side, so with no projects yet the card says so honestly.
 */
export function QueueRunCard({
  body,
  method,
  methodName,
  projects,
  projectSlug,
  onProjectChange,
  material,
  datasetId,
}: {
  body: ComputeBody;
  method: string;
  methodName: string;
  projects: QueueProject[];
  projectSlug: string;
  onProjectChange: (slug: string) => void;
  material?: { slug: string; name: string } | null;
  datasetId?: string | null;
}) {
  const toast = useToast();
  const [note, setNote] = useState("");
  const [queued, setQueued] = useState(false);
  const [queueing, setQueueing] = useState(false);

  if (!indexedDbAvailable()) return null;

  const queue = async () => {
    if (queueing) return;
    setQueueing(true);
    try {
      const project = projects.find((p) => p.id === projectSlug) ?? projects[0];
      if (!project) {
        toast.error("No project yet", "Create a project while you're online, then queue runs into it.");
        return;
      }
      const built = buildOutboxItem({
        projectSlug: project.id,
        projectName: project.name,
        method,
        methodName,
        body,
        material: material ?? null,
        datasetId: datasetId ?? null,
        note,
      });
      if (!built.ok) {
        toast.error("Couldn't queue this run", built.error);
        return;
      }
      await offlineDb.outbox.add(built.item);
      setQueued(true);
      toast.success("Run queued", "It will compute and save when you're back online.");
    } catch {
      toast.error("Couldn't queue this run", "The browser's offline storage isn't available.");
    } finally {
      setQueueing(false);
    }
  };

  if (queued) {
    return (
      <div className="rounded-lg border border-accent bg-accent-soft/50 p-4">
        <p className="flex items-center gap-2 text-sm font-medium text-accent">
          <Icon name="check" size={17} /> Queued for when you&apos;re back online
        </p>
        <p className="mt-1 text-sm text-muted">
          This run will go through the engine and save into{" "}
          <strong className="text-text">
            {projects.find((p) => p.id === projectSlug)?.name ?? projectSlug}
          </strong>{" "}
          as soon as you have a connection.
        </p>
        <Link href={"/offline" as Route} className="btn btn-soft mt-3 h-9">
          <Icon name="clock" size={15} /> View the queue
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-warning bg-warning-soft/50 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="alert-triangle" size={16} className="text-warning" />
        You&apos;re offline — queue this run instead
      </p>
      <p className="mt-1 text-sm text-muted">
        The engine can&apos;t be reached from here, so this run can&apos;t compute now. Queue it and it
        will run through the engine and save once you&apos;re back online. Nothing is calculated in
        the browser.
      </p>
      {projects.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          You don&apos;t have a project yet — create one while you&apos;re online, then queue runs into it.
        </p>
      ) : (
        <>
          <label className="mt-3 block text-xs font-medium text-muted" htmlFor="queue-project">
            Save into
          </label>
          <select
            id="queue-project"
            value={projectSlug}
            onChange={(e) => onProjectChange(e.target.value)}
            className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <label className="mt-3 block text-xs font-medium text-muted" htmlFor="queue-note">
            Field note <span className="text-faint">(optional)</span>
          </label>
          <input
            id="queue-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. North abutment, chainage 120 m — measured after rain"
            maxLength={280}
            className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={queue}
            disabled={queueing}
            className="btn btn-primary mt-3 h-10 disabled:opacity-60"
          >
            <Icon name="clock" size={16} /> {queueing ? "Queueing…" : "Queue this run"}
          </button>
        </>
      )}
    </div>
  );
}
