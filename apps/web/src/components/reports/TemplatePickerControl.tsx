"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { REPORT_TEMPLATES, type ReportTemplateKey } from "@/components/compute/report-doc";
import { setReportTemplateAction } from "@/app/(app)/reports/actions";

/**
 * TemplatePickerControl — choose the report's presentation template
 * (Standard / Formal / Compact). This changes layout ONLY: the cover, spacing and
 * whether a sign-off block is included. It never adds, removes or alters a
 * section, so the numbers and worked steps are identical across templates.
 *
 * Mirrors the ReportExport dropdown (click-away backdrop + absolute menu). The
 * choice persists to `reports.template_key`; on success the route refreshes so
 * the on-screen note and the next Download both reflect it.
 */
export function TemplatePickerControl({
  projectSlug,
  reportSlug,
  templateKey,
}: {
  projectSlug: string;
  reportSlug: string;
  templateKey: ReportTemplateKey;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const current = REPORT_TEMPLATES.find((t) => t.key === templateKey) ?? REPORT_TEMPLATES[0];

  function choose(next: ReportTemplateKey) {
    setOpen(false);
    if (next === templateKey) return;
    setError(null);
    const label = REPORT_TEMPLATES.find((t) => t.key === next)?.label ?? next;
    start(async () => {
      const res = await setReportTemplateAction({ projectSlug, reportSlug, templateKey: next });
      if (res.ok) {
        toast.success("Template applied", `${label} — layout only, the numbers are unchanged.`);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        disabled={pending}
        onClick={() => setOpen((v) => !v)}
        className="btn btn-soft h-10 text-sm disabled:opacity-50"
        title="Choose a report template"
      >
        <Icon name="layers" size={16} />
        {pending ? "Applying…" : `Template: ${current.label}`}
        {!pending ? <Icon name="chevron-down" size={14} className="text-faint" /> : null}
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-50 mt-1.5 w-72 overflow-hidden rounded-lg border border-border bg-surface shadow-lg fade-in">
            <p className="border-b border-border px-3 py-2 text-xs font-medium text-faint">
              Report template — layout only
            </p>
            {REPORT_TEMPLATES.map((t) => {
              const active = t.key === templateKey;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => choose(t.key)}
                  className="flex w-full items-start gap-2.5 border-b border-border px-3 py-2.5 text-left transition-colors last:border-b-0 hover:bg-surface-2"
                >
                  <span
                    className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                      active ? "bg-accent-soft text-accent" : "text-transparent"
                    }`}
                  >
                    <Icon name="check" size={13} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{t.label}</span>
                    <span className="block text-xs text-muted">{t.blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}

      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}
