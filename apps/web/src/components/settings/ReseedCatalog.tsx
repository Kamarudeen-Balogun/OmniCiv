"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import type { TestingExample, TestingSeedResult } from "@/lib/db/testing-seed";
import {
  clearStoredReseedRun,
  loadStoredReseedRun,
  resumeStateFor,
  saveStoredReseedRun,
  toDisplayEntry,
  toStoredEntries,
} from "@/lib/stores/reseed-resume";

type Scope = "catalog" | "examples" | "ingest";
type Entry = { title: string; error?: string; href?: string; detail: string };
type Plan = {
  examples: TestingExample[];
  catalog: { part: string; id?: string; title: string }[];
};

/** An API failure that remembers its HTTP status and any Retry-After the
 *  server sent — the run loop needs both to decide whether to wait out a
 *  429 instead of failing the rest of the batches immediately. */
class SeedRequestError extends Error {
  status: number;
  retryAfterSec: number;
  constructor(message: string, status: number, retryAfterSec: number) {
    super(message);
    this.status = status;
    this.retryAfterSec = retryAfterSec;
  }
}

function retryAfterFrom(message: string, header: string | null): number {
  const fromHeader = Number(header ?? 0);
  if (Number.isFinite(fromHeader) && fromHeader > 0) return Math.floor(fromHeader);
  const fromMessage = /Try again in (\d+)s/.exec(message);
  return fromMessage ? Number(fromMessage[1]) : 0;
}

async function request(url: string, method: "GET" | "POST") {
  const response = await fetch(url, { method, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    const message = data?.error ?? `Request failed (${response.status}).`;
    throw new SeedRequestError(
      message,
      response.status,
      retryAfterFrom(message, response.headers.get("Retry-After")),
    );
  }
  return data;
}

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

/** Elapsed seconds as a short human label ("12s", "1m 05s") — the tick that
 *  proves a long ingest is still alive while the server gives no staged
 *  progress of its own. */
function fmtElapsed(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

export function ReseedCatalog({ workspaceName }: { workspaceName: string }) {
  const toast = useToast();
  const router = useRouter();
  const [running, setRunning] = useState<Scope | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0, title: "" });
  const [entries, setEntries] = useState<Entry[]>([]);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Seconds since the ingest started — ticks while it runs, so a long embed
  // phase visibly stays alive. Reset on every run; never shown for other scopes.
  const [ingestElapsed, setIngestElapsed] = useState(0);
  useEffect(() => {
    if (running !== "ingest") return;
    const t = window.setInterval(() => setIngestElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);
  // Restore the previous run's results after a reload or leaving
  // Settings, so a retry resumes the failed batches instead of
  // starting over ("it always start from beginning"). The stored
  // record is per-scope and holds titles + error state only.
  useEffect(() => {
    const stored = loadStoredReseedRun();
    if (stored)
      setEntries(stored.entries.map((e) => toDisplayEntry(stored.scope, e)));
  }, []);

  async function run(scope: "catalog" | "examples") {
    if (running) return;
    setRunning(scope);
    setError(null);
    setSummary("");
    // Resume: a retry after a partial run keeps the previous run's
    // successes for the same scope and only re-runs the batches that
    // failed — a publish that stopped at 9 of 21 does not redo the 9.
    // The stored record (localStorage) is the source of truth, so the
    // resume survives leaving Settings or reloading the page. A
    // previous run that fully succeeded starts fresh instead, so a
    // deliberate re-publish still re-syncs everything.
    const stored = loadStoredReseedRun();
    const { resumable, kept: keptStored } = resumeStateFor(stored, scope);
    const kept = keptStored.map((e) => toDisplayEntry(scope, e));
    const doneTitles = new Set(kept.map((e) => e.title));
    if (!resumable) setEntries([]);
    setProgress({ done: kept.length, total: 0, title: "Loading updates…" });
    try {
      // The examples refresh runs on /api/admin/refresh-testing-account,
      // which always targets the testing account with the server key —
      // the older /api/dev/seed examples scope runs the same refresh
      // with the caller's session context (the caller's workspace),
      // which is the wrong identity for the shared testing examples.
      // The catalog publish still goes through /api/dev/seed.
      const plan: Plan = await request(
        scope === "examples"
          ? "/api/admin/refresh-testing-account"
          : "/api/dev/seed",
        "GET",
      );
      const allJobs =
        scope === "examples"
          ? plan.examples.map((m) => ({
              title: m.title,
              query: `module=${encodeURIComponent(m.key)}${m.exampleId ? `&example=${encodeURIComponent(m.exampleId)}` : ""}`,
              url: "/api/admin/refresh-testing-account",
            }))
          : plan.catalog.map((item) => ({
              title: item.title,
              query: `scope=catalog&part=${item.part}${item.id ? `&${item.part === "track" ? "track" : "course"}=${encodeURIComponent(item.id)}` : ""}`,
              url: "/api/dev/seed",
            }));
      const jobs = allJobs.filter((job) => !doneTitles.has(job.title));
      const finished: Entry[] = [...kept];
      for (const [index, job] of jobs.entries()) {
        setProgress({ done: kept.length + index, total: allJobs.length, title: job.title });
        try {
          const data = await request(`${job.url}?${job.query}`, "POST");
          if (scope === "examples") {
            const analysis: TestingSeedResult = data.analysis;
            finished.push({
              title: job.title,
              detail: `v${analysis.version} · ${analysis.changed ? "Saved" : "Already current"}`,
              href: `/projects/${analysis.projectSlug}/analyses/${analysis.slug}`,
            });
          } else {
            const count = Object.values(
              data.seeded as Record<string, number>,
            ).reduce((a, b) => a + b, 0);
            finished.push({
              title: job.title,
              detail: `${count} reference rows synchronized`,
            });
          }
        } catch (err) {
          const rateLimited =
            err instanceof SeedRequestError &&
            err.status === 429 &&
            err.retryAfterSec > 0;
          if (rateLimited) {
            // Wait the server's Retry-After out (capped at 60s) and then
            // continue with the next batch instead of failing the rest
            // immediately — the next retry resumes this batch.
            const waitSec = Math.min(
              (err as SeedRequestError).retryAfterSec,
              60,
            );
            setProgress({
              done: kept.length + index,
              total: allJobs.length,
              title: `Rate limited — waiting ${waitSec}s before continuing…`,
            });
            await sleep(waitSec * 1000);
          }
          finished.push({
            title: job.title,
            detail: "Failed",
            error: err instanceof Error ? err.message : "Update failed.",
          });
        }
        setEntries([...finished]);
        // Persist progress after every batch, so a reload mid-run still
        // resumes from the batches already done (titles + error state
        // only — no row counts, no links, no secrets).
        saveStoredReseedRun({ scope, entries: toStoredEntries(finished) });
        setProgress({ done: kept.length + index + 1, total: allJobs.length, title: job.title });
      }
      const failures = finished.filter((item) => item.error).length;
      // A run that fully succeeded clears the stored record, so a
      // deliberate re-publish still re-syncs everything.
      if (failures === 0) clearStoredReseedRun();
      const message = `${finished.length - failures} of ${allJobs.length} ${scope === "examples" ? "calculations checked" : "content batches synchronized"}${failures ? ` · ${failures} failed` : ""}.`;
      setSummary(message);
      if (failures)
        toast.error(
          "Some updates failed",
          "Open the results below for details, then retry — only the failed batches run again.",
        );
      else toast.success("Update complete", message);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Update failed.";
      setError(message);
      toast.error("Update failed", message);
    } finally {
      setRunning(null);
    }
  }

  /** Rebuild the standards search index: one POST, the orchestrator
   *  does the work (chunk + embed + upsert) and reports honest counts.
   *  Embeddings need a Gemini key; without one the content rows still
   *  land and keyword search answers instead. The ingest is a single
   *  request with no staged server progress, so the UI shows an honest
   *  "rebuilding" state — spinner + elapsed time — and never invents
   *  per-item progress. */
  async function runIngest() {
    if (running) return;
    setRunning("ingest");
    setEntries([]);
    setError(null);
    setSummary("");
    setIngestElapsed(0);
    setProgress({ done: 0, total: 0, title: "Rebuilding standards search…" });
    try {
      const data = await request("/api/admin/ingest-knowledge", "POST");
      const counts = data.counts as {
        total?: unknown;
        embedded?: unknown;
        embedding_error?: unknown;
        removed_stale?: unknown;
      } | null;
      const total = typeof counts?.total === "number" ? counts.total : 0;
      const embedded = typeof counts?.embedded === "number" ? counts.embedded : 0;
      const stale = typeof counts?.removed_stale === "number" ? counts.removed_stale : 0;
      const detail =
        `${total} passages indexed · ${embedded} embedded` +
        (stale ? ` · ${stale} stale removed` : "") +
        (typeof counts?.embedding_error === "string" && counts.embedding_error
          ? ` · embeddings failed: ${counts.embedding_error} — keyword search still works`
          : "");
      setEntries([{ title: "Standards search", detail }]);
      setSummary("Standards search rebuilt.");
      toast.success("Standards search rebuilt", detail);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Rebuild failed.";
      setError(message);
      toast.error("Rebuild failed", message);
    } finally {
      setRunning(null);
    }
  }

  return (
    <details
      className="card group"
      id="updates"
      aria-labelledby="updates-title"
      aria-busy={running !== null}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <h2 id="updates-title" className="text-sm font-semibold">
          Content &amp; testing updates
        </h2>
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-faint">
            <Icon name="lock" size={13} /> Admin
          </span>
          <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="space-y-4 border-t border-border p-4">
        <p className="text-xs text-muted">
          Testing workspace:{" "}
          <span className="font-medium">{workspaceName}</span>
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => run("examples")}
              disabled={running !== null}
              className="btn btn-primary min-h-10 disabled:opacity-60"
            >
              {running === "examples" ? (
                <>
                  <Icon name="activity" size={15} className="animate-spin" /> Refreshing calculations…
                </>
              ) : (
                <>
                  <Icon name="beaker" size={15} /> Refresh my calculations
                </>
              )}
            </button>
            <p className="text-xs leading-relaxed text-muted">
              Run the baseline and field examples with the current engine,
              on the testing account. Open the saved results in your
              Calculation checks project.
            </p>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => run("catalog")}
              disabled={running !== null}
              className="btn btn-ghost min-h-10 disabled:opacity-60"
            >
              {running === "catalog" ? (
                <>
                  <Icon name="activity" size={15} className="animate-spin" /> Publishing…
                </>
              ) : (
                <>
                  <Icon name="refresh" size={15} /> Publish reference content
                </>
              )}
            </button>
            <p className="text-xs leading-relaxed text-muted">
              Sync methods, lessons, materials and standards from this deployed
              app version. If a run stops part-way, retrying picks up only the
              batches that failed.
            </p>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={runIngest}
              disabled={running !== null}
              className="btn btn-ghost min-h-10 disabled:opacity-60"
            >
              {running === "ingest" ? (
                <>
                  <Icon name="activity" size={15} className="animate-spin" /> Rebuilding…
                </>
              ) : (
                <>
                  <Icon name="search" size={15} /> Rebuild standards search
                </>
              )}
            </button>
            <p className="text-xs leading-relaxed text-muted">
              Re-index the standards, formulas, lessons and methods so the chat can answer
              questions about them. Needs the standards-search migration applied first.
            </p>
          </div>
        </div>
        <div role="status" aria-live="polite" className="text-sm text-muted">
          {running === "ingest" ? (
            <div className="space-y-2">
              <p className="flex items-center gap-2">
                <Icon name="activity" size={15} className="animate-spin" />
                <span>
                  {progress.title} {fmtElapsed(ingestElapsed)} elapsed
                </span>
              </p>
              <progress
                className="h-2 w-full accent-[var(--accent)]"
                aria-label="Rebuilding standards search"
              />
              <p className="text-xs">
                Chunking and embedding the standards library — this can take
                a minute or two.
              </p>
            </div>
          ) : running ? (
            <div className="space-y-2">
              <p>
                {progress.total
                  ? `${progress.done} / ${progress.total} · `
                  : ""}
                {progress.title}
              </p>
              {progress.total > 0 ? (
                <progress
                  className="h-2 w-full accent-[var(--accent)]"
                  max={progress.total}
                  value={progress.done}
                  aria-label="Update progress"
                />
              ) : null}
            </div>
          ) : (
            summary
          )}
        </div>
        {error ? (
          <p role="alert" className="break-words text-sm text-danger">
            {error}
          </p>
        ) : null}
        {entries.length > 0 ? (
          <details
            open={entries.some((item) => item.error)}
            className="rounded-md border border-border"
          >
            <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
              Update results ({entries.length})
            </summary>
            <ul className="max-h-72 divide-y divide-border overflow-y-auto px-3">
              {entries.map((entry, i) => (
                <li key={i} className="py-2 text-sm">
                  {entry.href ? (
                    <Link
                      href={{ pathname: entry.href }}
                      className="text-accent hover:underline"
                    >
                      {entry.title}
                    </Link>
                  ) : (
                    <p>{entry.title}</p>
                  )}
                  <p className="text-xs text-muted">{entry.detail}</p>
                  {entry.error ? (
                    <p className="mt-1 break-words text-xs text-danger">
                      {entry.error}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </details>
  );
}
