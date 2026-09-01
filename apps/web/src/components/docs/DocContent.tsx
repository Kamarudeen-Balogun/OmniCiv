import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon, type IconName } from "@/components/ui/Icon";
import { type DocBlock, docHeadingId } from "@/lib/data/docs";

/**
 * Renders the block-based content of a platform doc (lib/data/docs.ts). Pure /
 * server-safe. Supports inline **bold**, `code`, and [label](href) links —
 * internal hrefs become <Link>, external ones open in a new tab.
 */

// ── Inline markup ────────────────────────────────────────────────────────────
const INLINE = /\*\*(.+?)\*\*|`([^`]+?)`|\[([^\]]+?)\]\(([^)]+?)\)/g;

function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  INLINE.lastIndex = 0;
  let key = 0;
  while ((m = INLINE.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      out.push(<strong key={key++} className="font-semibold text-text">{m[1]}</strong>);
    } else if (m[2] !== undefined) {
      out.push(<code key={key++} className="mono rounded bg-surface-2 px-1 py-0.5 text-[0.85em]">{m[2]}</code>);
    } else if (m[3] !== undefined && m[4] !== undefined) {
      const label = m[3];
      const href = m[4];
      const external = /^https?:\/\//.test(href);
      out.push(
        external ? (
          <a
            key={key++}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary"
          >
            {label}
          </a>
        ) : (
          <Link
            key={key++}
            href={href as Route}
            className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary"
          >
            {label}
          </Link>
        ),
      );
    }
    last = INLINE.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// ── Callout tones ────────────────────────────────────────────────────────────
const TONES: Record<
  "note" | "tip" | "warn" | "define",
  { icon: IconName; accent: string; box: string; label: string }
> = {
  note: { icon: "file-text", accent: "text-muted", box: "border-border bg-surface-2", label: "Note" },
  define: { icon: "book", accent: "text-info", box: "border-border bg-surface-2", label: "Definition" },
  tip: { icon: "sparkle", accent: "text-accent", box: "border-border bg-surface-2", label: "Tip" },
  warn: { icon: "alert-triangle", accent: "text-danger", box: "border-danger/20 bg-danger-soft", label: "Important" },
};

// ── Block renderer ───────────────────────────────────────────────────────────
function Block({ block }: { block: DocBlock }) {
  switch (block.kind) {
    case "heading":
      return (
        <h2
          id={docHeadingId(block.text)}
          className="scroll-mt-24 pt-2 text-xl font-semibold tracking-tight text-text"
        >
          {block.text}
        </h2>
      );

    case "prose":
      return <p className="text-[15px] leading-relaxed text-muted">{renderInline(block.text)}</p>;

    case "list":
      return block.ordered ? (
        <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-muted marker:text-faint">
          {block.items.map((it, i) => (
            <li key={i} className="pl-1">{renderInline(it)}</li>
          ))}
        </ol>
      ) : (
        <ul className="space-y-2 text-[15px] leading-relaxed text-muted">
          {block.items.map((it, i) => (
            <li key={i} className="flex gap-2.5">
              <Icon name="check" size={17} className="mt-0.5 shrink-0 text-accent" />
              <span>{renderInline(it)}</span>
            </li>
          ))}
        </ul>
      );

    case "steps":
      return (
        <ol className="space-y-3">
          {block.items.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="mono grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
                {i + 1}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className="font-medium text-text">{renderInline(s.title)}</p>
                <p className="mt-0.5 text-[15px] leading-relaxed text-muted">{renderInline(s.text)}</p>
              </div>
            </li>
          ))}
        </ol>
      );

    case "callout": {
      const t = TONES[block.tone];
      return (
        <div className={`flex gap-3 rounded-lg border p-4 ${t.box}`}>
          <Icon name={t.icon} size={18} className={`mt-0.5 shrink-0 ${t.accent}`} />
          <div className="min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-wider ${t.accent}`}>
              {block.title ?? t.label}
            </p>
            <p className="mt-1 text-[15px] leading-relaxed text-muted">{renderInline(block.text)}</p>
          </div>
        </div>
      );
    }

    case "stat":
      return (
        <dl className="grid grid-cols-3 gap-4 rounded-lg border border-border bg-surface-2/50 p-5">
          {block.items.map((s, i) => (
            <div key={i}>
              <dt className="mono text-2xl font-semibold tracking-tight text-text sm:text-3xl">{s.value}</dt>
              <dd className="mt-1 text-xs text-muted">{s.label}</dd>
            </div>
          ))}
        </dl>
      );

    case "faq":
      return (
        <div className="divide-y divide-border rounded-lg border border-border">
          {block.items.map((f, i) => (
            <div key={i} className="p-4">
              <p className="font-medium text-text">{renderInline(f.q)}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">{renderInline(f.a)}</p>
            </div>
          ))}
        </div>
      );
  }
}

export function DocContent({ blocks }: { blocks: DocBlock[] }) {
  return (
    <div className="space-y-4">
      {blocks.map((b, i) => (
        <Fragment key={i}>
          <Block block={b} />
        </Fragment>
      ))}
    </div>
  );
}
