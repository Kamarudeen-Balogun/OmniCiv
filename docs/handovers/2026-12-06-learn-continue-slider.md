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
- Build: (pending).
- Push: (pending).
- Deploy: (pending).
- Live: (pending — cloud browser as mide, Learn hub: slider shows up
  to three qualifying courses, arrows/dots move between them. The
  cloud browser cannot hold phone width, so this verifies the data
  behaviour; phone-width layout stays owed for an owner phone
  session.)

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
