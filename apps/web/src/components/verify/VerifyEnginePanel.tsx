"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { Math as Tex } from "@/components/compute/Math";
import type { PublishedExampleDisplay } from "@/lib/compute/verify-examples";
import { valuesAgree, type ResultCheck } from "@/lib/compute/verify";
import { convertUnit } from "@/lib/compute/unit-convert";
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
 * Beside it sits "Paste your result": the same example, the same engine
 * run — but the comparison is against values the visitor pastes or types
 * (their own answers to the example's inputs) instead of the published
 * values. The verdict wording, the per-result table and the worked
 * calculation are the same; only the "Published" column becomes
 * "Your answer".
 *
 * The run goes through POST /api/verify, which only accepts a module key —
 * the inputs are the published ones, looked up server-side. Nothing the
 * visitor types is computed or used as an input: pasted values are only
 * compared with the fresh engine results.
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

/* --- Paste-your-result parsing -----------------------------------------
 * A pasted block is matched against the selected example's headline
 * results only — never against invented quantities. A line may label its
 * value ("Left reaction = 60 kN", "R_A: 60", "M_max 160 kN·m") or carry a
 * bare number, in which case bare numbers are taken in the published
 * order. Every failure is a plain-language message naming the line or the
 * result, never a code or a stack trace. */

const NUMBER_RE =
  /-?\d+(?:,\d{3})*(?:\.\d+)?(?:[eE][+-]?\d+)?|-?\.\d+(?:[eE][+-]?\d+)?/g;

/** One number on a line, with the unit written after it, if any
 *  ("60 kN" → { value: 60, unit: "kN" }; "60" → { value: 60, unit: null }).
 *  Thousand separators ("1,495") stay one number; a comma followed by a
 *  space ("60, 60") is two. */
type PastedNumber = { value: number; unit: string | null };
function extractNumbers(line: string): PastedNumber[] {
  const out: PastedNumber[] = [];
  const matches = [...line.matchAll(NUMBER_RE)];
  for (let i = 0; i < matches.length; i += 1) {
    const m = matches[i];
    const value = Number(m[0].replace(/,/g, ""));
    if (!Number.isFinite(value)) continue;
    // The unit is the token right after this number, up to the next
    // number, a comma, or the end of the line — "kN" in "60 kN",
    // "kN·m" in "160 kN·m", "kN/m" in "10 kN/m".
    const after = line.slice((m.index ?? 0) + m[0].length, matches[i + 1]?.index ?? line.length);
    const unitMatch = after.match(/^\s*[=:\-–]?\s*([A-Za-zµ]+(?:[·*/^]?[A-Za-z0-9²³]+)*)/);
    out.push({ value, unit: unitMatch?.[1] ?? null });
  }
  return out;
}

/** A pasted number expressed in its result's unit — "60000 N" for a kN
 *  result becomes 60. An unknown or foreign-dimension unit is left as-is
 *  (assumed already in the result's unit) rather than converted wrongly. */
function inResultUnit(n: PastedNumber, resultUnit: string): number {
  if (!n.unit || !resultUnit) return n.value;
  return convertUnit(n.value, n.unit, resultUnit) ?? n.value;
}

/** Letters and digits only, so "R_A", "R A" and "ra" all match each other. */
function squash(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Where in the line this result is named (by label, symbol or engine key),
 *  or -1 when it is not named. The earliest match wins, so "R_A = 60,
 *  R_B = 60" assigns its two numbers in the order the names appear. */
function matchIndex(
  line: string,
  result: PublishedExampleDisplay["results"][number],
): number {
  const squashed = squash(line);
  let best = -1;
  for (const name of [result.label, result.symbol, result.key]) {
    const needle = squash(name);
    if (needle.length < 2) continue;
    const at = squashed.indexOf(needle);
    if (at >= 0 && (best < 0 || at < best)) best = at;
  }
  return best;
}

type PasteParse = { values: Map<string, number> } | { error: string };

function parsePastedResults(
  text: string,
  results: PublishedExampleDisplay["results"],
): PasteParse {
  const first = results[0];
  const hint = first
    ? `Write each result on its own line, for example “${first.label} = <your value> ${first.unit}”.`
    : "Write each result on its own line.";
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return { error: `Paste your results first. ${hint}` };

  const values = new Map<string, number>();
  const bareNumbers: PastedNumber[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const shown = line.length > 60 ? `${line.slice(0, 60)}…` : line;
    const numbers = extractNumbers(line);
    if (numbers.length === 0) {
      return {
        error: `Line ${i + 1} (“${shown}”) has no number I can read. ${hint}`,
      };
    }
    const matched = results
      .map((r) => ({ result: r, at: matchIndex(line, r) }))
      .filter((m) => m.at >= 0)
      .sort((a, b) => a.at - b.at);
    if (matched.length === 0) {
      bareNumbers.push(...numbers);
      continue;
    }
    if (numbers.length < matched.length) {
      return {
        error: `Line ${i + 1} (“${shown}”) names ${matched.length} results but only has ${numbers.length} value${numbers.length === 1 ? "" : "s"}. Give each named result its own value.`,
      };
    }
    if (numbers.length > matched.length) {
      return {
        error: `Line ${i + 1} (“${shown}”) has more numbers than the results it names. Put one value per line, or label each value with its result name.`,
      };
    }
    for (let j = 0; j < matched.length; j += 1) {
      const { result } = matched[j];
      if (values.has(result.key)) {
        return {
          error: `“${result.label}” appears more than once. Give each result once.`,
        };
      }
      // Values with units are converted into the result's unit here —
      // "60000 N" for a kN result counts as 60.
      values.set(result.key, inResultUnit(numbers[j], result.unit));
    }
  }

  const missing = results.filter((r) => !values.has(r.key));
  if (bareNumbers.length > missing.length) {
    return {
      error: `You pasted ${values.size + bareNumbers.length} values but this example has ${results.length} results. Paste one value for each result — no more, no fewer.`,
    };
  }
  missing.forEach((r, i) => {
    if (i < bareNumbers.length) values.set(r.key, inResultUnit(bareNumbers[i], r.unit));
  });
  const stillMissing = results.filter((r) => !values.has(r.key));
  if (stillMissing.length > 0) {
    const names = stillMissing.map((r) => `“${r.label}”`).join(", ");
    return {
      error: `I couldn't find a value for ${names}. Paste one value for each of the ${results.length} results listed under the box.`,
    };
  }
  return { values };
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
  const [mode, setMode] = useState<"worked" | "pasted">("worked");
  const [pastedText, setPastedText] = useState("");
  const [pastedChecks, setPastedChecks] = useState<ResultCheck[] | null>(null);
  const [pasteError, setPasteError] = useState<string | null>(null);

  const selected = useMemo(
    () => examples.find((e) => e.key === selectedKey) ?? examples[0],
    [examples, selectedKey],
  );
  const departments = useMemo(() => {
    const order: string[] = [];
    for (const e of examples) if (!order.includes(e.department)) order.push(e.department);
    return order;
  }, [examples]);

  /** The one engine run both modes share: re-run the published inputs
   *  through POST /api/verify and store the fresh comparison. */
  async function fetchVerification(): Promise<VerificationResult | null> {
    if (!selected || running) return null;
    setRunning(true);
    setError(null);
    setResult(null);
    setPastedChecks(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ moduleKey: selected.key }),
      });
      const body = (await res.json()) as VerificationResult & { error?: string };
      if (!res.ok) {
        setError(body.error ?? "The verification could not run. Try again.");
        return null;
      }
      setResult(body);
      return body;
    } catch {
      setError("The verification request failed. Check your connection and try again.");
      return null;
    } finally {
      setRunning(false);
    }
  }

  async function runVerification() {
    await fetchVerification();
  }

  /** Paste mode: parse first (a bad paste never reaches the engine), then
   *  run the same engine call and compare the pasted values with the fresh
   *  results, with the same ±1e-6 tolerance as the worked-example check. */
  async function runPasteCheck() {
    if (!selected || running) return;
    const parsed = parsePastedResults(pastedText, selected.results);
    if ("error" in parsed) {
      setPasteError(parsed.error);
      setResult(null);
      setPastedChecks(null);
      return;
    }
    setPasteError(null);
    const fresh = await fetchVerification();
    if (!fresh) return;
    setPastedChecks(
      fresh.checks.map((c) => {
        const mine = parsed.values.get(c.key) ?? null;
        return {
          ...c,
          stored: mine,
          match:
            mine !== null && c.fresh !== null && valuesAgree(mine, c.fresh),
        };
      }),
    );
  }

  function switchMode(next: "worked" | "pasted") {
    setMode(next);
    setResult(null);
    setPastedChecks(null);
    setError(null);
    setPasteError(null);
  }

  function selectExample(key: string) {
    setSelectedKey(key);
    setResult(null);
    setPastedChecks(null);
    setError(null);
    // Pasted values belong to the previous example's quantities.
    setPastedText("");
    setPasteError(null);
  }

  if (!selected) return null;
  // The verdict table shows the worked-example comparison, or — in paste
  // mode — the pasted values against the same fresh engine run.
  const displayChecks =
    mode === "pasted" ? pastedChecks : (result?.checks ?? null);
  const passed = displayChecks?.filter((c) => c.match).length ?? 0;
  const total = displayChecks?.length ?? 0;
  const displayPass =
    displayChecks !== null && total > 0 && displayChecks.every((c) => c.match);

  return (
    <div className="space-y-6">
      {/* Mode — the worked example and the paste-your-result check sit
          beside each other; the picker and the published example below
          serve both. */}
      <div role="group" aria-label="Verification mode" className="grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={mode === "worked"}
          onClick={() => switchMode("worked")}
          className={`btn min-h-11 ${mode === "worked" ? "btn-primary" : "btn-ghost"}`}
        >
          Worked example
        </button>
        <button
          type="button"
          aria-pressed={mode === "pasted"}
          onClick={() => switchMode("pasted")}
          className={`btn min-h-11 ${mode === "pasted" ? "btn-primary" : "btn-ghost"}`}
        >
          Paste your result
        </button>
      </div>

      {/* Picker — a native select: the most phone-friendly control for 37
          examples, grouped by department. */}
      <div>
        <label htmlFor="verify-example" className="mb-1.5 block text-sm font-medium">
          Worked example
        </label>
        <select
          id="verify-example"
          value={selected.key}
          onChange={(e) => selectExample(e.target.value)}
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
              {mode === "pasted" ? "Results to check" : "Published results"}
            </h3>
            {mode === "pasted" ? (
              <p className="mt-1 text-sm text-muted">
                Answers hidden while you check your own — run the check below to compare.
              </p>
            ) : null}
            {/* An odd result count in a 2-column grid leaves the last slot
                empty — and the gap-px + bg-border trick paints that empty
                slot as a grey box. The last result spans the full row
                instead, so no empty cell ever renders (same fix as
                VerifiablePanel's headline grid). */}
            <div className="mt-2 grid gap-px bg-border sm:grid-cols-2">
              {selected.results.map((r, i) => (
                <div
                  key={r.key}
                  className={`min-w-0 bg-surface px-3 py-3${selected.results.length % 2 === 1 && i === selected.results.length - 1 ? " sm:col-span-2" : ""}`}
                >
                  <p className="truncate text-xs text-muted">
                    <Tex>{r.symbol}</Tex> · {r.label}
                  </p>
                  <p className="mt-0.5 font-semibold">
                    {mode === "pasted" ? (
                      <span className="text-muted">Hidden — check your own answer</span>
                    ) : (
                      <>
                        {formatValue(r.value)} {r.unit}
                      </>
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Run — worked mode re-runs the published example; paste mode
          checks the visitor's own answers to the same inputs. */}
      {mode === "worked" ? (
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
      ) : (
        <section aria-label="Paste your results" className="card px-4 py-4 sm:px-5">
          <h2 className="text-[0.95rem] font-semibold">Paste your result</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Worked the example above yourself? Paste your answers and the live engine checks
            them — the same run, the same comparison. Your values are only compared with the
            engine&apos;s fresh results; they are never used as inputs.
          </p>
          <div className="mt-4">
            <label htmlFor="verify-paste" className="mb-1.5 block text-sm font-medium">
              Your results
            </label>
            <textarea
              id="verify-paste"
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={Math.min(Math.max(selected.results.length + 1, 3), 8)}
              placeholder={selected.results
                .map((r) => `${r.label} = <your value> ${r.unit}`)
                .join("\n")}
              className="input min-h-28 w-full"
            />
            <p className="mt-2 text-xs leading-relaxed text-muted">
              One value per line, in this order:{" "}
              {selected.results.map((r) => `${r.label} (${r.unit})`).join(", ")} — or label
              each line, for example “{selected.results[0]?.label} = &lt;your value&gt;{" "}
              {selected.results[0]?.unit}”. Units are accepted and converted: “60 kN” and
              “60000 N” count as the same answer.
            </p>
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={runPasteCheck}
              disabled={running}
              aria-busy={running}
              className="btn btn-primary min-h-11 w-full disabled:opacity-60 sm:w-auto"
            >
              <Icon name="refresh" size={15} className={running ? "animate-spin" : undefined} />
              {running ? "Checking…" : "Check my results"}
            </button>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Runs the published inputs through the live engine and compares every headline
              result with your values. The engine sleeps when idle, so the first run of a
              session can take up to a minute to wake.
            </p>
          </div>
          {/* Unreadable paste — a plain-language error naming the line or
              the result, never a code or a stack trace. The check does not
              run until the paste reads cleanly. */}
          {pasteError && (
            <div role="alert" className="card mt-4 border-danger bg-danger/5 px-4 py-3 text-sm">
              <p className="font-medium text-danger">I couldn&apos;t read your results</p>
              <p className="mt-1 leading-relaxed text-muted">{pasteError}</p>
            </div>
          )}
        </section>
      )}

      {/* Engine unreachable / failed run — an honest error, never a
          substituted example. */}
      {error && (
        <div role="alert" className="card border-danger bg-danger/5 px-4 py-3 text-sm">
          <p className="font-medium text-danger">Verification could not run</p>
          <p className="mt-1 leading-relaxed text-muted">{error}</p>
        </div>
      )}

      {/* Verdict — the same card in both modes; in paste mode the verdict
          is about the visitor's answers, not the published values. */}
      {result && displayChecks && (
        <section aria-label="Verification result" className="space-y-4">
          <div
            role="status"
            className={`card px-4 py-4 sm:px-5 ${
              displayPass ? "border-success bg-success/5" : "border-danger bg-danger/5"
            }`}
          >
            <p className="flex items-center gap-2 font-semibold">
              <Icon
                name={displayPass ? "shield" : "alert-triangle"}
                size={17}
                className={displayPass ? "text-success" : "text-danger"}
              />
              {displayPass
                ? mode === "pasted"
                  ? `All ${total} results match — your answers agree with the live engine.`
                  : `All ${total} results match — the live engine reproduced the published example.`
                : mode === "pasted"
                  ? `${total - passed} of ${total} results differ — your answers do not match the live engine. Check the worked calculation below to see where they part.`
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
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    {mode === "pasted" ? "Your answer" : "Published"}
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Fresh run</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Match</th>
                </tr>
              </thead>
              <tbody>
                {displayChecks.map((c) => (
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
