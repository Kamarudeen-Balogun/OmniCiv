import type { CalculationQuestion, TheoryQuestion } from "@/lib/data/learn";
import { EXAM_THEORY as STRUCTURES_THEORY, EXAM_CALC as STRUCTURES_CALC } from "@/lib/data/exam-questions-structures";
import { EXAM_THEORY as GEOTECH_THEORY, EXAM_CALC as GEOTECH_CALC } from "@/lib/data/exam-questions-geotechnical";
import {
  EXAM_THEORY as WATER_SURVEYING_THEORY,
  EXAM_CALC as WATER_SURVEYING_CALC,
} from "@/lib/data/exam-questions-water-surveying";

/**
 * Track-exam question banks, merged from the per-track authoring files.
 * Authored in code (like the course quiz banks), synced to
 * learning_paths.exam_theory / exam_calc by Publish reference content.
 * The exam draw reads the LIVE copy via fetchCourse (see lib/db/courses.ts);
 * these code maps are the authoring source and the smoke-test source.
 */
export const EXAM_THEORY: Record<string, TheoryQuestion[]> = {
  ...STRUCTURES_THEORY,
  ...GEOTECH_THEORY,
  ...WATER_SURVEYING_THEORY,
};

export const EXAM_CALC: Record<string, CalculationQuestion[]> = {
  ...STRUCTURES_CALC,
  ...GEOTECH_CALC,
  ...WATER_SURVEYING_CALC,
};

export function theoryFor(courseId: string): TheoryQuestion[] {
  return EXAM_THEORY[courseId] ?? [];
}

export function calcFor(courseId: string): CalculationQuestion[] {
  return EXAM_CALC[courseId] ?? [];
}
