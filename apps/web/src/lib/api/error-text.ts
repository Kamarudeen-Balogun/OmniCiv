/**
 * Readable text for a v1 API error body — the v1 shape is
 * `{ error: { code, message, details? } }`, and interpolating `data.error`
 * straight into a string renders "[object Object]". Never let that reach
 * the screen: pull the message out, fall back to the code, then to a plain
 * "no detail given" — never the stringified object.
 */
export function apiErrorText(data: unknown): string {
  if (!data || typeof data !== "object") return "no detail given";
  const body = data as { error?: unknown; message?: unknown };
  const err = body.error;
  if (typeof err === "string" && err.trim()) return err;
  if (err && typeof err === "object") {
    const nested = err as { message?: unknown; code?: unknown };
    if (typeof nested.message === "string" && nested.message.trim()) {
      return nested.message;
    }
    if (typeof nested.code === "string" && nested.code.trim()) {
      return nested.code;
    }
  }
  if (typeof body.message === "string" && body.message.trim()) {
    return body.message;
  }
  return "no detail given";
}
