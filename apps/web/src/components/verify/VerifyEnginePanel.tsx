"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { Math as Tex } from "@/components/compute/Math";
import type { PublishedExampleDisplay } from "@/lib/compute/verify-examples";
import type { ResultCheck } from "@/lib/compute/verify";
import type { WorkedExample } from "@/lib/compute/types";

/**
 * VerifyEnginePanel — the interactive half of /verify. The visitor picks a
 * published worked example, sees its inputs and published headline results,
 * then runs it through the live engine. The verdict compares every headline
 * result (±1e-6, the same tolerance the share-page verification uses):
 * a pass means the engine reproduced its own published example, a fail
 * names exactly which results drifted. The fresh worked calculation is
 * shown in full, so the visitor can follow the derivation by hand.
 *
 * The run goes through POST /api/verify, which only accepts a module key —
 * the inputs are the published ones, looked up server-side. Nothing the
 * visitor types is computed.
 */

type VerificationResult = {
  moduleKey: string;
  title: string;
  verdict: "pass" | "fail";
  checks: ResultCheck[];
  publishedInputHash: string;
  freshInputHash: string;
  inputHashMatch: boolean;
  moduleVersion: string;
  engineVersion: string;
  example: WorkedExample;
};

function formatValue(value: number): string {
  return Number(value).toLocaleString("en-US", { maximumFractionDigits: 4 });
}

export function VerifyEnginePanel({
  examples,
}: {
  examples: PublishedExampleDisplay[];
}) {
  const [selectedKey, setSelectedKey] = useState(examples[0]?.key ?? "");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected = useMemo(
    () => examples.find((e) => e.key === selectedKey) ?? examples[0],
    [examples, selectedKey],
  );
  const departments = useMemo(() => {
    const order: string[] = [];
    for (const e of examples) if (!order.includes(e.department)) order.push(e.department);
    return order;
  }, [examples]);

  async function runVerification() {
    if (!selected || running) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ moduleKey: selected.key }),
      });
      const body = (await res.json()) as VerificationResult & { error?: string };
      if (!res.ok) {
        setError(body.error ?? "The verification could not run. Try again.");
        return;
      }
      setResult(body);
    } catch {
      setError("The verification request failed. Check your connection and try again.");
    } finally {
      setRunning(false);
    }
  }

  if (!selected) return null;
  const passed = result?.checks.filter((c) => c.match).length ?? 0;
  const total = result?.checks.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Picker — a native select: the most phone-friendly control for 31
          examples, grouped by department. */}
      <div>
        <label htmlFor="verify-example" className="mb-1.5 block text-sm font-medium">
          Worked example
        </label>
        <select
          id="verify-example"
          value={selected.key}
          onChange={(e) => {
            setSelectedKey(e.target.value);
            setResult(null);
            setError(null);
          }}
          className="input min-h-11 w-full"
        >
          {departments.map((dept) => (
            <optgroup key={dept} label={dept}>
              {examples
                .filter((e) => e.department === dept)
                .map((e) => (
                  <option key={e.key} value={e.key}>
                    {e.title} ({e.moduleKey})
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* The published example — what the engine has to reproduce. */}
      <section aria-label="Published example" className="card">
        <div className="border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-[0.95rem] font-semibold">{selected.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{selected.summary}</p>
          <p className="mt-2 flex flex-wrap gap-2 text-xs text-faint">
            <span className="chip chip-neutral mono">{selected.moduleKey}</span>
            <span className="chip chip-neutral">v{selected.moduleVersion}</span>
            <span className="chip chip-neutral">{selected.standard}</span>
          </p>
        </div>
        <div className="space-y-4 px-4 py-4 sm:px-5">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-faint">Inputs</h3>
            <dl className="mt-2 space-y-1.5">
              {selected.inputs.map((input) => (
                <div key={input.label} className="flex flex-wrap gap-x-3 text-sm">
                  <dt className="text-muted">{input.label}</dt>
                  <dd className="font-medium">{input.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-faint">
              Published results
            </h3>
            <div className="mt-2 grid gap-px bg-border sm:grid-cols-2">
              {selected.results.map((r) => (
                <div key={r.key} className="min-w-0 bg-surface px-3 py-3">
                  <p className="truncate text-xs text-muted">
                    <Tex>{r.symbol}</Tex> · {r.label}
                  </p>
                  <p className="mt-0.5 font-semibold">
                    {formatValue(r.value)} {r.unit}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Run. */}
      <div>
        <button
          type="button"
          onClick={runVerification}
          disabled={running}
          aria-busy={running}
          className="btn btn-primary min-h-11 disabled:opacity-60"
        >
          <Icon name="refresh" size={15} className={running ? "animate-spin" : undefined} />
          {running ? "Verifying…" : "Run verification"}
        </button>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Re-runs the published inputs through the live engine and compares every headline
          result. The engine sleeps when idle, so the first run of a session can take up to a
          minute to wake.
        </p>
      </div>

      {/* Engine unreachable / failed run — an honest error, never a
          substituted example. */}
      {error && (
        <div role="alert" className="card border-danger bg-danger/5 px-4 py-3 text-sm">
          <p className="font-medium text-danger">Verification could not run</p>
          <p className="mt-1 leading-relaxed text-muted">{error}</p>
        </div>
      )}

      {/* Verdict. */}
      {result && (
        <section aria-label="Verification result" className="space-y-4">
          <div
            role="status"
            className={`card px-4 py-4 sm:px-5 ${
              result.verdict === "pass" ? "border-success bg-success/5" : "border-danger bg-danger/5"
            }`}
          >
            <p className="flex items-center gap-2 font-semibold">
              <Icon
                name={result.verdict === "pass" ? "shield" : "alert-triangle"}
                size={17}
                className={result.verdict === "pass" ? "text-success" : "text-danger"}
              />
              {result.verdict === "pass"
                ? `All ${total} results match — the live engine reproduced the published example.`
                : `${total - passed} of ${total} results differ — the live engine did not reproduce the published example.`}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Module v{result.moduleVersion} · engine v{result.engineVersion} ·{" "}
              {result.inputHashMatch
                ? "input hash matches the published hash"
                : "input hash differs from the published hash — the inputs sent were not the published ones; report this"}
            </p>
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-faint">
                  <th scope="col" className="px-4 py-2.5 font-medium">Result</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Published</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Fresh run</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Match</th>
                </tr>
              </thead>
              <tbody>
                {result.checks.map((c) => (
                  <tr key={c.key} className="border-b border-border last:border-0">
                    <td className="px-4 py-2.5">
                      <Tex>{c.symbol}</Tex> · {c.label}
                    </td>
                    <td className="px-4 py-2.5 font-medium">
                      {c.stored === null ? "—" : `${formatValue(c.stored)} ${c.unit}`}
                    </td>
                    <td className="px-4 py-2.5 font-medium">
                      {c.fresh === null ? "—" : `${formatValue(c.fresh)} ${c.unit}`}
                    </td>
                    <td className="px-4 py-2.5">
                      {c.match ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <Icon name="check" size={14} /> Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-danger">
                          <Icon name="alert-triangle" size={14} /> No
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* The fresh worked calculation, in full — follow it by hand. */}
          <VerifiablePanel example={result.example} collapsible />
        </section>
      )}

      <p className="text-sm leading-relaxed text-muted">
        Verification checks arithmetic and method application — it is not a substitute for
        professional engineering judgment, code interpretation for your jurisdiction, peer
        review, or a stamped design.{" "}
        <Link href="/docs/how-verification-works" className="font-medium text-primary underline">
          How verification works
        </Link>{" "}
        ·{" "}
        <Link href="/analyses/new" className="font-medium text-primary underline">
          Run your own inputs
        </Link>
      </p>
    </div>
  );
}
