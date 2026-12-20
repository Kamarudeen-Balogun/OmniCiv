# Handover — 2026-12-20 — Top nav bar on all public pages

## What Chief asked

Public pages need the top nav bar on ALL of them — pages like /donate do
not have one (2026-12-20).

## Live audit before the fix (deploy `STFwQATd4QZV60L8DL7KI`)

Checked the served HTML of every public page for the SiteHeader marker
(`sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur`):

| Page | Header? | Note |
| --- | --- | --- |
| `/` | yes | |
| `/try` | yes | |
| `/verify` | yes | |
| `/docs` (+ slugs) | yes | via docs layout |
| `/terms`, `/privacy` | yes | via LegalPage |
| `/contact` | yes in code | anonymous curl 307s to /login (see below) |
| `/invite/<token>` | yes in code | not curl-checkable without a token |
| `/donate` | **no** | HTTP 200, bare — the reported page |
| `/login` | **no** | HTTP 200, auth split layout |
| `/signup`, `/reset-password` | **no** | anonymous curl 307s to /login (see below) |
| `/r/<token>` | own top bar | branded report header (org logo, Shared · read-only, Download) |
| `/c/<code>` | own top bar | OmniCiv home link + Verified certificate badge |
| 404 (any bad URL) | **no** | anonymous curl 307s to /login (see below) |

## What changed (3 files)

- `apps/web/src/app/donate/page.tsx` — renders `<SiteHeader />` above the
  content (same header/footer pair as the landing page). The reported page.
- `apps/web/src/app/(auth)/layout.tsx` — the auth split layout (login,
  signup, reset-password) now renders `<SiteHeader />` above the grid, and
  the grid is `min-h-[calc(100dvh-3.5rem)]` so the split stays viewport
  height under the 56px header. The form column's own mobile logo +
  ThemeToggle row is removed — the header already carries the logo, search,
  Docs link, theme toggle and "Open the app", so keeping it would have
  shown two logos and two theme toggles on phones. The desktop brand panel
  is untouched (marketing half, not navigation).
- `apps/web/src/app/not-found.tsx` — renders `<SiteHeader />` above the
  404 card.

Deliberately unchanged: `/r/<token>` and `/c/<code>` already have their own
purpose-built top bars (the shared report's branded org header with
Download; the certificate's OmniCiv home link + Verified badge). Swapping
those for the generic header would destroy their documented design, and
they are not pages without a top bar. The signed-in app shell / sidebar
is untouched.

## Verification

- Typecheck clean (`./node_modules/.bin/tsc --noEmit --incremental false`).
- Full web build clean (dummy Supabase env, exit 0).

## Push

- Commit: "Top nav bar on all public pages: donate, auth pages, 404 [skip ci] [skip render]"
- Files: `apps/web/src/app/donate/page.tsx`,
  `apps/web/src/app/(auth)/layout.tsx`, `apps/web/src/app/not-found.tsx`,
  `docs/handovers/2026-12-20-public-pages-top-nav.md`
- Remote HEAD before push: (record at push time). Local copies diffed
  against remote HEAD first — the ONLY differences were this batch's edits.
- No `lib/data/**` change, so no catalog publish is needed.
- Live check after push: homepage buildId must flip from
  `STFwQATd4QZV60L8DL7KI` and serve HTTP 200; then re-curl /donate,
  /login and a bad URL — all three must show the header marker.

## Flagged, NOT fixed here (separate from the nav bar)

The middleware's `PUBLIC_PATHS` does not list `/contact`, `/signup` or
`/reset-password`, so an anonymous visitor to any of them is 307'd to
`/login?next=…` — they never reach the page at all (verified live).
`/contact` is in the sitemap as a public page and renders SiteHeader in
code, so the redirect contradicts its public listing; `/signup` being
unreachable anonymously is the sharper one (the login page's signup is a
mode switch on /login itself, so this may be intentional — needs the
owner's call before touching the middleware gate).
