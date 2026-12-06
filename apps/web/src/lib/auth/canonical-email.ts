/**
 * Signup email identity: canonicalisation + disposable-mail guard.
 *
 * THE HOLE (found 2026-12-05, proven live): one person could open
 * unlimited accounts from a single inbox, because Supabase Auth keys
 * accounts by the email string EXACTLY as typed. Gmail delivers
 * `mide85356+1@gmail.com` to `mide85356@gmail.com` — the confirmation
 * code arrives, the account confirms, and the platform now has two
 * accounts for one person. Dots are the same trick on Gmail
 * (`m.i.d.e@gmail.com` == `mide@gmail.com`). A disposable inbox is the
 * other free route: the verification mail arrives, the account confirms,
 * the inbox is forgotten.
 *
 * THE FIX: reduce every address to the inbox its provider actually
 * delivers to, and key one account per canonical inbox:
 *   - lowercase + trim (every provider treats case as the same inbox);
 *   - drop everything from the first `+` to the `@` (plus-addressing is
 *     supported by nearly every provider — Gmail, Outlook, Fastmail…);
 *   - for Gmail only (`gmail.com` / `googlemail.com`): drop dots and
 *     fold `googlemail.com` → `gmail.com` (Google documents that dots
 *     don't matter in personal Gmail; for a work/school Google domain
 *     they do — but those aren't gmail.com addresses). Dots are
 *     significant everywhere else: `j.smith@` and `jsmith@` are two
 *     different people at any other provider, so they are left alone.
 *   - store the canonical form in `public.email_identities` (unique),
 *     beside the address as typed — mail still goes to what the user
 *     gave; the canonical form is the identity key only.
 *
 * Disposable inboxes are refused at the form (a curated blocklist of
 * the well-known throwaway domains, matched on the domain and any
 * subdomain of it). The list goes stale — throwaway services mint new
 * domains constantly — so it is a first line, not a guarantee; refresh
 * it when a new service shows up. Deliberately NOT blocked: privacy
 * relays (Apple Hide My Email, Firefox Relay, DuckDuckGo) — they
 * forward to a real inbox and give one alias per person, which is fine
 * for one-account-per-inbox.
 *
 * Pure functions, no `server-only`, no DB imports — the smoke test runs
 * this file under plain Node (same pattern as lib/rate-limit.ts).
 */

/**
 * The inbox an address actually delivers to. `mide85356+1@gmail.com`,
 * `m.i.d.e@gmail.com` and `MIDE85356@googlemail.com` all become
 * `mide85356@gmail.com`; `jane+news@outlook.com` becomes
 * `jane@outlook.com` (tag dropped, dots kept — Outlook dots matter).
 */
export function canonicalEmail(email: string): string {
  const cleaned = (email ?? "").trim().toLowerCase();
  const at = cleaned.lastIndexOf("@");
  if (at <= 0) return cleaned;
  const rawLocal = cleaned.slice(0, at);
  const domain = cleaned.slice(at + 1);
  if (!rawLocal || !domain) return cleaned;
  const local = rawLocal.split("+", 1)[0];
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return `${local.replace(/\./g, "")}@gmail.com`;
  }
  return `${local}@${domain}`;
}

/**
 * Well-known disposable / throwaway-mail domains. Curated from the
 * services that hand out a working inbox with no registration
 * (Mailinator, YOPmail, 10 Minute Mail, Guerrilla Mail, temp-mail,
 * mail.tm, GetNada, Mohmal and their long tail). Refresh when a new
 * service shows up — the list is the first line, not the whole defence.
 */
export const DISPOSABLE_DOMAINS: readonly string[] = [
  // Mailinator family
  "mailinator.com",
  "mailinator.net",
  "gishpuppy.com",
  "thisisnotmyrealemail.com",
  // YOPmail
  "yopmail.com",
  "yopmail.net",
  "yopmail.fr",
  // 10 Minute Mail
  "10minutemail.com",
  "10minutemail.net",
  "20minutemail.com",
  // Guerrilla Mail
  "guerrillamail.com",
  "guerrillamail.net",
  // temp-mail
  "temp-mail.org",
  "temp-mail.com",
  "mail.tm",
  // GetNada / Mohmal / TempMail
  "getnada.com",
  "mohmal.com",
  "tempmail.com",
  "tempmail.net",
  "tempmail.org",
  "tempemail.com",
  "tempemail.net",
  "tempinbox.com",
  "tempail.com",
  // TrashMail / Dispostable / Maildrop
  "trashmail.com",
  "trashmail.net",
  "trashmail.org",
  "trash-mail.com",
  "dispostable.com",
  "maildrop.cc",
  "dropmail.me",
  // SpamGourmet / spam boxes
  "spamgourmet.com",
  "spambox.us",
  "spam4.me",
  "spambog.com",
  "spambog.net",
  "mailforspam.com",
  // Fake / throwaway inboxes
  "fakeinbox.com",
  "mintemail.com",
  "mailnesia.com",
  "incognitomail.com",
  "mytemp.email",
  "throwawaymail.com",
  "deadaddress.com",
  "jetable.org",
  "emailondeck.com",
  "mailcatch.com",
  "sharklasers.com",
  "luxusmail.com",
  "anonymbox.com",
  "moakt.com",
  "tmpmail.org",
  "binkmail.com",
  "objectmail.com",
  "proxymail.eu",
  "rcpt.at",
  "wegwerfmail.de",
  "wegwerfmail.com",
  "e4ward.com",
  "mailnull.com",
  "pookmail.com",
  "mailmetrash.com",
];

/** True when the address is on a known throwaway-mail domain (or any
 *  subdomain of one, e.g. `x.sub.mailinator.com`). Privacy relays are
 *  deliberately absent from the list — see the file header. */
export function isDisposableEmail(email: string): boolean {
  const cleaned = (email ?? "").trim().toLowerCase();
  const at = cleaned.lastIndexOf("@");
  if (at <= 0) return false;
  const domain = cleaned.slice(at + 1);
  if (!domain) return false;
  return DISPOSABLE_DOMAINS.some(
    (d) => domain === d || domain.endsWith(`.${d}`),
  );
}
