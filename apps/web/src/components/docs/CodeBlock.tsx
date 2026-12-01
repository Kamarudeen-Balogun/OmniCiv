"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * Labelled code/config box with a copy button. The button copies the raw
 * text (never the label) and confirms with a short "Copied" state.
 * Clipboard API with a textarea fallback — the docs are public pages, so
 * the button must work without a permission prompt on first tap.
 */
export function CodeBlock({
  label,
  language,
  code,
}: {
  label: string;
  language?: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard API unavailable (old browser, insecure context) — fall
      // back to a selected textarea + execCommand.
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* copy failed — leave the button as-is */
      }
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface-2/50">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className="mono min-w-0 truncate text-xs font-semibold uppercase tracking-wider text-faint">
          {label}
          {language ? <span className="normal-case text-faint"> · {language}</span> : null}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${label}`}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          <Icon name={copied ? "check" : "copy"} size={14} className={copied ? "text-accent" : ""} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed text-text">
        <code className="mono whitespace-pre">{code}</code>
      </pre>
    </div>
  );
}
