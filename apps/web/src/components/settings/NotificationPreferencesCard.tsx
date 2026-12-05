"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { type NotificationPreferences } from "@/lib/notifications/preferences";
import { updateNotificationPreferencesAction } from "@/app/(app)/notifications/actions";

/**
 * Notification preferences in Settings — email only. The in-app inbox is
 * always on (there is no way to turn off being told your report was
 * approved); email is the part the user controls. Two toggles: email at
 * all, and email for sign-off steps. Comments, replies and mentions are
 * inbox-only and are never emailed (R3), so they get a plain note instead
 * of a toggle — a toggle that promised an email that never comes would be
 * a dead control. Invite and share events are likewise inbox-only and
 * never emailed. When the preferences table isn't there yet (migration
 * pending) the save fails honestly with the error instead of pretending
 * it stuck.
 *
 * The footer states the user's actual saved preference — never the
 * hardcoded default. `hasSaved` is false until the user saves once; then
 * the footer says so instead of presenting the default as their setting.
 */
export function NotificationPreferencesCard({
  initial,
  hasSaved,
}: {
  initial: NotificationPreferences;
  hasSaved: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState<NotificationPreferences>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const dirty =
    value.emailEnabled !== initial.emailEnabled ||
    value.emailOnSignoff !== initial.emailOnSignoff;

  function toggle(key: keyof NotificationPreferences) {
    setError(null);
    setValue((v) => ({ ...v, [key]: !v[key] }));
  }

  function save() {
    if (!dirty || pending) return;
    setError(null);
    start(async () => {
      const res = await updateNotificationPreferencesAction(value);
      if (res.ok) {
        toast.success("Notification preferences saved", "Email settings updated.");
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  const row = (key: keyof NotificationPreferences, label: string, desc: string, disabled = false) => (
    <label className={`flex items-start gap-3 px-4 py-3 ${disabled ? "opacity-50" : ""}`}>
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--hatch-widget-accent)]"
        checked={value[key]}
        disabled={disabled || pending}
        onChange={() => toggle(key)}
      />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-sm text-muted">{desc}</span>
      </span>
    </label>
  );

  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-sm font-semibold">Notifications</h2>
        <span className="flex items-center gap-2">
          {dirty ? <span className="text-xs font-medium text-accent">Unsaved changes</span> : null}
          <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="divide-y divide-border border-t border-border">
        {row(
          "emailEnabled",
          "Email notifications",
          "Send a copy of inbox notifications to your email. The inbox itself is always on.",
        )}
        {row(
          "emailOnSignoff",
          "Report sign-off",
          "A report is sent for review, reviewed, approved, or sent back.",
          !value.emailEnabled,
        )}
        <div className="flex items-start gap-3 px-4 py-3 opacity-70">
          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-border text-[0.65rem] font-semibold text-muted" aria-hidden="true">
            i
          </span>
          <span>
            <span className="block text-sm font-medium">Comments and mentions</span>
            <span className="block text-sm text-muted">
              In-app only — new comments, replies and @mentions appear in your inbox and are
              never emailed.
            </span>
          </span>
        </div>
      </div>
      {dirty ? (
        <div className="px-4 pt-3">
          <button type="button" className="btn btn-primary h-9" onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      ) : null}
      {error ? <p className="px-4 py-3 text-sm text-danger">{error}</p> : null}
      <p className="border-t border-border px-4 py-3 text-xs text-muted">
        In-app notifications cannot be turned off. Comments, replies and mentions are inbox-only
        and are never emailed; invite and share events are inbox-only too.{" "}
        {hasSaved
          ? `Your saved preference: email ${initial.emailEnabled ? "on" : "off"}.`
          : "No preference saved yet — email is on by default."}
      </p>
    </details>
  );
}
