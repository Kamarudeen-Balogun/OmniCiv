-- svy.levelling v0.2.0: closure acceptance, origin-relative weights and unit-safe mm.
-- Targeted registration/reference update; no schema, RLS or workspace data changes.
begin;

do $$
begin
  update public.compute_modules set version = '0.2.0'
    where key = 'svy.levelling' and version in ('0.1.0', '0.2.0');
  if not found then
    raise exception 'Expected existing levelling registration at v0.1.0 or v0.2.0';
  end if;
end $$;

update public.formulas
set version = '0.2.0',
    latex = $$RL_i' = RL_i - e\cdot w_i,\quad w_0=0,\ w_n=1$$,
    variables = '{"e":"misclosure in the selected length unit","w_i":"(chainage_i - chainage_0) / (chainage_n - chainage_0), or completed set-ups / total set-ups","RL_i":"unadjusted reduced level","RL_i_adj":"adjusted reduced level"}'::jsonb,
    notes = 'Cumulative weights start at zero and end at one; they are not summed across stations. Distance weights use distance from the first surveyed station so a nonzero road chainage cannot move the datum. Adjustment is withheld if the specified closure tolerance is exceeded.'
where id = 'lvl_adjustment' and module_key = 'svy.levelling';

commit;
