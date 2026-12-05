"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * Copies text to the clipboard with brief "Copied" feedback. Used to lift a
 * Worked Calculation transcript straight into a report or a colleague's chat.
 */
export function CopyButton({
  text,
  label = "Copy",
  className,
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard unavailable (insecure context / permissions) — ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={[
        "btn btn-ghost h-8 shrink-0 gap-1.5 whitespace-nowrap px-2.5 text-xs print:hidden",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={copied ? "Copied" : label}
    >
      <Icon name={copied ? "check" : "copy"} size={14} />
      {copied ? "Copied" : label}
    </button>
  );
}
