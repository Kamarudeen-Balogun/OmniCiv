"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import {
  DEFAULT_PREFERENCES,
  type NotificationPreferences,
} from "@/lib/notifications/preferences";
import { updateNotificationPreferencesAction } from "@/app/(app)/notifications/actions";

/**
 * Notification preferences in Settings — email only. The in-app inbox is
 * always on (there is no way to turn off being told your report was
 * approved); email is the part the user controls. Three toggles: email at
 * all, email for comments/mentions, email for sign-off steps. Invite and
 * share events are inbox-only and are never emailed. When the preferences
 * table isn't there yet (migration pending) the save fails honestly with
 * the error instead of pretending it stuck.
 */
export function NotificationPreferencesCard({ initial }: { initial: NotificationPreferences }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState<NotificationPreferences>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const dirty =
    value.emailEnabled !== initial.emailEnabled ||
    value.emailOnComments !== initial.emailOnComments ||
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
    <section className="card">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">Notifications</h2>
        {dirty ? (
          <button type="button" className="btn btn-primary h-8 px-3 text-sm" onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        ) : null}
      </header>
      <div className="divide-y divide-border">
        {row(
          "emailEnabled",
          "Email notifications",
          "Send a copy of inbox notifications to your email. The inbox itself is always on.",
        )}
        {row(
          "emailOnComments",
          "Comments and mentions",
          "Someone comments on your work, replies to you, or mentions you with @name.",
          !value.emailEnabled,
        )}
        {row(
          "emailOnSignoff",
          "Report sign-off",
          "A report is sent for review, reviewed, approved, or sent back.",
          !value.emailEnabled,
        )}
      </div>
      {error ? <p className="px-4 py-3 text-sm text-danger">{error}</p> : null}
      <p className="border-t border-border px-4 py-3 text-xs text-muted">
        In-app notifications cannot be turned off. Invite and share events are inbox-only and are
        never emailed. Defaults: {DEFAULT_PREFERENCES.emailEnabled ? "email on" : "email off"} for
        everything.
      </p>
    </section>
  );
}
