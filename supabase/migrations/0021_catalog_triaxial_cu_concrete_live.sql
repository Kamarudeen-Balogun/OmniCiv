-- 0021 — Catalog honesty (method_catalog is reference data, safe to update).
--
-- 1) The live triaxial method the verified engine actually runs is
--    consolidated-UNDRAINED: geotech.triaxial consumes a pore-pressure record
--    and returns effective (φ′, c′) AND total (φ_cu, c_cu) parameters. The
--    catalog wired that engine to the "CD" row and left the "CU" row planned,
--    so the label contradicted the math. Move the live wiring onto the CU row
--    and demote CD to planned (drained is genuinely still roadmap).
--
-- 2) Concrete compressive strength is live: its module (mat.concrete_strength)
--    is shipped, reachable from the wizard and cross-linked from its OmniCiv
--    guide — but the catalog still advertised it as "planned". Mark it live and
--    align its standards with the mirror in lib/data/methods.ts.

update public.method_catalog
   set status = 'planned',
       module_key = null,
       href = null
 where id = 'triaxial-cd';

update public.method_catalog
   set status = 'live',
       module_key = 'geotech.triaxial',
       href = '/analyses/new?method=triaxial'
 where id = 'triaxial-cu';

update public.method_catalog
   set status = 'live',
       module_key = 'mat.concrete_strength',
       href = '/analyses/new?method=concrete-strength',
       standards = array['BS EN 12390-3', 'ASTM C39', 'BS EN 206']::text[]
 where id = 'concrete-strength';
