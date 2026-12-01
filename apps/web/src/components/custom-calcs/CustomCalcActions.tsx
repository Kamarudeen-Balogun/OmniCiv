"use client";

import { useState } from "react";
import Link from "next/link";
import { saveAnalysisAction } from "@/app/(app)/analyses/new/actions";
import { deleteCustomCalcAction } from "@/app/(app)/custom-calcs/actions";
import { validateDefinition, type CustomDefinition } from "@/lib/compute/custom-formula";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Icon } from "@/components/ui/Icon";

/**
 * CustomCalcActions — save this run as a project analysis, and delete the
 * calculation. Save re-runs the definition through the engine on the
 * server (saveAnalysisAction's contract): nothing the client asserts about
 * the result is trusted or written. Delete is a ConfirmDialog; deleting a
 * calculation never deletes the analyses already saved from it.
 *
 * When the builder hands it a live definition (getLiveDefinition), the
 * analysis is saved from what is on screen — unsaved edits included — not
 * from the last saved definition. The live definition is validated first,
 * so a half-edited definition cannot be saved as an analysis.
 */
export function CustomCalcActions({
  calcId,
  calcName,
  definition,
  projects,
  getLiveDefinition,
}: {
  calcId: string;
  calcName: string;
  definition: CustomDefinition;
  projects: { slug: string; name: string }[];
  getLiveDefinition?: () => CustomDefinition;
}) {
  const [projectSlug, setProjectSlug] = useState(projects[0]?.slug ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedLink, setSavedLink] = useState<{ slug: string; projectSlug: string } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function saveAsAnalysis() {
    setSaveError(null);
    setSavedLink(null);
    if (!projectSlug) {
      setSaveError("Pick a project to save into — or create one from Projects first.");
      return;
    }
    setSaving(true);
    // Save from the live definition when the builder offers one (unsaved
    // edits included); fall back to the saved definition otherwise.
    const liveDefinition = getLiveDefinition ? getLiveDefinition() : definition;
    const problems = validateDefinition(liveDefinition);
    if (problems.length > 0) {
      setSaving(false);
      setSaveError(`Fix the definition first — ${problems[0]}`);
      return;
    }
    const res = await saveAnalysisAction({
      projectSlug,
      body: { module: "custom.formula", customDefinition: liveDefinition },
    });
    setSaving(false);
    if (!res.ok) {
      setSaveError(res.error);
      return;
    }
    setSavedLink({ slug: res.slug, projectSlug: res.projectSlug });
  }

  async function confirmDelete() {
    setDeleting(true);
    const res = await deleteCustomCalcAction(calcId);
    setDeleting(false);
    if (!res.ok) {
      setDeleteError(res.error);
    }
  }

  return (
    <div className="card space-y-3 p-4">
      <h2 className="font-medium">Use this result</h2>
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          className="input h-10 w-full sm:w-64"
          value={projectSlug}
          onChange={(e) => setProjectSlug(e.target.value)}
          aria-label="Project to save the analysis into"
        >
          {projects.length === 0 && <option value="">No projects yet</option>}
          {projects.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-primary min-h-10 disabled:opacity-60"
          disabled={saving || projects.length === 0}
          onClick={saveAsAnalysis}
        >
          {saving ? "Saving…" : "Save as analysis"}
        </button>
      </div>
      {saveError && (
        <p role="alert" className="text-sm text-danger">
          {saveError}
        </p>
      )}
      {savedLink && (
        <p role="status" className="text-sm">
          Saved.{" "}
          <Link
            className="font-medium text-primary underline"
            href={`/projects/${savedLink.projectSlug}/analyses/${savedLink.slug}`}
          >
            Open the analysis
          </Link>
        </p>
      )}
      <div className="border-t border-subtle pt-3">
        <button
          type="button"
          className="btn btn-ghost h-10 text-danger"
          onClick={() => setDeleteOpen(true)}
        >
          <Icon name="x" size={16} /> Delete this calculation
        </button>
      </div>
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteError(null);
        }}
        onConfirm={confirmDelete}
        title={`Delete "${calcName}"?`}
        description={
          <>
            The definition goes with it. Analyses already saved from it stay in their projects.
          </>
        }
        confirmLabel="Delete calculation"
        busyLabel="Deleting…"
        pending={deleting}
        error={deleteError}
      />
    </div>
  );
}
