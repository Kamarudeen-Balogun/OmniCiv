"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "@/components/ui/Icon";

/**
 * ConfirmDialog — the app-wide confirmation modal for destructive actions.
 *
 * It replaces the old inline "Confirm / Cancel" button swap, which reflowed the
 * page around the trigger. This is a proper centered dialog over a dimmed
 * backdrop, portaled to <body> so it escapes any `overflow-hidden` ancestor,
 * dismissible by Escape, a backdrop click, or Cancel, with background scroll
 * locked and the primary action focused (so Enter confirms) while open.
 *
 * Controlled: the parent owns `open` and the async work. It passes `pending`
 * (disables both buttons, shows the busy label, and blocks dismissal so a
 * delete can't be interrupted half-way) and any `error` to surface in place —
 * a real failure is shown, never hidden ([[honest-compute-failure-state]]).
 * One shared dialog means a delete looks and behaves identically everywhere.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
  busyLabel = "Deleting…",
  cancelLabel = "Cancel",
  tone = "danger",
  pending = false,
  confirmDisabled = false,
  error = null,
  icon = "alert-triangle",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  busyLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  pending?: boolean;
  confirmDisabled?: boolean;
  error?: string | null;
  icon?: IconName;
}) {
  const [mounted, setMounted] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  // Escape closes (unless mid-flight); lock background scroll; focus the
  // primary action so keyboard users land inside the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = setTimeout(() => confirmRef.current?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      clearTimeout(focusTimer);
    };
  }, [open, pending, onClose]);

  if (!mounted || !open) return null;

  const isDanger = tone === "danger";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !pending) onClose();
      }}
    >
      <div className="card w-full max-w-md overflow-hidden">
        <div className="flex items-start gap-3.5 p-5">
          <span
            className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full ${
              isDanger ? "bg-danger/10 text-danger" : "bg-accent-soft text-accent"
            }`}
          >
            <Icon name={icon} size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-dialog-title" className="text-base font-semibold">
              {title}
            </h2>
            {description ? (
              <div className="mt-1.5 text-sm leading-relaxed text-muted">{description}</div>
            ) : null}
            {error ? (
              <p className="mt-2.5 rounded-md bg-danger/10 px-2.5 py-1.5 text-xs text-danger">{error}</p>
            ) : null}
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-2/40 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="btn btn-ghost h-9 px-3.5 text-sm disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={pending || confirmDisabled}
            className={`btn h-9 px-3.5 text-sm font-medium disabled:opacity-60 ${
              isDanger ? "bg-danger text-white hover:opacity-90" : "btn-primary"
            }`}
          >
            {pending ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
