import "server-only";

/**
 * Outgoing mail via Resend — the same provider the owner's other product
 * (IMAT) already uses, on the verified codeflowx.dev domain.
 *
 * Best-effort by design: when RESEND_API_KEY is not configured (or the
 * send fails), sendMail returns { sent: false } and the caller falls back
 * to showing the user a link to share instead. Mail is never load-bearing
 * for an invite or a notification — the in-app record always exists first.
 */

const RESEND_API = "https://api.resend.com/emails";
const SENDER = "OmniCiv <noreply@send.codeflowx.dev>";

export async function isMailConfigured(): Promise<boolean> {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendMail(input: {
  to: string;
  subject: string;
  text: string;
  /** Branded HTML body; when present it is sent alongside the plain text. */
  html?: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  try {
    const res = await fetch(RESEND_API, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        from: SENDER,
        to: input.to,
        subject: input.subject,
        text: input.text,
        ...(input.html ? { html: input.html } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
