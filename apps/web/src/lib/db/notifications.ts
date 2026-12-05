import "server-only";

import { getAdminClient } from "@/lib/supabase/admin";
import { getDbContext } from "@/lib/db/context";
import { publicAppUrl } from "@/lib/app-url";
import { sendMail } from "@/lib/mail/resend";
import { brandedMail, mailParagraph } from "@/lib/mail/templates";
import { relativeTime } from "@/lib/db/relative-time";
import {
  DEFAULT_PREFERENCES,
  type NotificationPreferences,
} from "@/lib/notifications/preferences";
import {
  kindEmailGroup,
  type NotificationKind,
} from "@/lib/notifications/categories";
import { groupInboxRows, type InboxEntry } from "@/lib/notifications/grouping";

export { DEFAULT_PREFERENCES, type NotificationPreferences } from "@/lib/notifications/preferences";
export { kindEmailGroup, type NotificationKind } from "@/lib/notifications/categories";
export type { InboxEntry } from "@/lib/notifications/grouping";

/**
 * Notifications — the in-app inbox plus email, for the events that need a
 * human to look: report sign-off steps, comments and mentions, members
 * joining, and reports shared with a public link.
 *
 * In-app first: the row always exists before any mail is attempted, and
 * mail is best-effort (no RESEND_API_KEY, or a failed send, just means no
 * email — the inbox still has it). Comments, replies and mentions are
 * inbox-only and are NEVER emailed (R3) — only report sign-off steps
 * send mail. Writes go through the service-role
 * client, the same pattern as audit_log: the app inserts rows for OTHER
 * members, which a user-scoped INSERT policy cannot express. Reads and
 * mark-read go through the user-scoped client under the table's RLS
 * (own rows only). Every call is best-effort — a notification failure is
 * logged and never fails the action that triggered it (sign-off, comment).
 * Until the migration is applied every function degrades gracefully:
 * reads return empty, writes log and return false.
 *
 * The inbox groups comment notifications per project into one entry
 * (see lib/notifications/grouping.ts): one "Comments" entry per project
 * with a count that grows as more comments arrive, instead of one row
 * per comment.
 */

export type NotificationTarget = "report" | "analysis";

/** One inbox entry: a single notification, or one grouped "Comments"
 *  entry per project (count > 1). `ids` are the rows it covers — marking
 *  the entry read marks them all read. */
export type Notification = InboxEntry;

const MAX_BODY_PREVIEW = 200;

/** The inbox title/body for one event. Pure — unit-tested, no DB. */
export function notificationText(input: {
  kind: NotificationKind;
  actorName: string;
  targetTitle: string;
  bodyPreview?: string | null;
}): { title: string; body: string } {
  const { kind, actorName, targetTitle } = input;
  const preview = (input.bodyPreview ?? "").trim().slice(0, MAX_BODY_PREVIEW);
  switch (kind) {
    case "report_submitted":
      return {
        title: `${actorName} sent "${targetTitle}" for review`,
        body: `The report is now in review.`,
      };
    case "report_reviewed":
      return {
        title: `${actorName} reviewed "${targetTitle}"`,
        body: `The review is recorded. The report can now be approved.`,
      };
    case "report_approved":
      return {
        title: `${actorName} approved "${targetTitle}"`,
        body: `The report is now Final.`,
      };
    case "report_sent_back":
      return {
        title: `${actorName} sent "${targetTitle}" back for rework`,
        body: `The review was cleared. The report is a draft again.`,
      };
    case "comment":
      return {
        title: `${actorName} commented on "${targetTitle}"`,
        body: preview || "A new comment is waiting.",
      };
    case "comment_reply":
      return {
        title: `${actorName} replied to your comment on "${targetTitle}"`,
        body: preview || "A reply is waiting.",
      };
    case "mention":
      return {
        title: `${actorName} mentioned you in a comment on "${targetTitle}"`,
        body: preview || "You were mentioned in a comment.",
      };
    case "invite_accepted":
      return {
        title: `${actorName} joined the workspace`,
        body: `They accepted the invite and are now a member.`,
      };
    case "shared":
      return {
        title: `${actorName} shared "${targetTitle}" with a public link`,
        body: `Anyone with the link can read this report.`,
      };
  }
}

/**
 * @mentions in a comment body, matched against project member names.
 * A mention is "@" followed by a member's full name (case-insensitive,
 * longest names first so "Mary Ann" wins over "Mary"). Pure — unit-tested.
 */
export function parseMentions(
  body: string,
  members: { id: string; name: string | null }[],
): string[] {
  const named = members
    .filter((m) => m.name && m.name.trim().length > 1)
    .map((m) => ({ id: m.id, name: m.name!.trim() }))
    .sort((a, b) => b.name.length - a.name.length);
  const found: string[] = [];
  const lower = ` ${body.toLowerCase()} `;
  // Spans already claimed by a longer name — "@Mary Ann" is a mention of
  // Mary Ann, not of Mary, so a shorter name may not match inside one.
  const claimed: [number, number][] = [];
  const overlaps = (start: number, end: number) =>
    claimed.some(([s, e]) => start < e && end > s);
  for (const m of named) {
    // The @ must start the name and the name must end at a word boundary
    // (space, punctuation or end of text) — "@Mary" must not match "Maryann".
    const needle = `@${m.name.toLowerCase()}`;
    let at = lower.indexOf(needle);
    while (at !== -1) {
      const after = lower[at + needle.length] ?? "";
      if ((after === "" || /[\s,.;:!?)]/.test(after)) && !overlaps(at, at + needle.length)) {
        if (!found.includes(m.id)) found.push(m.id);
        claimed.push([at, at + needle.length]);
        break;
      }
      at = lower.indexOf(needle, at + 1);
    }
  }
  return found;
}

/** A member's display name for notification text. */
export async function fetchDisplayName(userId: string): Promise<string> {
  try {
    const admin = getAdminClient();
    const { data } = await admin
      .from("profiles")
      .select("full_name")
      .eq("id", userId)
      .maybeSingle();
    return data?.full_name?.trim() || "A project member";
  } catch {
    return "A project member";
  }
}

/** Member emails live in Auth, not in profiles — same lookup as members.ts. */
async function memberEmails(userIds: string[]): Promise<Map<string, string>> {
  const emails = new Map<string, string>();
  if (!userIds.length) return emails;
  try {
    const admin = getAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    for (const u of data?.users ?? []) {
      if (u.email && userIds.includes(u.id)) emails.set(u.id, u.email);
    }
  } catch {
    // Best-effort: no email addresses, no mail. The inbox rows still exist.
  }
  return emails;
}

async function memberNames(userIds: string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  if (!userIds.length) return names;
  try {
    const admin = getAdminClient();
    const { data } = await admin
      .from("profiles")
      .select("id, full_name")
      .in("id", userIds);
    for (const p of data ?? []) {
      if (p.full_name) names.set(p.id, p.full_name);
    }
  } catch {
    // Best-effort.
  }
  return names;
}

async function fetchPreferences(
  admin: ReturnType<typeof getAdminClient>,
  userIds: string[],
): Promise<Map<string, NotificationPreferences>> {
  const prefs = new Map<string, NotificationPreferences>();
  if (!userIds.length) return prefs;
  try {
    const { data } = await admin
      .from("notification_preferences")
      .select("user_id, email_enabled, email_on_signoff")
      .in("user_id", userIds);
    for (const p of data ?? []) {
      prefs.set(p.user_id, {
        emailEnabled: p.email_enabled ?? true,
        emailOnSignoff: p.email_on_signoff ?? true,
      });
    }
  } catch {
    // Best-effort: missing rows mean defaults.
  }
  return prefs;
}

/**
 * Create one inbox row per recipient (never the actor) and, where the
 * recipient has email enabled for the kind, send the same text by mail.
 * Best-effort throughout: returns false when the table is absent or the
 * insert fails, and never throws.
 */
export async function notifyMembers(input: {
  workspaceId: string;
  actorId: string;
  actorName: string;
  recipientIds: string[];
  kind: NotificationKind;
  targetTitle: string;
  targetType?: NotificationTarget | null;
  targetId?: string | null;
  projectId?: string | null;
  link?: string | null;
  bodyPreview?: string | null;
}): Promise<boolean> {
  const recipients = [...new Set(input.recipientIds)].filter((id) => id && id !== input.actorId);
  if (!recipients.length) return true;
  const { title, body } = notificationText({
    kind: input.kind,
    actorName: input.actorName,
    targetTitle: input.targetTitle,
    bodyPreview: input.bodyPreview,
  });
  const admin = getAdminClient();
  try {
    const { error } = await admin.from("notifications").insert(
      recipients.map((userId) => ({
        workspace_id: input.workspaceId,
        user_id: userId,
        kind: input.kind,
        title,
        body,
        target_type: input.targetType ?? null,
        target_id: input.targetId ?? null,
        project_id: input.projectId ?? null,
        link: input.link ?? null,
        actor_id: input.actorId,
      })),
    );
    if (error) {
      console.error(`notifyMembers(${input.kind}): ${error.message}`);
      return false;
    }
  } catch (e) {
    console.error(
      `notifyMembers(${input.kind}): ${e instanceof Error ? e.message : "unknown error"}`,
    );
    return false;
  }
  // Email: same text, only for kinds that are emailed and recipients who
  // have it enabled. Comments, replies and mentions never reach this
  // block — kindEmailGroup returns null for them (R3, inbox-only).
  // Fire-and-forget per recipient; a failed send is logged.
  // Branded like the auth mail (see lib/mail/templates.ts).
  const group = kindEmailGroup(input.kind);
  if (group) {
    const [emails, prefs] = await Promise.all([
      memberEmails(recipients),
      fetchPreferences(admin, recipients),
    ]);
    const url = input.link ? `${publicAppUrl()}${input.link}` : publicAppUrl();
    await Promise.all(
      recipients.map(async (userId) => {
        const pref = prefs.get(userId) ?? DEFAULT_PREFERENCES;
        const enabled = pref.emailEnabled && pref.emailOnSignoff;
        const to = emails.get(userId);
        if (!enabled || !to) return;
        const text = `${title}\n\n${body}\n\nOpen it: ${url}\n\nTo stop these emails, open Settings → Notifications in OmniCiv.`;
        const mail = brandedMail({
          preheader: title,
          heading: title,
          bodyHtml: [mailParagraph(body), mailParagraph("To stop these emails, open Settings → Notifications in OmniCiv.")].join(""),
          buttonLabel: "Open it",
          buttonUrl: url,
          text,
        });
        const sent = await sendMail({
          to,
          subject: `[OmniCiv] ${title}`,
          text: mail.text,
          html: mail.html,
        });
        if (!sent) console.error(`notifyMembers(${input.kind}): mail to ${userId} failed`);
      }),
    );
  }
  return true;
}

/** Project member ids + names, for recipient resolution in the hooks.
 *  The workspace owner is listed first as 'owner'; project members follow
 *  with their viewer/editor role. Empty (not an error) pre-migration. */
export async function fetchProjectMemberList(projectId: string): Promise<
  { id: string; name: string | null; role: string }[]
> {
  try {
    const admin = getAdminClient();
    const { data: project } = await admin
      .from("projects")
      .select("workspace_id")
      .eq("id", projectId)
      .maybeSingle();
    const [membersRes, ownerRes] = await Promise.all([
      admin
        .from("project_members")
        .select("user_id, role")
        .eq("project_id", projectId),
      project?.workspace_id
        ? admin
            .from("memberships")
            .select("user_id")
            .eq("workspace_id", project.workspace_id)
            .eq("role", "owner")
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    const rows = membersRes.data ?? [];
    const ownerId = ownerRes.data?.user_id ?? null;
    const ids = [...new Set([ownerId, ...rows.map((m) => m.user_id)].filter(Boolean))] as string[];
    const names = await memberNames(ids);
    const out: { id: string; name: string | null; role: string }[] = [];
    if (ownerId) out.push({ id: ownerId, name: names.get(ownerId) ?? null, role: "owner" });
    for (const m of rows) {
      if (m.user_id === ownerId) continue;
      out.push({ id: m.user_id, name: names.get(m.user_id) ?? null, role: m.role ?? "viewer" });
    }
    return out;
  } catch {
    return [];
  }
}

/** Resolve a comment target to its title, owner and inbox link. The
 *  target's project is the scope — the commenter's own workspace is not
 *  the project's workspace when the project was shared with them. */
export async function resolveCommentTarget(input: {
  targetType: NotificationTarget;
  targetId: string;
}): Promise<{
  title: string;
  ownerId: string | null;
  projectId: string | null;
  projectSlug: string | null;
  workspaceId: string | null;
  link: string;
} | null> {
  const admin = getAdminClient();
  try {
    if (input.targetType === "report") {
      const { data: report } = await admin
        .from("reports")
        .select("id, title, slug, project_id, created_by")
        .eq("id", input.targetId)
        .maybeSingle();
      if (!report) return null;
      const { data: project } = await admin
        .from("projects")
        .select("slug, workspace_id")
        .eq("id", report.project_id)
        .maybeSingle();
      // Reports carry no workspace_id — the project is the scope.
      if (!project?.slug || !report.slug) return null;
      return {
        title: report.title ?? "Untitled report",
        ownerId: report.created_by,
        projectId: report.project_id,
        projectSlug: project.slug,
        workspaceId: project.workspace_id,
        link: `/projects/${project.slug}/reports/${report.slug}`,
      };
    }
    const { data: row } = await admin
      .from("analyses")
      .select("id, slug, project_id, created_by, method_key")
      .eq("id", input.targetId)
      .maybeSingle();
    if (!row) return null;
    const { data: project } = await admin
      .from("projects")
      .select("slug, workspace_id")
      .eq("id", row.project_id)
      .maybeSingle();
    if (!project?.slug || !row.slug) return null;
    return {
      title: row.method_key ? `${row.method_key} analysis` : "Analysis",
      ownerId: row.created_by,
      projectId: row.project_id,
      projectSlug: project.slug,
      workspaceId: project.workspace_id,
      link: `/projects/${project.slug}/analyses/${row.slug}`,
    };
  } catch {
    return null;
  }
}

/** The signed-in user's inbox, newest first. Comment notifications are
 *  grouped per project into one entry (see lib/notifications/grouping.ts).
 *  Empty (not an error) pre-migration. */
export async function fetchNotifications(limit = 50): Promise<Notification[]> {
  try {
    const { db, userId } = await getDbContext();
    const { data, error } = await db
      .from("notifications")
      .select("id, kind, title, body, link, actor_id, project_id, read_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    const actorIds = [...new Set(data.map((r) => r.actor_id).filter(Boolean))] as string[];
    const names = await memberNames(actorIds);
    const projectIds = [
      ...new Set(data.map((r) => r.project_id).filter(Boolean)),
    ] as string[];
    const projectNames = new Map<string, string>();
    if (projectIds.length) {
      const { data: projects } = await db
        .from("projects")
        .select("id, name")
        .in("id", projectIds);
      for (const p of projects ?? []) {
        if (p.name) projectNames.set(p.id, p.name);
      }
    }
    return groupInboxRows(
      data.map((r) => ({
        id: r.id,
        kind: r.kind as NotificationKind,
        title: r.title,
        body: r.body ?? "",
        link: r.link,
        actorName: r.actor_id ? (names.get(r.actor_id) ?? null) : null,
        readAt: r.read_at,
        createdAt: r.created_at,
        when: relativeTime(r.created_at),
        isUnread: !r.read_at,
        projectId: r.project_id ?? null,
      })),
      projectNames,
    );
  } catch {
    return [];
  }
}

/** Unread count for the bell badge. 0 (not an error) pre-migration. */
export async function fetchUnreadCount(): Promise<number> {
  try {
    const { db, userId } = await getDbContext();
    const { count, error } = await db
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null);
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function markNotificationRead(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return markNotificationsRead([id]);
}

/**
 * Mark a set of rows read — one inbox entry's `ids` (a grouped "Comments"
 * entry covers every comment row in its group, so opening it clears the
 * whole group). Only the signed-in user's own unread rows.
 */
export async function markNotificationsRead(
  ids: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (!unique.length) return { ok: true };
  try {
    const { db, userId } = await getDbContext();
    const { error } = await db
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .in("id", unique)
      .eq("user_id", userId)
      .is("read_at", null);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not mark as read." };
  }
}

export async function markAllNotificationsRead(): Promise<{ ok: true; count: number }> {
  try {
    const { db, userId } = await getDbContext();
    const { data, error } = await db
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", userId)
      .is("read_at", null)
      .select("id");
    if (error) return { ok: true, count: 0 };
    return { ok: true, count: data?.length ?? 0 };
  } catch {
    return { ok: true, count: 0 };
  }
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  return (await fetchNotificationPreferencesState()).prefs;
}

/**
 * The saved preference plus whether a row actually exists. The footer in
 * Settings must not present the default as the user's setting: when no
 * row is saved yet it says so honestly instead of "email on".
 */
export async function fetchNotificationPreferencesState(): Promise<{
  prefs: NotificationPreferences;
  hasSaved: boolean;
}> {
  try {
    const { db, userId } = await getDbContext();
    const { data } = await db
      .from("notification_preferences")
      .select("email_enabled, email_on_signoff")
      .eq("user_id", userId)
      .maybeSingle();
    if (!data) return { prefs: DEFAULT_PREFERENCES, hasSaved: false };
    return {
      prefs: {
        emailEnabled: data.email_enabled ?? true,
        emailOnSignoff: data.email_on_signoff ?? true,
      },
      hasSaved: true,
    };
  } catch {
    return { prefs: DEFAULT_PREFERENCES, hasSaved: false };
  }
}

export async function updateNotificationPreferences(
  prefs: NotificationPreferences,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { db, userId } = await getDbContext();
    const { error } = await db.from("notification_preferences").upsert(
      {
        user_id: userId,
        email_enabled: prefs.emailEnabled,
        email_on_signoff: prefs.emailOnSignoff,
      },
      { onConflict: "user_id" },
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save preferences." };
  }
}
