"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { validateTemplateName } from "@/lib/input-templates";
import { saveInputTemplateAction } from "@/app/(app)/projects/[id]/analyses/[analysisId]/actions";

/**
 * Template actions on a saved analysis — duplicate its inputs into the
 * wizard, or save them as a named template for the project.
 *
 * Duplicate is a link, not a server copy: re-running identical inputs in the
 * same project would replace this row (persistAnalysis is idempotent on the
 * slug), so the duplicate always opens the wizard prefilled with these
 * inputs, where the user reviews, tweaks or picks another project before
 * the engine runs. The inputs resolve server-side from the analysis id —
 * never trusted from the URL.
 *
 * Only rendered when the analysis's method has a wizard form (wizardMethod
 * resolved from the catalog); methods without a form can't be duplicated or
 * templated, so the actions simply don't appear.
 */
export function AnalysisTemplateActions({
  projectSlug,
  analysisSlug,
  wizardMethod,
}: {
  projectSlug: string;
  analysisSlug: string;
  wizardMethod: string;
}) {
  const toast = useToast();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setError(null);
    start(async () => {
      const res = await saveInputTemplateAction({ projectSlug, analysisSlug, name });
      if (res.ok) {
        setSavedName(name.trim());
        setName("");
        setNaming(false);
        toast.success(`Saved as template “${name.trim()}”`);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={
          `/analyses/new?method=${encodeURIComponent(wizardMethod)}&project=${encodeURIComponent(projectSlug)}&duplicate=${encodeURIComponent(analysisSlug)}` as Route
        }
        className="btn btn-soft h-8 px-3 text-xs"
        title="Open the wizard with these inputs, ready to tweak and re-run"
      >
        <Icon name="copy" size={14} /> Duplicate
      </Link>
      {naming ? (
        <span className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") {
                setNaming(false);
                setError(null);
              }
            }}
            maxLength={80}
            autoFocus
            disabled={pending}
            placeholder="Template name, e.g. Standard beam"
            aria-label="Template name"
            className="h-8 w-56 rounded-md border border-border bg-surface px-2.5 text-xs disabled:opacity-50"
          />
          <button
            type="button"
            onClick={save}
            disabled={pending || validateTemplateName(name) !== null}
            className="btn btn-soft h-8 px-3 text-xs disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save template"}
          </button>
          <button
            type="button"
            onClick={() => {
              setNaming(false);
              setError(null);
            }}
            disabled={pending}
            className="btn btn-ghost h-8 px-3 text-xs disabled:opacity-50"
          >
            Cancel
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setSavedName(null);
            setNaming(true);
          }}
          className="btn btn-soft h-8 px-3 text-xs"
          title="Save these inputs as a named template for this project"
        >
          <Icon name="bookmark" size={14} /> Save as template
        </button>
      )}
      {error ? <span className="text-xs text-danger">{error}</span> : null}
      {savedName && !naming && !error ? (
        <span className="text-xs text-muted">Saved as “{savedName}”.</span>
      ) : null}
    </div>
  );
}
