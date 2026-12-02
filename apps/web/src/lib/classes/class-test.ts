/**
 * Class-test trial budget — pure rules, no database here.
 *
 * Owner's rule (2026-12-01, extended 2026-12-02): a class test has a
 * maximum number of trials set by the lecturer for that assignment;
 * when the lecturer sets nothing the default is THREE. The cap applies
 * only where the lecturer assigned the test; the personal (non-class)
 * test stays unlimited. A trial is used when the student submits the
 * test — opening it costs nothing.
 *
 * The per-assignment max lives on class_assignments.max_trials (NULL =
 * default). These helpers take the raw stored value and resolve it: a
 * whole number from 1 to 10 is used as-is, anything else (null,
 * missing, out of range, non-integer) means the default 3 — so every
 * assignment made before the setting existed behaves exactly as today.
 * Lowering the max below the trials already used means exhausted (0
 * left); raising it re-opens trials.
 */

/** Default trials when the lecturer sets nothing. */
export const CLASS_TEST_MAX_TRIALS = 3;

/** The range a lecturer may set (1–10). */
export const CLASS_TEST_TRIALS_MIN = 1;
export const CLASS_TEST_TRIALS_MAX = 10;

/** The effective trial budget for an assignment: the lecturer's setting
 *  when it is a whole number from 1 to 10, else the default 3. */
export function resolveMaxTrials(raw: number | null | undefined): number {
  if (
    typeof raw === "number" &&
    Number.isInteger(raw) &&
    raw >= CLASS_TEST_TRIALS_MIN &&
    raw <= CLASS_TEST_TRIALS_MAX
  ) {
    return raw;
  }
  return CLASS_TEST_MAX_TRIALS;
}

/** True when a value is a usable lecturer setting (whole number 1–10). */
export function isValidMaxTrials(raw: unknown): raw is number {
  return (
    typeof raw === "number" &&
    Number.isInteger(raw) &&
    raw >= CLASS_TEST_TRIALS_MIN &&
    raw <= CLASS_TEST_TRIALS_MAX
  );
}

/** Trials still available from the number already used. Never negative. */
export function classTrialsLeft(
  attemptsUsed: number,
  maxTrials: number | null | undefined = CLASS_TEST_MAX_TRIALS,
): number {
  return Math.max(0, resolveMaxTrials(maxTrials) - Math.max(0, attemptsUsed));
}

/** True once the student has used all the trials this assignment allows. */
export function classTrialsExhausted(
  attemptsUsed: number,
  maxTrials: number | null | undefined = CLASS_TEST_MAX_TRIALS,
): boolean {
  return attemptsUsed >= resolveMaxTrials(maxTrials);
}

/** The message a student sees when the next submission is refused. */
export function classTrialsExhaustedMessage(
  className: string,
  maxTrials: number | null | undefined = CLASS_TEST_MAX_TRIALS,
): string {
  const max = resolveMaxTrials(maxTrials);
  return (
    `You have used all ${max} ${max === 1 ? "trial" : "trials"} for this class test in “${className}”. ` +
    "Your best score stands — ask your lecturer if you need another trial."
  );
}
