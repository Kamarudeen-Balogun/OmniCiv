# 2026-12-20 — Open /contact to anonymous visitors

## Ask

Chief (2026-12-20 19:33 WAT): open `/contact` to visitors. The previous batch
(commit `f463029b`) put the top nav bar on all public pages including
`/contact` in code, but the middleware's `PUBLIC_PATHS` did not list it, so an
anonymous visitor was 307'd to `/login` and never reached the page — even
though `/contact` is listed in the sitemap as a public page.

## What changed

- `apps/web/src/middleware.ts` — added `"/contact"` to `PUBLIC_PATHS` and
  updated the comment above the set to name the contact page. Nothing else
  in the gate changed: `/signup` and `/reset-password` stay as they are, per
  the task. Because `needsNoSession()` returns true for public paths, the
  middleware also skips the Supabase Auth round trip on `/contact` now, like
  the other public pages.

## Checked: the page has no form

`/contact` (`apps/web/src/app/contact/page.tsx`) is a plain informational
page — mailto link to `kamarudeen@codeflowx.dev`, topic cards, SiteHeader and
SiteFooter already rendered. There is no contact form and no API route to
open, so the middleware entry is the whole fix; no auth was widened on
anything else.

## Verification

- Remote HEAD before the change: `f463029b` (verified via `list_commits`).
  Local `middleware.ts` diffed against remote HEAD before editing — identical,
  no stale-tree gap. After editing, the diff against remote HEAD is only this
  batch's change (the `"/contact"` entry + the comment).
- Typecheck from `apps/web`: `./node_modules/.bin/tsc --noEmit
  --incremental false` — exit 0.
- Full web build from `apps/web` (`./node_modules/.bin/next build`, dummy
  Supabase env in the environment only) — exit 0. Typecheck and build run
  sequentially.
- No `lib/data/**` change, so no catalog publish is needed.

## Push

- Commit: `TBD` — fill in after the push.
- Pushed files (3): `apps/web/src/middleware.ts` only — plus this handover.

## Live check (to do after the push)

- Watch the homepage buildId flip from the pre-push value, confirm HTTP 200.
- Anonymous `GET https://omni-civ.vercel.app/contact` must return 200 with
  the contact page (header "Contact OmniCiv", mailto link), not a 307 to
  `/login`.
