# supabase/seed

Seed data for local development. Planned seeds:

- A demo workspace + users (one per role: engineer, reviewer, educator, student).
- A few `standards` rows (e.g. BS 1377-8) + linked `formulas` (e.g.
  `mohr_coulomb_shear`) and `compute_modules` (`geotech.triaxial`).
- A demo project with a triaxial dataset so the vertical slice has data to run.
- One learning path + lesson with a sandbox block bound to `geotech.triaxial`.

Add `seed.sql` here and wire it into the Supabase CLI seeding step.
