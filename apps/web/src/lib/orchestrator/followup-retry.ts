/**
 * One automatic retry for a follow-up POST.
 *
 * The orchestrator is a separate Render service on the free tier: it
 * sleeps after idle, and a first request after idle can fail outright
 * (a dropped request / brief 502) while the immediate retry succeeds
 * — live 2026-12-04: the first "check this beam in shear" follow-up
 * failed with "could not answer", the manual retry seconds later
 * worked. This absorbs exactly that transient: one retry, then the
 * honest error stands. It never retries a successful answer, and the
 * follow-up POST is side-effect-free (classify + validate + narrate
 * only; saving a variation goes through a separate action), so a
 * retried request cannot double-apply anything.
 *
 * Pure and injectable so the smoke can prove it without the network:
 * the caller passes the single attempt; the helper runs it, waits
 * `delayMs` on failure, and runs it once more.
 */
export async function attemptWithOneRetry<T>(
  attempt: () => Promise<T>,
  delayMs = 3000,
): Promise<T> {
  try {
    return await attempt();
  } catch {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return attempt();
  }
}
