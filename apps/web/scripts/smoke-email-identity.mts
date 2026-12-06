/**
 * Smoke: signup email identity (canonicalisation + disposable guard).
 *
 * Pure functions — run under plain tsx, no server, no DB:
 *   npx tsx scripts/smoke-email-identity.mts
 * from apps/web. Exit 1 on any failed case.
 */
import {
  canonicalEmail,
  isDisposableEmail,
} from "../src/lib/auth/canonical-email";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = actual === expected;
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}

// ── Canonicalisation ────────────────────────────────────────────────────────
// The reported hole, verbatim:
check("gmail +tag", canonicalEmail("mide85356+1@gmail.com"), "mide85356@gmail.com");
check("gmail +tag multi", canonicalEmail("mide85356+2@gmail.com"), "mide85356@gmail.com");
check("gmail dots", canonicalEmail("m.i.d.e.8.5.3.5.6@gmail.com"), "mide85356@gmail.com");
check("gmail dots + tag", canonicalEmail("m.i.d.e+9@gmail.com"), "mide@gmail.com");
check("gmail case", canonicalEmail("MIDE85356@GMAIL.COM"), "mide85356@gmail.com");
check("googlemail folds to gmail", canonicalEmail("mide85356@googlemail.com"), "mide85356@gmail.com");
check("googlemail dots + tag", canonicalEmail("m.i.d.e+1@googlemail.com"), "mide@gmail.com");
// Other providers: tag dropped, dots KEPT (dots matter there).
check("outlook +tag, dots kept", canonicalEmail("jane.doe+news@outlook.com"), "jane.doe@outlook.com");
check("yahoo dots kept", canonicalEmail("j.smith@yahoo.com"), "j.smith@yahoo.com");
check("proton dots kept", canonicalEmail("a.b+tag@proton.me"), "a.b@proton.me");
// Trimming / degenerate input never throws.
check("whitespace", canonicalEmail("  mide85356@gmail.com  "), "mide85356@gmail.com");
check("no @ sign", canonicalEmail("not-an-email"), "not-an-email");
check("empty", canonicalEmail(""), "");

// ── Disposable guard ────────────────────────────────────────────────────────
check("mailinator", isDisposableEmail("x8f2k@mailinator.com"), true);
check("mailinator subdomain", isDisposableEmail("a@sub.mailinator.com"), true);
check("yopmail", isDisposableEmail("a@yopmail.com"), true);
check("10minutemail", isDisposableEmail("a@10minutemail.com"), true);
check("guerrillamail", isDisposableEmail("a@guerrillamail.com"), true);
check("temp-mail.org", isDisposableEmail("a@temp-mail.org"), true);
check("mail.tm", isDisposableEmail("a@mail.tm"), true);
check("getnada", isDisposableEmail("a@getnada.com"), true);
check("disposable uppercase", isDisposableEmail("A@MAILINATOR.COM"), true);
// Real mail and privacy relays are NOT blocked.
check("gmail ok", isDisposableEmail("mide85356@gmail.com"), false);
check("outlook ok", isDisposableEmail("jane@outlook.com"), false);
check("yahoo ok", isDisposableEmail("j@yahoo.com"), false);
check("apple relay ok", isDisposableEmail("a@privaterelay.appleid.com"), false);
check("firefox relay ok", isDisposableEmail("a@mozmail.com"), false);
check("duck relay ok", isDisposableEmail("a@duck.com"), false);
check("similar-but-real domain ok", isDisposableEmail("a@mailinator.com.ng"), false);
check("no @ sign", isDisposableEmail("not-an-email"), false);

if (failures > 0) {
  console.log(`\n${failures} case(s) FAILED`);
  process.exit(1);
}
console.log("\nAll email-identity cases passed.");
