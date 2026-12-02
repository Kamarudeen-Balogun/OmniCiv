"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { Route } from "next";
import { Icon, type IconName } from "@/components/ui/Icon";

/**
 * Toast — the app-wide, non-blocking confirmation channel for completed
 * actions ("Analysis added", "Report deleted", "Link copied") and for errors
 * that shouldn't hijack the page. One provider is mounted at the root (see
 * app/providers.tsx), so any client component can call `useToast()` and fire a
 * toast; because the provider lives above the router it survives client
 * navigations — a toast fired right before `router.push` still shows on the
 * next page.
 *
 * Honest by construction: an error toast reports the real failure, it never
 * dresses a failure up as success ([[honest-compute-failure-state]]). Success
 * toasts are advisory — the source of truth is still the re-rendered page.
 *
 * Dependency-free (no sonner/react-hot-toast): a portaled host, a small stack,
 * per-toast auto-dismiss with a manual close, and reduced-motion-safe CSS
 * animations (globals.css `.toast-in` / `.toast-out`). A toast may also
 * carry one action link ("Open the variation") so a success toast is a way
 * out, not a dead end — it stays up longer while it has one.
 */

export type ToastTone = "success" | "error" | "info";

/** One tappable way out of a toast — a link to the thing the toast is
 *  about (e.g. "Open the variation" after a what-if re-run), or a button
 *  that runs code in place (e.g. "Undo" cancelling a scheduled delete).
 *  Exactly one of `href` / `onAction` must be set. The toast stays up
 *  longer when it carries one, so the action can actually be tapped
 *  before it dismisses. */
export type ToastAction = {
  label: string;
  href?: string;
  onAction?: () => void;
};

export type ToastOptions = {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** ms before auto-dismiss; 0 keeps it until dismissed. Default 4000 (errors 6000, with an action 8000). */
  duration?: number;
  action?: ToastAction;
};

type ToastItem = {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
  action?: ToastAction;
  leaving: boolean;
};

export type ToastFn = ((opts: ToastOptions) => number) & {
  success: (title: string, description?: string) => number;
  error: (title: string, description?: string) => number;
  info: (title: string, description?: string) => number;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastFn | null>(null);

const TONE_META: Record<ToastTone, { icon: IconName; ring: string }> = {
  success: { icon: "check", ring: "bg-accent-soft text-accent" },
  error: { icon: "alert-triangle", ring: "bg-danger-soft text-danger" },
  info: { icon: "activity", ring: "bg-info-soft text-info" },
};

// Keep in step with `.toast-out` (var(--dur-fast)); we drop the node only after
// its exit animation has had time to play.
const EXIT_MS = 200;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => setMounted(true), []);

  const dismiss = useCallback((id: number) => {
    // Mark leaving (plays .toast-out), then remove after the animation.
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    const existing = timers.current.get(id);
    if (existing) clearTimeout(existing);
    const drop = setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id));
      timers.current.delete(id);
    }, EXIT_MS);
    timers.current.set(id, drop);
  }, []);

  const push = useCallback(
    (opts: ToastOptions) => {
      const tone = opts.tone ?? "info";
      const duration =
        opts.duration ?? (opts.action ? 8000 : tone === "error" ? 6000 : 4000);
      const id = ++idRef.current;
      setToasts((list) => [
        ...list,
        { id, title: opts.title, description: opts.description, tone, action: opts.action, leaving: false },
      ]);
      if (duration > 0) {
        timers.current.set(id, setTimeout(() => dismiss(id), duration));
      }
      return id;
    },
    [dismiss],
  );

  // Clear every pending timer on unmount.
  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((t) => clearTimeout(t));
      map.clear();
    };
  }, []);

  const toast = useMemo<ToastFn>(() => {
    const fn = ((opts: ToastOptions) => push(opts)) as ToastFn;
    fn.success = (title, description) => push({ title, description, tone: "success" });
    fn.error = (title, description) => push({ title, description, tone: "error" });
    fn.info = (title, description) => push({ title, description, tone: "info" });
    fn.dismiss = dismiss;
    return fn;
  }, [push, dismiss]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {mounted
        ? createPortal(
            <div
              role="region"
              aria-label="Notifications"
              className="pointer-events-none fixed inset-x-0 bottom-0 z-[110] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end"
            >
              {toasts.map((t) => (
                <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
              ))}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const meta = TONE_META[toast.tone];
  return (
    <div
      // status = polite (success/info); alert = assertive (errors get read first).
      role={toast.tone === "error" ? "alert" : "status"}
      className={`card pointer-events-auto flex w-full max-w-sm items-start gap-3 p-3 shadow-lg ${
        toast.leaving ? "toast-out" : "toast-in"
      }`}
    >
      <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${meta.ring}`}>
        <Icon name={meta.icon} size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-text">{toast.title}</p>
        {toast.description ? (
          <p className="mt-0.5 break-words text-xs leading-relaxed text-muted">{toast.description}</p>
        ) : null}
        {toast.action ? (
          toast.action.onAction ? (
            <button
              type="button"
              onClick={() => {
                toast.action?.onAction?.();
                onDismiss();
              }}
              className="btn btn-primary mt-2 h-7 px-2.5 text-xs"
            >
              {toast.action.label}
            </button>
          ) : toast.action.href ? (
            <Link
              href={toast.action.href as Route}
              onClick={onDismiss}
              className="btn btn-primary mt-2 h-7 px-2.5 text-xs"
            >
              {toast.action.label}
            </Link>
          ) : null
        ) : null}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="-mr-1 -mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-text"
      >
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}

/** Access the toast dispatcher. Throws if used outside <ToastProvider>. */
export function useToast(): ToastFn {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}
