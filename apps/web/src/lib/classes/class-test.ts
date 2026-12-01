/**
 * Class-test trial budget — pure rules, no database here.
 *
 * Owner's rule (2026-12-01): a class test has a maximum of THREE trials.
 * The cap applies only where the lecturer assigned the test; the personal
 * (non-class) test stays unlimited. A trial is used when the student
 * submits the test — opening it costs nothing.
 */

export const CLASS_TEST_MAX_TRIALS = 3;

/** Trials still available from the number already used. Never negative. */
export function classTrialsLeft(attemptsUsed: number): number {
  return Math.max(0, CLASS_TEST_MAX_TRIALS - Math.max(0, attemptsUsed));
}

/** True once the student has used all three trials. */
export function classTrialsExhausted(attemptsUsed: number): boolean {
  return attemptsUsed >= CLASS_TEST_MAX_TRIALS;
}

/** The message a student sees when the 4th submission is refused. */
export function classTrialsExhaustedMessage(className: string): string {
  return (
    `You have used all 3 trials for this class test in “${className}”. ` +
    "Your best score stands — ask your lecturer if you need another trial."
  );
}
