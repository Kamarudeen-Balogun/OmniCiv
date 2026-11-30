-- Register the frame solver engine module in the database.
--
-- Every engine module needs a row in public.compute_modules: the method
-- catalog references it (method_catalog.module_key has a foreign key to
-- compute_modules.key), and the "Refresh my calculations" flow refuses a
-- module whose registered version does not match the engine's. The frame
-- builder shipped the engine module (struct.frame_2d v0.1.0) and the web
-- catalog entry but skipped this registration, so "Publish reference
-- content" failed at Methods with a foreign-key violation and frame-2d
-- never appeared in the Methods catalog (which reads live from the DB).
--
-- Idempotent: inserts only when the row does not exist yet.

insert into public.compute_modules (key, version, domain, output_keys)
select 'struct.frame_2d', '0.1.0', 'structural',
  '["M_max", "V_max", "N_max_tension", "N_max_compression", "delta_max", "reactions", "member_forces", "member_diagrams"]'::jsonb
where not exists (select 1 from public.compute_modules where key = 'struct.frame_2d');
