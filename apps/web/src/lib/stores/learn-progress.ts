"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Learn-mode progress — which lessons are done, best test score, points earned,
 * and whether each course is passed. Persisted per-browser (localStorage) so the
 * flow is fully functional today; it mirrors the eventual `learn_progress` table
 * and will move server-side when learning is wired to the DB.
 *
 * Scoring is plain deterministic arithmetic done here from the fixed answer key
 * — never an LLM — and the results screen shows the full breakdown, keeping the
 * "every number shows its work" guarantee.
 */
export type CourseProgress = {
  completedLessons: string[];
  bestScorePct: number | null;
  bestPoints: number;
  passed: boolean;
  attempts: number;
};

const EMPTY: CourseProgress = {
  completedLessons: [],
  bestScorePct: null,
  bestPoints: 0,
  passed: false,
  attempts: 0,
};

type LearnState = {
  byCourse: Record<string, CourseProgress>;
  completeLesson: (courseId: string, lessonId: string) => void;
  recordAttempt: (courseId: string, pct: number, points: number, passed: boolean) => void;
  /** Retake the course: clear lesson completion + pass flag (best score kept). */
  retakeCourse: (courseId: string) => void;
};

function withCourse(
  state: LearnState,
  courseId: string,
  update: (c: CourseProgress) => CourseProgress,
): Record<string, CourseProgress> {
  const current = state.byCourse[courseId] ?? EMPTY;
  return { ...state.byCourse, [courseId]: update(current) };
}

export const useLearnProgress = create<LearnState>()(
  persist(
    (set) => ({
      byCourse: {},
      completeLesson: (courseId, lessonId) =>
        set((s) => ({
          byCourse: withCourse(s, courseId, (c) =>
            c.completedLessons.includes(lessonId)
              ? c
              : { ...c, completedLessons: [...c.completedLessons, lessonId] },
          ),
        })),
      recordAttempt: (courseId, pct, points, passed) =>
        set((s) => ({
          byCourse: withCourse(s, courseId, (c) => ({
            ...c,
            attempts: c.attempts + 1,
            bestScorePct: c.bestScorePct == null ? pct : Math.max(c.bestScorePct, pct),
            bestPoints: Math.max(c.bestPoints, points),
            passed: c.passed || passed,
          })),
        })),
      retakeCourse: (courseId) =>
        set((s) => ({
          byCourse: withCourse(s, courseId, (c) => ({
            ...c,
            completedLessons: [],
            passed: false,
          })),
        })),
    }),
    { name: "omniciv-learn-progress" },
  ),
);

/** Read a single course's progress (falls back to an empty record). */
export function useCourseProgress(courseId: string): CourseProgress {
  return useLearnProgress((s) => s.byCourse[courseId] ?? EMPTY);
}

/**
 * True once the client has mounted. Persisted state only exists in the browser,
 * so components gate real progress on this and render the deterministic
 * "unstarted" baseline during SSR + first paint — no hydration mismatch.
 */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
