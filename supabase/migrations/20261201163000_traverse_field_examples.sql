-- svy.traverse_bowditch v0.2.0: project-specified closure acceptance, withholding
-- on failure, geometry checks and origin-relative shoelace area.
-- Targeted registration/reference update; no schema, RLS or workspace data changes.
begin;

do $$
begin
  update public.compute_modules set version = '0.2.0'
    where key = 'svy.traverse_bowditch' and version in ('0.1.0', '0.2.0');
  if not found then
    raise exception 'Expected existing traverse_bowditch registration at v0.1.0 or v0.2.0';
  end if;
end $$;

update public.formulas
set version = '0.2.0',
    notes = 'The Bowditch (compass) rule distributes the misclosure to each leg in proportion to its length, assuming angular and linear precision are comparable. The corrections sum to minus the closing error, so the adjusted latitudes and departures each close to zero. The raw closure is judged against the project-specified minimum relative precision before any adjustment: when it fails, the adjustment is withheld and no adjusted coordinates or area are presented as accepted survey output.'
where id = 'bowditch_correction' and module_key = 'svy.traverse_bowditch';

update public.formulas
set version = '0.2.0',
    notes = 'The area enclosed by the adjusted (closed) polygon, from the cross-products of successive station coordinates. Indices wrap so station n+1 is station 1. Coordinates are translated to the start station before the cross-products, so a large coordinate origin cannot distort the area. No area is reported when the adjustment is withheld or the polygon geometry is degenerate or self-intersecting.'
where id = 'area_shoelace' and module_key = 'svy.traverse_bowditch';

commit;
