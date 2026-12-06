-- ── Class leaderboards are lecturer-gated ──
-- 2026-12-06, owner request: "the leaderboard and the overall
-- leaderboard available only if the lecturer wishes".
--
-- Adds classes.leaderboard_visible (boolean, default false). OFF means
-- students see nothing of the leaderboard — no link, no page, no data;
-- the lecturer can still preview the class board while it is off. ON
-- means students see the class leaderboard (their own row only, as
-- before) and the class counts towards the overall-best board.
-- Default OFF, so a class — including every class created before this
-- column existed — shares nothing until its lecturer flips the toggle.
-- No RLS change: the "classes: update creator" policy already lets the
-- lecturer who created the class update the row, and students read the
-- flag through the member-select policy.

alter table public.classes
  add column if not exists leaderboard_visible boolean not null default false;
