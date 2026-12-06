# Handover — Learn Continue: last three courses as a slider (fix-list item 8)

Date: 2026-12-06. The user's 2026-12-06 14:21 request: the Learn hub
Continue banner showed only the last-visited course; show the last
three instead, as a slider.

## Rule (unchanged)

The qualification rule from 2026-12-05 stands exactly as it was — only
the count and the presentation changed:
- Qualifies: started but incomplete, OR lessons done but test not taken.
- Never qualifies: a course whose test was taken (any attempt, or any
  recorded score), a passed course, a course never opened (no
  lastVisitedAt stamp).
- Nothing qualifies → the banner hides (no first-course fallback).
- While a filter/search is active the slider hides, so the featured
  courses are findable in the grid below instead.

## Change (2 files)

- `apps/web/src/lib/learn/featured-course.ts`: NEW `pickFeaturedCourses
  (courses, progressMap, limit = 3)` — collects the qualifying courses,
  sorts most-recent-first by lastVisitedAt, takes the limit. The old
  `pickFeaturedCourse` stays as a thin wrapper returning the single most
  recent (no other callers, but the behaviour is preserved).
- `apps/web/src/components/learn/CourseCatalog.tsx`: the single banner
  is now a slider. The track is a scroll-snap row (`snap-x
  snap-mandatory`, scrollbars hidden) — touch-swipe on phones. Below
  it, when more than one course qualifies: a control row with prev/next
  arrow icons and dot indicators (active dot widens). With a single
  qualifying course the controls hide. Each slide keeps the old banner
  content (chip, title, summary, level + step, lesson progress bar,
  Resume/Begin button). The grid pool now excludes ALL featured ids,
  not just one.

## Verification

- Smoke `~/workspace/omniciv-diagnosis/smoke-featured-courses.mts`:
  10/10 PASS (empty, single, three ordered most-recent-first, four
  capped at three, passed excluded, test-taken excluded by attempts
  and by score, never-opened excluded, lessons-done qualifies,
  legacy wrapper).
- Typecheck: 0 errors (TSC_EXIT:0).
- Build: BUILD_EXIT:0 (~167 s). Note: the first build run was killed by
  a runtime restart before finishing (no BUILD_ID, empty log) — re-ran
  cleanly; the re-run is the verified one.
- Push: eb27a7df (3 files: featured-course.ts, CourseCatalog.tsx, this
  handover), HEAD confirmed via list_commits.
- Deploy: buildId XyXS8nui52Ux5t0MF4UcA (flipped ~17:31 WAT, from
  jtOMVr3t4ujho_4UkwzvX).
- Live: VERIFIED AND CLOSED 2026-12-06 17:32–17:36 (cloud browser as
  mide, buildId XyXS8nui52Ux5t0MF4UcA). Baseline: NO slider at all —
  correct, not a bug: mide's only would-be qualifier, Levelling, is
  passed via his held Surveying & Highways track certificate
  (track_certificates row covers levelling-reduction;
  fetchCourseProgressMap derives passed from the certificate), so it
  never qualifies. After opening two never-opened courses (Engineering
  mathematics, Soil index properties & classification — page only, no
  lessons/tests), the slider showed exactly those 2, most-recent-first,
  with arrows + 2 dots; every control verified (next/prev/dots move
  slides, enabled and disabled states update correctly). Three-slide
  case proven in a follow-up check: opening "Materials lab:
  aggregates, steel & slump" gave 3 slides with 3 dots, newest first,
  and the next arrow moved to slide 2. Cleanup DONE: the three test
  progress rows for mide were deleted from course_progress and a
  follow-up SELECT confirms they are gone (the pre-existing Levelling
  row was not touched). ITEM 8 CLOSED. Phone-width layout still owed
  for an owner phone session. (Handover live section updated on disk
  after the push; rides the next batch.)

## Notes

- UI only — no Learn content changed, so no catalog re-publish.
- mide's fixture state (2026-12-06): several PASSED courses (Fluid
  mechanics, Frame analysis, Lateral earth pressure, Consolidation,
  Slope stability) never qualify; Mohr–Coulomb (1 of 3 lessons, test
  passed — attempts 20, best 100%) also never qualifies because its
  test was taken. Whether mide has three qualifying courses at all
  depends on what he has opened without taking the test — the live
  check must read what the slider actually shows and say so, not
  assume three.
