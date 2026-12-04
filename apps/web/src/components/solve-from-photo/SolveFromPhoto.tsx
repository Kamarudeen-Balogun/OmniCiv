"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { PhotoPicker } from "@/components/solve-from-photo/PhotoPicker";
import type { WorkedExample } from "@/lib/compute/types";
import type { UnitPreferences } from "@/lib/units";
import type { ComputeBody, ComputeUnavailable } from "@/lib/compute/run";
import { saveAnalysisAction, saveAnalysisToNewProjectAction } from "@/app/(app)/analyses/new/actions";
import {
  PHOTO_METHODS,
  photoMethod,
  photoStandard,
  valuesFromExtraction,
  missingRequired,
  missingText,
  type PhotoMethodSpec,
} from "@/lib/solve-from-photo/methods";
import type { Extraction, RoutedPhotoMethod } from "@/lib/orchestrator/extract";

/**
 * Solve from a photo — upload → extract → CONFIRM → solve → (optionally) save.
 *
 * The photo is read by a vision model (Gemini first, Z.ai vision as the
 * fallback) through the orchestrator, and the model EXTRACTS ONLY: which
 * calculation the question is, the parameters with values + units, the
 * conditions the question states, and what is unclear or missing. It never
 * computes and never invents a value.
 *
 * The confirmation step is mandatory: the extracted method and parameters
 * are shown for review and editing, every number labelled "read from the
 * image — please check", and nothing is solved until the user presses
 * Solve. The solve runs the confirmed inputs through the engine on the
 * normal wizard path (same /api/compute route, same worked steps and
 * diagrams). The photo itself is never stored — only the confirmed
 * parameters are saved, as a normal analysis, if the user saves.
 *
 * Failure modes, all plain: unreadable photo, no recognisable method, or
 * a missing critical parameter — the user is told what is missing and
 * asked for a clearer photo or the value itself. A value is never guessed.
 */
type Stage = "upload" | "extracting" | "confirm" | "solving" | "solved";

export function SolveFromPhoto({
  projects,
  unitPreferences = null,
}: {
  projects: { slug: string; name: string }[];
  /** The viewer's unit preferences — the solved result is re-expressed in
   *  them (display only; the worked calculation keeps engine units). */
  unitPreferences?: UnitPreferences | null;
}) {
  const [stage, setStage] = useState<Stage>("upload");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState("");
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const [extractedBy, setExtractedBy] = useState<{ provider: string; model: string | null } | null>(null);
  /** A live-catalog method the photo routed to but the chat has no
   *  bulk-form spec for — the confirm step offers its wizard link
   *  instead of a form it cannot build. */
  const [routedMethod, setRoutedMethod] = useState<RoutedPhotoMethod | null>(null);

  const [spec, setSpec] = useState<PhotoMethodSpec | null>(null);
  const [values, setValues] = useState<Record<string, number | string>>({});
  const [extraAssumptions, setExtraAssumptions] = useState<string[]>([]);
  const [newAssumption, setNewAssumption] = useState("");

  const [result, setResult] = useState<WorkedExample | null>(null);
  const [solveError, setSolveError] = useState<ComputeUnavailable | null>(null);
  const [saveState, setSaveState] = useState<
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "saved"; projectSlug: string; analysisSlug: string }
    | { kind: "error"; message: string }
  >({ kind: "idle" });
  // Synchronous double-submit guard: the Save button's
  // disabled={saveState.kind === "saving"} only takes effect after a
  // re-render, so two clicks in the same tick could both fire save().
  // The ref flips synchronously, so the second click returns before any
  // work starts (ChatThread's sendingRef pattern).
  const savingRef = useRef(false);
  const [saveProject, setSaveProject] = useState(projects[0]?.slug ?? "");
  const [newProjectName, setNewProjectName] = useState("");

  const missing = spec ? missingRequired(spec, values) : [];
  const neededText = spec ? missingText(spec, values) : null;
  const extra = spec?.extraCheck?.(values) ?? null;
  const canSolve = spec !== null && missing.length === 0 && extra === null;

  // The photo arrives already downscaled from the shared PhotoPicker
  // (camera or gallery — the user's choice, never forced).
  const onPhoto = (dataUrl: string, name: string) => {
    setExtractError(null);
    setPhotoName(name);
    setPhotoUrl(dataUrl);
  };

  const extract = async () => {
    if (!photoUrl) return;
    setStage("extracting");
    setExtractError(null);
    try {
      const res = await fetch("/api/solve-from-photo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: photoUrl }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        extraction?: Extraction;
        provider?: string;
        model?: string | null;
        route_only?: boolean;
        routed_method?: RoutedPhotoMethod | null;
        error?: string;
      };
      if (!res.ok || !data.extraction) {
        throw new Error(data.error ?? "The photo couldn't be read.");
      }
      setExtraction(data.extraction);
      setExtractedBy({ provider: data.provider ?? "unknown", model: data.model ?? null });
      setRoutedMethod(data.route_only && data.routed_method ? data.routed_method : null);
      const found = photoMethod(data.extraction.methodKey);
      setSpec(found);
      if (found) {
        setValues(valuesFromExtraction(found, data.extraction.parameters));
      } else {
        setValues({});
      }
      setStage("confirm");
    } catch (e) {
      setExtractError(e instanceof Error ? e.message : "The photo couldn't be read.");
      setStage("upload");
    }
  };

  const changeMethod = (key: string) => {
    const next = photoMethod(key);
    setSpec(next);
    if (next) {
      // Keep any values the user already typed that share a name; the rest
      // start from the spec's defaults.
      const fresh = valuesFromExtraction(next, extraction?.parameters ?? []);
      setValues((old) => {
        const merged = { ...fresh };
        for (const p of next.params) {
          if (old[p.name] !== undefined && old[p.name] !== "") merged[p.name] = old[p.name];
        }
        return merged;
      });
    }
  };

  const setValue = (name: string, raw: string) => {
    const n = Number(raw);
    setValues((v) => ({ ...v, [name]: raw.trim() === "" ? "" : Number.isFinite(n) ? n : v[name] }));
  };

  const solve = async () => {
    if (!spec || !canSolve) return;
    const body = spec.buildBody(values, photoStandard(spec));
    if (!body) {
      setSolveError({
        reason: "insufficient-inputs",
        message: "Those inputs don't form a complete calculation — check the missing values above.",
      });
      return;
    }
    setStage("solving");
    setSolveError(null);
    setResult(null);
    try {
      const res = await fetch("/api/compute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`compute route ${res.status}`);
      const data = await res.json();
      if (data.source === "engine" && data.example) {
        setResult(data.example as WorkedExample);
        setStage("solved");
      } else {
        setSolveError(
          (data.unavailable as ComputeUnavailable | null) ?? {
            reason: "unreachable",
            message: "The compute engine couldn't be reached, so these inputs weren't calculated.",
          },
        );
        setStage("confirm");
      }
    } catch {
      setSolveError({
        reason: "unreachable",
        message: "Couldn't reach OmniCiv to run this calculation. Check your connection and try again.",
      });
      setStage("confirm");
    }
  };

  const save = async () => {
    if (!spec || !result) return;
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      const body: ComputeBody | null = spec.buildBody(values, photoStandard(spec));
      if (!body) return;
      setSaveState({ kind: "saving" });
      const res =
        projects.length > 0
          ? await saveAnalysisAction({ projectSlug: saveProject, body })
          : await saveAnalysisToNewProjectAction({ name: newProjectName.trim(), body });
      if (res.ok) {
        setSaveState({ kind: "saved", projectSlug: res.projectSlug, analysisSlug: res.slug });
      } else {
        setSaveState({ kind: "error", message: res.error });
      }
    } finally {
      savingRef.current = false;
    }
  };

  const assumptions = [...(extraction?.assumptions ?? []), ...extraAssumptions];

  return (
    <div className="space-y-5">
      {/* Step 1 — the photo */}
      <section className="card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">1 · The photo</h2>
        <p className="mt-1 text-sm text-muted">
          Snap the question on your phone, or upload a screenshot. The photo is read for
          extraction only — it is never stored.
        </p>
        <div className="mt-3">
          <PhotoPicker
            onPhoto={onPhoto}
            onError={setExtractError}
            disabled={stage === "extracting"}
            photoChosen={!!photoUrl}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {photoUrl ? (
            <button type="button" onClick={extract} disabled={stage === "extracting"} className="btn btn-soft h-11 disabled:opacity-40">
              <Icon name="activity" size={16} className={stage === "extracting" ? "animate-spin" : ""} />
              {stage === "extracting" ? "Reading the photo…" : "Read this photo"}
            </button>
          ) : null}
        </div>
        {photoUrl ? (
          <div className="mt-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl} alt={photoName || "Question photo"} className="max-h-80 w-auto max-w-full rounded-lg border border-border" />
            <p className="mt-1 text-xs text-faint">{photoName}</p>
          </div>
        ) : null}
        {stage === "extracting" ? (
          <p className="mt-3 text-sm text-muted">
            Reading the question… the vision model extracts the method and the numbers; nothing is
            solved yet.
          </p>
        ) : null}
        {extractError ? <p className="mt-3 text-sm text-danger">{extractError}</p> : null}
      </section>

      {/* Step 2 — confirm (mandatory) */}
      {stage !== "upload" && stage !== "extracting" && extraction ? (
        <section className="card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">2 · Check what was read — then solve</h2>
          <p className="mt-1 text-sm text-muted">
            Every number below was read from the image — please check it. Nothing is solved from an
            unconfirmed extraction: edit anything wrong, fill in anything missing, then press Solve.
          </p>

          {extractedBy ? (
            <p className="mt-2 text-xs text-faint">
              Read by {extractedBy.provider}
              {extractedBy.model ? ` (${extractedBy.model})` : ""} — extraction only, it did no
              calculating.
            </p>
          ) : null}

          {!spec && routedMethod ? (
            <div className="mt-3 rounded-lg border border-border bg-surface-2 p-4">
              <p className="text-sm font-medium">
                This looks like a {routedMethod.name}.
              </p>
              <p className="mt-1 text-sm text-muted">
                The chat has no form for this one yet — it opens in the wizard.
              </p>
              {routedMethod.href ? (
                <div className="mt-3">
                  <Link href={routedMethod.href as Route} className="btn btn-primary h-10">
                    Open in the wizard <Icon name="arrow-right" size={16} />
                  </Link>
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted">
                  Open it from Methods — the chat has no form for it yet.
                </p>
              )}
            </div>
          ) : !spec ? (
            <div className="mt-3 rounded-lg border border-warning bg-warning-soft/50 p-4">
              <p className="text-sm font-medium">No recognisable method in this photo</p>
              <p className="mt-1 text-sm text-muted">
                The photo could not be matched to a calculation OmniCiv can run. Try a clearer
                photo — the whole question, straight on, well lit — or pick a method below and
                fill the numbers in yourself.
              </p>
              {extraction.unclear.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                  {extraction.unclear.map((u, i) => (
                    <li key={i}>{u}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <label className="mt-4 block">
            <span className="text-xs font-medium text-muted">Calculation</span>
            <select
              value={spec?.key ?? ""}
              onChange={(e) => changeMethod(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            >
              <option value="" disabled>
                Pick the calculation…
              </option>
              {PHOTO_METHODS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name} — {m.blurb}
                </option>
              ))}
            </select>
          </label>

          {spec ? (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {spec.params.map((p) => (
                  <label key={p.name} className="block">
                    <span className="text-xs font-medium text-muted">
                      {p.label} <span className="text-faint">({p.unit || "no unit"})</span>
                      {p.required ? <span className="text-danger"> *</span> : null}
                    </span>
                    {p.kind === "text" ? (
                      <select
                        value={String(values[p.name] ?? "")}
                        onChange={(e) => setValues((v) => ({ ...v, [p.name]: e.target.value }))}
                        className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                      >
                        {(p.options ?? []).map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        value={values[p.name] ?? ""}
                        onChange={(e) => setValue(p.name, e.target.value)}
                        className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                      />
                    )}
                    {p.hint ? <span className="mt-0.5 block text-xs text-faint">{p.hint}</span> : null}
                  </label>
                ))}
              </div>

              {extraction.unclear.length > 0 ? (
                <div className="mt-4">
                  <p className="text-xs font-medium text-muted">Hard to read in the photo</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                    {extraction.unclear.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {extraction.missing.length > 0 ? (
                <div className="mt-4 rounded-lg border border-warning bg-warning-soft/50 p-3">
                  <p className="text-sm font-medium">Missing from the question</p>
                  <p className="mt-1 text-sm text-muted">
                    The photo does not give: {extraction.missing.join(", ")}. Fill the value in
                    above, or take a photo that shows it — it was not guessed.
                  </p>
                </div>
              ) : null}

              <div className="mt-4">
                <p className="text-xs font-medium text-muted">
                  Assumptions stated in the question
                </p>
                {assumptions.length > 0 ? (
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                    {assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm text-muted">None stated in the question.</p>
                )}
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newAssumption}
                    onChange={(e) => setNewAssumption(e.target.value)}
                    placeholder="Add an assumption of your own, e.g. 'pin + roller supports'"
                    className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    className="btn btn-ghost h-10 shrink-0"
                    disabled={!newAssumption.trim()}
                    onClick={() => {
                      setExtraAssumptions((a) => [...a, newAssumption.trim()]);
                      setNewAssumption("");
                    }}
                  >
                    Add
                  </button>
                </div>
                <p className="mt-1 text-xs text-faint">
                  Assumptions travel with the answer — they are listed under the result so a
                  reader can see what was taken as given.
                </p>
              </div>

              {neededText ? (
                <p className="mt-4 text-sm text-danger">
                  Still needed before solving: {neededText}.
                </p>
              ) : null}
              {extra ? <p className="mt-4 text-sm text-danger">{extra}</p> : null}
              {solveError ? <p className="mt-4 text-sm text-danger">{solveError.message}</p> : null}

              <button
                type="button"
                onClick={solve}
                disabled={!canSolve || stage === "solving"}
                className="btn btn-primary mt-4 h-11 w-full disabled:opacity-40 sm:w-auto"
              >
                <Icon name="activity" size={16} className={stage === "solving" ? "animate-spin" : ""} />
                {stage === "solving" ? "Solving…" : "Solve these inputs"}
              </button>
            </>
          ) : null}
        </section>
      ) : null}

      {/* Step 3 — the solved result */}
      {stage === "solved" && result ? (
        <section className="space-y-4">
          <Chip variant="verified" icon="cpu">
            Solved by the Python engine from your confirmed inputs
          </Chip>
          <VerifiablePanel example={result} unitPreferences={unitPreferences} />
          {assumptions.length > 0 ? (
            <div className="card p-4">
              <p className="text-sm font-medium">Assumptions in this answer</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                {assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-faint">
                These were stated in the question or added by you — the engine did not invent them.
              </p>
            </div>
          ) : null}

          <div className="card p-4">
            <p className="text-sm font-medium">Save this analysis?</p>
            <p className="mt-1 text-sm text-muted">
              Only the confirmed parameters are saved, as a normal analysis. The photo is not saved.
            </p>
            {saveState.kind === "saved" ? (
              <p className="mt-3 text-sm">
                Saved.{" "}
                <Link
                  href={`/projects/${saveState.projectSlug}/analyses/${saveState.analysisSlug}`}
                  className="font-medium text-primary underline"
                >
                  Open the saved analysis
                </Link>
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                {projects.length > 0 ? (
                  <select
                    value={saveProject}
                    onChange={(e) => setSaveProject(e.target.value)}
                    className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  >
                    {projects.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="New project name"
                    className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  />
                )}
                <button
                  type="button"
                  onClick={save}
                  disabled={saveState.kind === "saving" || (projects.length === 0 && !newProjectName.trim())}
                  className="btn btn-primary h-10 disabled:opacity-40"
                >
                  {saveState.kind === "saving" ? "Saving…" : "Save analysis"}
                </button>
              </div>
            )}
            {saveState.kind === "error" ? (
              <p className="mt-2 text-sm text-danger">{saveState.message}</p>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
