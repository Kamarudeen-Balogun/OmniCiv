# Signup email identity — +alias + disposable-mail guard (2026-12-05)

## The hole (owner-found, proven live 2026-12-05 ~21:58 WAT)

One person could open unlimited accounts from a single inbox. Supabase
Auth keys accounts by the email string exactly as typed, but Gmail
delivers `mide85356+1@gmail.com` (and dotted variants) to
`mide85356@gmail.com`. The owner created `mide85356+1@gmail.com`, the
confirmation code arrived in the original inbox, he entered it, and the
account confirmed — a fully working second account for one person
(auth user `470eabe9…`, created 21:58:06 UTC, confirmed 21:58:41 UTC).
Disposable inboxes are the other free route: verification mail arrives,
account confirms, inbox forgotten.

Online check (2026-12-05): this is the standard trial-abuse pattern.
The standard defence is canonicalisation — reduce every address to the
inbox its provider actually delivers to and key one account per
canonical inbox — plus a disposable-domain block at the form. Sources:
Arcjet (prevent free trial abuse), AntiBurner, RocketVerifier,
ToxicFilter (canonical rule: lowercase, drop `+tag`, drop dots only
for gmail.com/googlemail.com, fold googlemail → gmail).

## What changed

- NEW `apps/web/src/lib/auth/canonical-email.ts` (pure, no server-only
  imports — smoke runs it under plain Node):
  - `canonicalEmail()` — lowercase + trim; drop everything from the
    first `+` to the `@` (all providers); Gmail only: drop dots and
    fold `googlemail.com` → `gmail.com`. Dots are significant everywhere
    else and are left alone (`j.smith@outlook.com` ≠ `jsmith@`).
  - `isDisposableEmail()` + `DISPOSABLE_DOMAINS` — ~60 well-known
    throwaway domains (Mailinator, YOPmail, 10 Minute Mail, Guerrilla
    Mail, temp-mail, mail.tm, GetNada, Mohmal, TempMail, TrashMail,
    Dispostable, Maildrop, SpamGourmet…), matched on the domain and any
    subdomain. Privacy relays deliberately NOT blocked (Apple Hide My
    Email, Firefox Relay, DuckDuckGo forward to a real inbox, one alias
    per person — fine for one-account-per-inbox). The list goes stale;
    refresh it when a new service shows up.
- NEW `apps/web/src/lib/auth/signup-throttle.ts` — DB-backed per-IP
  signup throttle (`public.signup_attempts`, 5/hour/IP). The old
  in-memory limiter is per-process: sound on one Render instance, but
  per-instance on Vercel serverless, so the 5/hour limit was really
  5/hour/IP *per instance*. Fails open (defence-in-depth; the
  canonical check is the binding constraint). Stale rows swept
  best-effort (older than a day).
- `apps/web/src/app/(auth)/login/actions.ts` (`signUpAction`, the
  single signup gate — no other `auth.signUp` caller exists):
  - step 0: DB-backed IP throttle replaces the in-memory check.
  - step 4b: disposable inbox refused with a plain message.
  - step 4c: canonical registry check before `signUp` — refuses when
    the canonical inbox already has an account. Fails CLOSED when the
    registry can't be read (a silent skip would reopen the hole).
  - step 5b: registry insert right after `signUp`; on failure the
    just-created account is removed again (`cleanupPartialSignup`:
    memberships → workspace → profile → auth user — the public tables
    carry NO FK to auth.users, so the auth delete does NOT cascade).
    Unique-violation (race) reports "already exists"; any other insert
    failure reports a generic retry.
- NEW `supabase/migrations/20261205220000_email_identities.sql` —
  `email_identities` (user_id PK → auth.users cascade, canonical_email
  UNIQUE, email) + `signup_attempts` (ip, window_start PK). RLS
  enabled, no permissive policies (service role only, via admin
  client).
- NEW `apps/web/scripts/smoke-email-identity.mts` — 30 cases, plain
  `npx tsx scripts/smoke-email-identity.mts` from apps/web.

## Live DB work (parent, 2026-12-05 ~23:0x WAT)

- Migration APPLIED live (HTTP 201); both tables verified present.
- Backfill: canonical rows inserted for all existing auth users
  (earliest-created owns each canonical email). 4 identity rows for
  5 auth users — the one gap is the balogun pair, see below.
- Demo duplicate `mide85356+1@gmail.com` DELETED in full
  (membership → empty workspace `75d78220…` → profile → auth user,
  all HTTP 201). Verified: only `mide85356@gmail.com` remains.
- Verified: `mide85356@gmail.com` canonical maps to mide's real id
  `f09543a9…`.

## Verification

- Smoke: all 33 cases pass (gmail +tag/dots/googlemail, other
  providers keep dots, disposable incl. subdomains, relays NOT
  blocked).
- Typecheck: 0 (real binary, alone).
- Full build: NOT run by the parent — the H13 rollout coordinator
  owns the tree's final verification build; these files ride its push
  and its build must stay green (171/171). The Vercel fix rode the
  same way.

## Flagged, not fixed

- **A second canonical pair already exists — the owner's own test
  accounts**: `balogunkamarudeen.a+omniciv-test@gmail.com` and
  `balogunkamarudeen.a@gmail.com` both canonicalise to
  `balogunkamarudeena@gmail.com`. The backfill registered the
  earliest-created (`+omniciv-test`); the temp test account (`.a`)
  has no registry row but keeps working — the registry only gates NEW
  signups. Neither was deleted (owner's accounts, not abuse). When he
  deletes one of the pair, re-run the backfill insert so the survivor
  is registered (same SQL as in the backfill step above).
- **Enumeration (deliberate, kept)**: signup honestly reports "an
  account already exists" — including the new canonical rejection.
  Supabase itself is anti-enumeration (empty identities), but the app
  re-introduces the tell by reporting it. The team chose honesty
  earlier; changing to a generic "check your email" message is a
  UX decision for the owner (yes/no), not taken here.
- **Password policy**: minimum 8 chars only, no breach check.
  Supabase's leaked-password protection (HaveIBeenPwned) is a
  dashboard toggle — owner action to enable, not code.
- **Sign-in brute force**: no app-level sign-in throttle in this
  file; Supabase Auth rate-limits sign-in attempts server-side.
- **Disposable list staleness**: the static list is a first line.
  A paid/ API-backed check would stay current; the free approach is
  periodic manual refresh when a new service shows up.
- **Throttle race**: two concurrent same-IP signups can overshoot
  the count by one (read-then-upsert). Acceptable for a throttle;
  the identity check is the hard boundary.
