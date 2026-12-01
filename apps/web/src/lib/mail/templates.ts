/**
 * Branded mail — the same look as the Supabase Auth templates in
 * supabase/email-templates/ (confirm-signup + reset-password): OmniCiv
 * wordmark with the green accent, blue button, table layout with inline
 * styles, hidden preheader, raw link under the button, footer naming the
 * sender. App-sent mail (invites, notifications) goes through here so it
 * matches the auth mail; the plain-text body is always kept as the
 * fallback for clients that do not render HTML.
 */

const SITE_URL = "https://omniciv-web.onrender.com";
const SENDER_LINE = "OmniCiv · Sent from noreply@send.codeflowx.dev";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function brandedMail(input: {
  preheader: string;
  heading: string;
  /** HTML body paragraphs (already escaped where needed — pass plain text through escapeHtml, or trusted markup). */
  bodyHtml: string;
  buttonLabel?: string;
  buttonUrl?: string;
  /** Plain-text body, kept as the fallback. */
  text: string;
}): { html: string; text: string } {
  const button =
    input.buttonLabel && input.buttonUrl
      ? `
            <tr>
              <td align="center" style="padding:24px 32px 8px 32px;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="background-color:#1f6feb;border-radius:8px;">
                      <a href="${escapeHtml(input.buttonUrl)}" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">${escapeHtml(input.buttonLabel)}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 8px 32px;">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">If the button doesn&rsquo;t work, paste this link into your browser:</p>
                <p style="margin:8px 0 0 0;font-size:13px;line-height:1.6;word-break:break-all;"><a href="${escapeHtml(input.buttonUrl)}" style="color:#1f6feb;">${escapeHtml(input.buttonUrl)}</a></p>
              </td>
            </tr>`
      : "";
  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(input.heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(input.preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">
            <tr>
              <td style="padding:32px 32px 8px 32px;">
                <p style="margin:0;font-size:22px;font-weight:700;letter-spacing:-0.02em;">OmniCiv<span style="color:#0e9f6e;">.</span></p>
                <p style="margin:6px 0 0 0;font-size:13px;color:#64748b;">Verifiable civil engineering calculations</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 8px 32px;">
                <h1 style="margin:0;font-size:20px;font-weight:700;">${escapeHtml(input.heading)}</h1>
                ${input.bodyHtml}
              </td>
            </tr>${button}
            <tr>
              <td style="padding:24px 32px 32px 32px;">
                <hr style="border:none;border-top:1px solid #e2e8f0;margin:0 0 16px 0;" />
                <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">${escapeHtml(SENDER_LINE)} &middot; <a href="${SITE_URL}" style="color:#64748b;">omniciv-web.onrender.com</a></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  return { html, text: input.text };
}

/** One body paragraph in the branded template's type scale. */
export function mailParagraph(text: string): string {
  return `<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;">${escapeHtml(text)}</p>`;
}
