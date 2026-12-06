# Signup generic reply — enumeration closed (2026-12-06)

Owner's decision (reply to the 2026-12-05 signup-fix message): first
registration of an inbox wins, later variants are never accepted — and the
reply must NOT say "already exists", because that tells an attacker which
emails have accounts.

## What changed (1 file)

`apps/web/src/app/(auth)/login/actions.ts` — `signUpAction` only (still the
single signup gate; no other `auth.signUp` caller in `apps/web/src`).

All four places that used to report existence now return the exact same
success a fresh signup returns — `{ ok: true, pendingConfirmation: true,
email }` — so the form shows the identical "Check your email" screen, with
its "Back to sign in" link, and nothing is created or sent:

1. Canonical-registry hit (4c): inbox already registered → generic success.
2. Supabase `signUp` error matching already-registered/duplicate → generic
   success; other errors returned as before.
3. `isAlreadyRegistered(data)` (empty identities) → generic success.
4. Race-close unique violation (23505) on the registry insert → account
   still cleaned up, reply is the generic success; other insert failures
   still return "Something went wrong".

The forgot-password flow already worked this way ("the same 'check your
email' message either way") — signup was the inconsistent one. Disposable-
domain refusals and the human gate are unchanged (they say nothing about
whether an inbox is registered).

## Owner facts recorded

- Owner's main email is **balogunkamarudeen.a@gmail.com**. His test pair
  (`balogunkamarudeen.a+omniciv-test` / `balogunkamarudeen.a`) still shares
  one canonical inbox; the registry row still belongs to the earliest-
  created (`+omniciv-test`). No account deleted — deletion is his call;
  when he deletes one, re-run the email-identities backfill so the
  survivor registers.

## Verification

- Typecheck: 0 (`./node_modules/.bin/tsc --noEmit --incremental false`).
- Grep: no user-facing "already exists / already registered" string
  remains in the signup path — only the Supabase-error matcher regex and
  its comment.
- No new smoke case: the reply lives in the server action (needs DB +
  Supabase); the pure-module email-identity smoke (30/30) is unaffected.

## Owed

- Push: rides the next batch (bulk-push rule — no one-fix pushes).
- Live check after deploy: signup with `mide85356+2@gmail.com` → the
  "Check your email" screen, no new account in auth, no email sent;
  signup with a genuinely new email still works end to end.
- Still open from the signup fix: enable Supabase leaked-password
  protection (owner's dashboard action).
