"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { DOMAINS } from "@/lib/data/methods";
import {
  BLANK_TEMPLATE_KEY,
  PROJECT_TEMPLATES,
  getProjectTemplate,
  resolveTemplateMethods,
} from "@/lib/data/project-templates";
import { createProjectAction } from "@/app/(app)/projects/actions";
import { recordRecentlyCreatedProject } from "@/lib/projects/recent-project";

/**
 * Create-and-name a project. Only the name is required; client, location,
 * department and a short description are optional. On success we land on the
 * new project's hub so the user can immediately add datasets/analyses to it.
 *
 * A template is an optional starting point: picking one sets the lead
 * department and a starter description, and the hub suggests the template's
 * first analyses once the project exists. The description is only replaced
 * when it is still empty or still holds a previous template's text — text
 * the user typed themselves is never overwritten.
 */
export function NewProjectForm() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [client, setClient] = useState("");
  const [location, setLocation] = useState("");
  const [domain, setDomain] = useState<string>(DOMAINS[0]?.name ?? "");
  const [description, setDescription] = useState("");
  const [templateKey, setTemplateKey] = useState<string>(BLANK_TEMPLATE_KEY);
  const [templateDescription, setTemplateDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  const selectedTemplate = getProjectTemplate(templateKey);
  const suggestedMethods = resolveTemplateMethods(selectedTemplate);

  function pickTemplate(key: string) {
    const t = getProjectTemplate(key);
    setTemplateKey(t.key);
    if (t.domain) setDomain(t.domain);
    if (description === "" || description === templateDescription) {
      setDescription(t.description);
      setTemplateDescription(t.description);
    }
  }

  const canSubmit = name.trim().length > 0 && !pending;

  async function submit() {
    if (!canSubmit) return;
    setError(null);
    setStatus("busy");
    const res = await createProjectAction({ name, client, location, domain, description, templateKey });
    if (res.ok) {
      toast.success("Project created", name.trim());
      // Pin it in the projects list so it stays findable there until the
      // user opens it from the explorer (the landing on the hub below does
      // not clear the pin — see lib/projects/recent-project.ts).
      recordRecentlyCreatedProject(res.slug);
      setStatus("done");
      router.push(`/projects/${res.slug}` as Route);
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
        <div>
          <span className="text-xs font-medium text-faint">Start from a template</span>
          <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Project template">
            {PROJECT_TEMPLATES.map((t) => {
              const selected = t.key === templateKey;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => pickTemplate(t.key)}
                  className={`rounded-md border p-3 text-left transition-colors ${
                    selected
                      ? "border-accent bg-accent-soft"
                      : "border-border bg-surface hover:bg-surface-2"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Icon name={t.icon} size={15} className={selected ? "text-accent" : "text-muted"} />
                    {t.name}
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-muted">{t.blurb}</span>
                </button>
              );
            })}
          </div>
          {suggestedMethods.length > 0 ? (
            <p className="mt-2 text-xs text-muted">
              Suggested first analyses: {suggestedMethods.map((m) => m.abbrev ?? m.name).join(" · ")}
            </p>
          ) : null}
        </div>

        <label className="block">
          <span className="text-xs font-medium text-faint">
            Project name <span className="text-danger">*</span>
          </span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Riverside Bridge — foundation investigation"
            className={field}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-faint">Client</span>
            <input
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="e.g. Cascadia DOT"
              className={field}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-faint">Location</span>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Willamette River, OR"
              className={field}
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-faint">Lead department</span>
          <select value={domain} onChange={(e) => setDomain(e.target.value)} className={field}>
            {DOMAINS.map((d) => (
              <option key={d.key} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-faint">Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What is this project about? (optional)"
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>

        {error ? (
          <p className="flex items-start gap-2 text-sm text-danger">
            <Icon name="shield" size={15} className="mt-px shrink-0" /> {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-3 pt-1">
          <Link href="/projects" className="btn btn-ghost h-10">
            Cancel
          </Link>
          <button type="submit" disabled={!canSubmit} className="btn btn-primary h-10 px-5 disabled:opacity-60">
            <Icon name={pending ? "activity" : "plus"} size={16} className={pending ? "animate-spin" : ""} />
            {status === "done" ? "Created — opening…" : status === "busy" ? "Creating…" : "Create project"}
          </button>
        </div>
      </form>

      <p className="mt-3 flex items-center gap-2 px-1 text-xs text-muted">
        <Icon name="shield" size={13} className="shrink-0 text-accent" />
        The project is created in your workspace as a draft — you can add datasets, run analyses and
        attach standards to it next.
      </p>
    </div>
  );
}
