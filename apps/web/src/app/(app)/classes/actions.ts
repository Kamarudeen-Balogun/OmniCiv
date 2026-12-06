"use server";

import { revalidatePath } from "next/cache";
import {
  assignCourse,
  createClass,
  deleteClass,
  joinClass,
  leaveClass,
  removeClassMember,
  setAssignmentDueDate,
  setAssignmentTrials,
  setLeaderboardVisible,
  unassignCourse,
  type CreateClassResult,
  type JoinClassResult,
  type SimpleResult,
} from "@/lib/db/classes";

/** Create a class from the /classes/new form. */
export async function createClassAction(input: {
  name: string;
  institution?: string;
  term?: string;
}): Promise<CreateClassResult> {
  const res = await createClass(input);
  if (res.ok) revalidatePath("/classes", "layout");
  return res;
}

/** Join a class with its code + identity, from the /classes list or /classes/join. */
export async function joinClassAction(
  code: string,
  identity: { fullName: string; matricNumber: string },
): Promise<JoinClassResult> {
  const res = await joinClass(code, identity);
  if (res.ok) revalidatePath("/classes", "layout");
  return res;
}

/** Leave a class (any member except its creator). */
export async function leaveClassAction(classId: string): Promise<SimpleResult> {
  const res = await leaveClass(classId);
  if (res.ok) revalidatePath("/classes", "layout");
  return res;
}

/** Lecturer removes a member from a class. */
export async function removeClassMemberAction(
  classId: string,
  targetUserId: string,
): Promise<SimpleResult> {
  const res = await removeClassMember(classId, targetUserId);
  if (res.ok) revalidatePath(`/classes/${classId}`);
  return res;
}

/** Delete a class (its creator only). */
export async function deleteClassAction(classId: string): Promise<SimpleResult> {
  const res = await deleteClass(classId);
  if (res.ok) revalidatePath("/classes", "layout");
  return res;
}

/** Lecturer assigns a course to a class, optionally with a due date and a
    trial budget (1–10; blank means the default 3). */
export async function assignCourseAction(
  classId: string,
  courseSlug: string,
  dueAt: string | null,
  maxTrials?: number | null,
): Promise<SimpleResult> {
  const res = await assignCourse(classId, courseSlug, dueAt, maxTrials);
  if (res.ok) revalidatePath(`/classes/${classId}`);
  return res;
}

/** Lecturer unassigns a course. Students keep their own progress. */
export async function unassignCourseAction(
  classId: string,
  courseSlug: string,
): Promise<SimpleResult> {
  const res = await unassignCourse(classId, courseSlug);
  if (res.ok) revalidatePath(`/classes/${classId}`);
  return res;
}

/** Lecturer sets or clears an assignment's due date. */
export async function setAssignmentDueDateAction(
  classId: string,
  courseSlug: string,
  dueAt: string | null,
): Promise<SimpleResult> {
  const res = await setAssignmentDueDate(classId, courseSlug, dueAt);
  if (res.ok) revalidatePath(`/classes/${classId}`);
  return res;
}

/** Lecturer sets an assignment's trial budget (1–10), or clears it back
    to the default 3. Students keep their trials already used. */
export async function setAssignmentTrialsAction(
  classId: string,
  courseSlug: string,
  maxTrials: number | null,
): Promise<SimpleResult> {
  const res = await setAssignmentTrials(classId, courseSlug, maxTrials);
  if (res.ok) revalidatePath(`/classes/${classId}`);
  return res;
}

/** Lecturer turns the class leaderboard on or off for students. Off
    (the default) hides the leaderboard from students entirely — no link,
    no page, no data; the overall-best board ignores the class too. */
export async function setLeaderboardVisibleAction(
  classId: string,
  visible: boolean,
): Promise<SimpleResult> {
  const res = await setLeaderboardVisible(classId, visible);
  if (res.ok) {
    revalidatePath(`/classes/${classId}`);
    revalidatePath("/classes", "layout");
  }
  return res;
}
