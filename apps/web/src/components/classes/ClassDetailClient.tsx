"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { publicAppUrl } from "@/lib/app-url";
import {
  assignCourseAction,
  deleteClassAction,
  leaveClassAction,
  removeClassMemberAction,
  setAssignmentDueDateAction,
  setAssignmentTrialsAction,
  setLeaderboardVisibleAction,
  unassignCourseAction,
} from "@/app/(app)/classes/actions";
import {
  CLASS_TEST_MAX_TRIALS,
  CLASS_TEST_TRIALS_MAX,
  CLASS_TEST_TRIALS_MIN,
} from "@/lib/classes/class-test";
import type { CourseStatus } from "@/lib/data/learn";

/**
 * The interactive bits of the class detail page: the lecturer's join code
 * and assign form, and the member/leave/delete buttons. The roster table
 * itself is server-rendered.
 */

async function copyText(
  text: string,
  label: string,
  toast: ReturnType<typeof useToast>,
): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  } catch {
    toast.error("Could not copy", "Select the text and copy it by hand.");
  }
}

/** Lecturer's join code + shareable join link. */
export function JoinCodeCard({ joinCode }: { joinCode: string }) {
  const toast = useToast();
  const joinLink = `${publicAppUrl()}/classes/join?code=${joinCode}`;
  return (
    <div className="card space-y-3 p-4">
      <p className="font-medium">Invite students</p>
      <p className="text-sm text-muted">
        Share the code or the link — students join themselves, no email invite needed.
      </p>
      <p className="text-sm text-muted">
        Lecturers can&apos;t join their own class as a student — see their profile from the class
        page instead.
      </p>
      <div className="flex items-center gap-2">
        <code className="rounded-md bg-surface-2 px-3 py-2 font-mono text-lg font-bold tracking-[0.3em]">
          {joinCode}
        </code>
        <button
          type="button"
          onClick={() => void copyText(joinCode, "Join code", toast)}
          className="btn btn-ghost h-10"
        >
          <Icon name="copy" size={16} /> Copy code
        </button>
      </div>
      <button
        type="button"
        onClick={() => void copyText(joinLink, "Join link", toast)}
        className="btn btn-ghost h-10"
      >
        <Icon name="copy" size={16} /> Copy join link
      </button>
    </div>
  );
}

/** Lecturer picks one enrolled student and opens that student's profile in this class. */
export function StudentProfilePicker({
  classId,
  students,
}: {
  classId: string;
  students: { userId: string; name: string; matricNumber: string | null }[];
}) {
  const [studentId, setStudentId] = useState(students[0]?.userId ?? "");
  if (students.length === 0) return null;

  const field =
    "h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-sm font-medium">Student profile</p>
      <p className="mt-1 text-xs text-muted">
        See one student's full record in this class — their standing, and every course:
        lessons, best score, trials, rank. Read-only.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <select
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          className={`${field} sm:flex-1`}
          aria-label="Student to view"
        >
          {students.map((s) => (
            <option key={s.userId} value={s.userId}>
              {s.name}
              {s.matricNumber ? ` — ${s.matricNumber}` : ""}
            </option>
          ))}
        </select>
        <Link
          href={`/classes/${classId}/preview/${studentId}` as Route}
          className="btn btn-primary h-10 shrink-0"
        >
          <Icon name="user" size={16} /> View profile
        </Link>
      </div>
    </div>
  );
}

/** Lecturer assigns a course, optionally with a due date and a trial
    budget (1–10; blank means the default 3). */
export function AssignCourseForm({
  classId,
  courses,
}: {
  classId: string;
  courses: { slug: string; title: string; lessonCount: number; status: CourseStatus }[];
}) {
  const toast = useToast();
  // Default to the first AVAILABLE course — courses[0] can be a "soon"
  // or "unpublished" course, and assigning one 404s for students.
  const available = courses.filter((c) => c.status === "available");
  const [slug, setSlug] = useState(available[0]?.slug ?? "");
  const [due, setDue] = useState("");
  const [trials, setTrials] = useState("");
  const [pending, start] = useTransition();

  if (courses.length === 0) {
    return (
      <p className="text-sm text-muted">
        Every course in the catalog is already assigned to this class.
      </p>
    );
  }

  if (available.length === 0) {
    const soonCount = courses.filter((c) => c.status === "soon").length;
    const unpublishedCount = courses.length - soonCount;
    return (
      <p className="text-sm text-muted">
        No course can be assigned right now — the remaining{" "}
        {courses.length === 1 ? "course is" : "courses are"}{" "}
        {soonCount > 0 && unpublishedCount > 0
          ? "coming soon or not published yet"
          : soonCount > 0
            ? "coming soon"
            : "not published yet"}
        .{unpublishedCount > 0
          ? " Run Publish reference content in Settings to make an unpublished course available, then assign it."
          : " Check back once a course is ready."}
      </p>
    );
  }

  function submit() {
    if (!slug || pending) return;
    let maxTrials: number | null = null;
    if (trials.trim() !== "") {
      const parsed = Number(trials);
      if (
        !Number.isInteger(parsed) ||
        parsed < CLASS_TEST_TRIALS_MIN ||
        parsed > CLASS_TEST_TRIALS_MAX
      ) {
        toast.error(
          "Trials must be a whole number",
          `Enter ${CLASS_TEST_TRIALS_MIN}–${CLASS_TEST_TRIALS_MAX}, or leave it blank for the usual ${CLASS_TEST_MAX_TRIALS}.`,
        );
        return;
      }
      maxTrials = parsed;
    }
    start(async () => {
      const res = await assignCourseAction(classId, slug, due || null, maxTrials);
      if (res.ok) {
        toast.success("Course assigned");
        setDue("");
        setTrials("");
      } else {
        toast.error("Could not assign the course", res.error);
      }
    });
  }

  const field =
    "h-11 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-end">
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted">Course</span>
          <select
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className={field}
            aria-label="Course to assign"
          >
            {courses.map((c) => (
              <option key={c.slug} value={c.slug} disabled={c.status !== "available"}>
                {c.title} — {c.lessonCount} lessons
                {c.status === "soon"
                  ? " (coming soon — can't assign yet)"
                  : c.status === "unpublished"
                    ? " (not published yet — publish it first)"
                    : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Due date (optional)</span>
          <input
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            aria-label="Due date (optional)"
            className={`${field} sm:w-44`}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">
            Trials (optional, default {CLASS_TEST_MAX_TRIALS})
          </span>
          <input
            type="number"
            value={trials}
            onChange={(e) => setTrials(e.target.value)}
            min={CLASS_TEST_TRIALS_MIN}
            max={CLASS_TEST_TRIALS_MAX}
            step={1}
            inputMode="numeric"
            placeholder={`Trials (${CLASS_TEST_MAX_TRIALS})`}
            aria-label="Trials allowed (optional, default 3)"
            className={`${field} sm:w-28`}
          />
        </label>
        <button
          type="button"
          onClick={submit}
          disabled={!slug || pending}
          className="btn btn-primary h-11 w-full shrink-0 disabled:opacity-60 sm:w-auto"
        >
          <Icon name={pending ? "activity" : "plus"} size={16} className={pending ? "animate-spin" : ""} />
          {pending ? "Assigning…" : "Assign"}
        </button>
      </div>
      <p className="text-xs text-muted">
        Leave the due date blank for no deadline. Leave trials blank for the usual{" "}
        {CLASS_TEST_MAX_TRIALS} — enter {CLASS_TEST_TRIALS_MIN}–{CLASS_TEST_TRIALS_MAX} to set a
        different budget. Courses marked coming soon or not published can&apos;t be assigned
        yet — students would hit a dead page.
      </p>
    </div>
  );
}

/** Lecturer sets or clears an assignment's due date, in place. On a phone
    the trigger is a full-width row that shows the date it holds; the editor
    stacks its input above full-width Save / Clear / Cancel buttons. */
export function DueDateEditButton({
  classId,
  courseSlug,
  dueAt,
}: {
  classId: string;
  courseSlug: string;
  dueAt: string | null;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [due, setDue] = useState(dueAt ? dueAt.slice(0, 10) : "");
  const [pending, start] = useTransition();
  // Which button started the save — Save and Clear share one `pending`
  // flag, so only the tapped button flips its label/spinner.
  const [pendingAction, setPendingAction] = useState<"save" | "clear" | null>(null);

  function save(next: string | null) {
    setPendingAction(next === null ? "clear" : "save");
    start(async () => {
      const res = await setAssignmentDueDateAction(classId, courseSlug, next);
      if (res.ok) {
        toast.success(next ? "Due date set" : "Due date cleared");
        setEditing(false);
      } else {
        toast.error("Could not change the due date", res.error);
      }
      setPendingAction(null);
    });
  }

  if (!editing) {
    const label = formatDue(dueAt);
    return (
      <button
        type="button"
        onClick={() => {
          setDue(dueAt ? dueAt.slice(0, 10) : "");
          setEditing(true);
        }}
        className="btn btn-ghost h-11 w-full justify-start disabled:opacity-60"
      >
        <Icon name="clock" size={16} className="shrink-0 text-muted" />
        <span className="min-w-0 truncate">
          {label ? `Due date · ${label}` : "Set due date"}
        </span>
      </button>
    );
  }

  const field =
    "h-11 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
  return (
    <div className="space-y-2 sm:col-span-3">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Due date</span>
        <input
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          aria-label="Due date"
          className={field}
        />
      </label>
      <p className="text-xs text-muted">
        A due date is a deadline — after it passes the class test closes. Students keep their
        best score; move the date to reopen it.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => save(due || null)}
          disabled={pending}
          className="btn btn-primary h-11 flex-1 disabled:opacity-60"
        >
          {pending && pendingAction === "save" ? "Saving…" : "Save"}
        </button>
        {dueAt ? (
          <button
            type="button"
            onClick={() => save(null)}
            disabled={pending}
            className="btn btn-ghost h-11 flex-1 disabled:opacity-60"
          >
            {pending && pendingAction === "clear" ? (
              <>
                <Icon name="activity" size={16} className="animate-spin" /> Clearing…
              </>
            ) : (
              "Clear"
            )}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={pending}
          className="btn btn-ghost h-11 flex-1 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function formatDue(dueAt: string | null): string | null {
  if (!dueAt) return null;
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Lecturer sets or clears an assignment's trial budget, in place.
    Mirrors the due-date editor: a number from 1 to 10, or back to the
    default 3. Students keep the trials they already used — lowering the
    budget below the trials used leaves them exhausted until it is
    raised again. On a phone the trigger is a full-width row that shows
    the budget it holds; the editor stacks its input above full-width
    Save / Default (3) / Cancel buttons. */
export function TrialsEditButton({
  classId,
  courseSlug,
  maxTrials,
}: {
  classId: string;
  courseSlug: string;
  maxTrials: number;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [trials, setTrials] = useState(String(maxTrials));
  const [pending, start] = useTransition();
  // Which button started the save — Save and Default (3) share one
  // `pending` flag, so only the tapped button flips its label/spinner.
  const [pendingAction, setPendingAction] = useState<"save" | "reset" | null>(null);

  function save(next: number | null) {
    if (
      next != null &&
      (!Number.isInteger(next) ||
        next < CLASS_TEST_TRIALS_MIN ||
        next > CLASS_TEST_TRIALS_MAX)
    ) {
      toast.error(
        "Trials must be a whole number",
        `Enter ${CLASS_TEST_TRIALS_MIN}–${CLASS_TEST_TRIALS_MAX}.`,
      );
      return;
    }
    setPendingAction(next === null ? "reset" : "save");
    start(async () => {
      const res = await setAssignmentTrialsAction(classId, courseSlug, next);
      if (res.ok) {
        toast.success(
          next == null ? "Trials reset to the usual 3" : `Trials set to ${next}`,
        );
        setEditing(false);
      } else {
        toast.error("Could not change the trials", res.error);
      }
      setPendingAction(null);
    });
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setTrials(String(maxTrials));
          setEditing(true);
        }}
        className="btn btn-ghost h-11 w-full justify-start disabled:opacity-60"
      >
        <Icon name="refresh" size={16} className="shrink-0 text-muted" />
        <span className="min-w-0 truncate">
          Trials · {maxTrials} {maxTrials === 1 ? "trial" : "trials"}
        </span>
      </button>
    );
  }

  const field =
    "h-11 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
  return (
    <div className="space-y-2 sm:col-span-3">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">
          Trials allowed — {CLASS_TEST_TRIALS_MIN} to {CLASS_TEST_TRIALS_MAX}
        </span>
        <input
          type="number"
          value={trials}
          onChange={(e) => setTrials(e.target.value)}
          min={CLASS_TEST_TRIALS_MIN}
          max={CLASS_TEST_TRIALS_MAX}
          step={1}
          inputMode="numeric"
          aria-label="Trials allowed"
          className={field}
        />
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => save(trials.trim() === "" ? null : Number(trials))}
          disabled={pending}
          className="btn btn-primary h-11 flex-1 disabled:opacity-60"
        >
          {pending && pendingAction === "save" ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => save(null)}
          disabled={pending}
          className="btn btn-ghost h-11 flex-1 disabled:opacity-60"
        >
          {pending && pendingAction === "reset" ? (
            <>
              <Icon name="activity" size={16} className="animate-spin" /> Resetting…
            </>
          ) : (
            "Default (3)"
          )}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={pending}
          className="btn btn-ghost h-11 flex-1 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
      <p className="text-xs text-muted">
        Students keep the trials they already used — lowering the budget below the trials
        used leaves them exhausted until it is raised again.
      </p>
    </div>
  );
}

/** Lecturer shares or hides the class leaderboard (2026-12-06). Off — the
    default — means students see nothing of the leaderboard: no link, no
    page, no data, and the class counts towards no overall board. On means
    students see the class leaderboard (their own row only) and the class
    counts towards Overall best. The lecturer still previews the class
    board while it is off. */
export function LeaderboardVisibilityToggle({
  classId,
  visible,
}: {
  classId: string;
  visible: boolean;
}) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [state, setState] = useState(visible);

  function flip() {
    const next = !state;
    start(async () => {
      const res = await setLeaderboardVisibleAction(classId, next);
      if (res.ok) {
        setState(next);
        toast.success(
          next ? "Leaderboard shared with students" : "Leaderboard hidden from students",
        );
      } else {
        toast.error("Could not change the leaderboard setting", res.error);
      }
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">
          {state ? "Leaderboard shared" : "Leaderboard hidden"}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={state}
          aria-label="Share the leaderboard with students"
          onClick={flip}
          disabled={pending}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
            state ? "bg-primary" : "bg-surface-2"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${
              state ? "left-[22px]" : "left-0.5"
            }`}
          />
        </button>
      </div>
      <p className="text-xs text-muted">
        {state
          ? "Students see the class leaderboard — their own row only — and this class counts towards Overall best."
          : "Students see no leaderboard link or page for this class, and it counts towards no overall board. You can still preview the board yourself."}
      </p>
      {pending ? <p className="text-xs text-muted">Saving…</p> : null}
    </div>
  );
}

/** Lecturer removes one student from the roster. On a phone the trigger
    is a full-width 44px row in the card's Manage section, mirroring the
    unassign row — the old h-8 button next to the name was too small to
    tap reliably. The confirm dialog is unchanged. */
export function MemberRemoveButton({
  classId,
  userId,
  name,
}: {
  classId: string;
  userId: string;
  name: string;
}) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  function remove() {
    setConfirming(false);
    start(async () => {
      const res = await removeClassMemberAction(classId, userId);
      if (res.ok) toast.success("Member removed");
      else toast.error("Could not remove the member", res.error);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={pending}
        className="btn btn-ghost h-11 w-full justify-start text-danger disabled:opacity-60"
      >
        <Icon name="x" size={16} className="shrink-0" />
        {pending ? "Removing…" : "Remove student"}
      </button>
      <ConfirmDialog
        open={confirming}
        title="Remove this student?"
        description={`${name} will lose access to this class. Their own Learn progress is untouched, and their class test results stay on the class record — if they rejoin, the same trial budget comes back.`}
        confirmLabel="Remove"
        onClose={() => setConfirming(false)}
        onConfirm={remove}
        pending={pending}
      />
    </>
  );
}

/** Lecturer unassigns a course from the class. */
export function AssignmentRemoveButton({
  classId,
  courseSlug,
  title,
}: {
  classId: string;
  courseSlug: string;
  title: string;
}) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  function remove() {
    setConfirming(false);
    start(async () => {
      const res = await unassignCourseAction(classId, courseSlug);
      if (res.ok) toast.success("Course unassigned");
      else toast.error("Could not unassign the course", res.error);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={pending}
        className="btn btn-ghost h-11 w-full justify-start text-danger disabled:opacity-60"
      >
        <Icon name="x" size={16} className="shrink-0" />
        {pending ? "Removing…" : "Unassign course"}
      </button>
      <ConfirmDialog
        open={confirming}
        title="Unassign this course?"
        description={`"${title}" leaves the class. Students keep the progress they already made in Learn, and their class test results stay on record — re-assigning the course starts it again with the default 3 trials.`}
        confirmLabel="Unassign"
        onClose={() => setConfirming(false)}
        onConfirm={remove}
        pending={pending}
      />
    </>
  );
}

/** Any member except the creator leaves the class. */
export function LeaveClassButton({ classId }: { classId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  async function leave() {
    if (status !== "idle") return;
    setConfirming(false);
    setStatus("busy");
    const res = await leaveClassAction(classId);
    if (res.ok) {
      toast.success("You left the class");
      setStatus("done");
      router.push("/classes" as Route);
    } else {
      toast.error("Could not leave the class", res.error);
      setStatus("idle");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={pending}
        className="btn btn-ghost h-10 disabled:opacity-60"
      >
        {status === "done" ? "Left — going back…" : status === "busy" ? "Leaving…" : "Leave class"}
      </button>
      <ConfirmDialog
        open={confirming}
        title="Leave this class?"
        description="You will lose access to its assignments and roster. Your own Learn progress is untouched — rejoin any time with the code."
        confirmLabel="Leave"
        onClose={() => setConfirming(false)}
        onConfirm={leave}
        pending={pending}
      />
    </>
  );
}

/** The creator deletes the class. */
export function DeleteClassButton({ classId }: { classId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  // Plain useState, not useTransition (see LeaveClassButton above).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  async function remove() {
    if (status !== "idle") return;
    setConfirming(false);
    setStatus("busy");
    const res = await deleteClassAction(classId);
    if (res.ok) {
      toast.success("Class deleted");
      setStatus("done");
      router.push("/classes" as Route);
    } else {
      toast.error("Could not delete the class", res.error);
      setStatus("idle");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={pending}
        className="btn btn-ghost h-10 text-danger disabled:opacity-60"
      >
        {status === "done" ? "Deleted — going back…" : status === "busy" ? "Deleting…" : "Delete class"}
      </button>
      <ConfirmDialog
        open={confirming}
        title="Delete this class?"
        description="Members and assignments go with it. Students keep their own Learn progress — only the class itself is deleted."
        confirmLabel="Delete"
        onClose={() => setConfirming(false)}
        onConfirm={remove}
        pending={pending}
      />
    </>
  );
}
