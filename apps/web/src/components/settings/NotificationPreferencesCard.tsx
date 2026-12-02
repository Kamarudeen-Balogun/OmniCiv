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
 * approved); email is the part the user controls. Three toggles: email at
 * all, email for comments/mentions, email for sign-off steps. Invite and
 * share events are inbox-only and are never emailed. When the preferences
 * table isn't there yet (migration pending) the save fails honestly with
 * the error instead of pretending it stuck.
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
      {dirty ? (
        <div className="px-4 pt-3">
          <button type="button" className="btn btn-primary h-9" onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      ) : null}
      {error ? <p className="px-4 py-3 text-sm text-danger">{error}</p> : null}
      <p className="border-t border-border px-4 py-3 text-xs text-muted">
        In-app notifications cannot be turned off. Invite and share events are inbox-only and are
        never emailed.{" "}
        {hasSaved
          ? `Your saved preference: email ${initial.emailEnabled ? "on" : "off"}.`
          : "No preference saved yet — email is on by default."}
      </p>
    </details>
  );
}
