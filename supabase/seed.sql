-- Local-only fictional fixtures. These UUIDs are aliases, not real accounts or people.
-- The points are deliberately fictional test inputs and never represent an address.
insert into private.card_catalog (id, oracle_id, normalized_name, printed_name, language_code, source_name)
values
  ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'ember familiar', 'Ember Familiar', 'en', 'synthetic'),
  ('10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'moonlit archive', 'Moonlit Archive', 'en', 'synthetic'),
  ('10000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', 'verdant envoy', 'Verdant Envoy', 'en', 'synthetic')
on conflict do nothing;

-- auth.users is intentionally not seeded: auth identities are created by the local auth service.
-- Four aliases and fictional non-address points exercise fixture paths without credentials.
insert into private.synthetic_fixture_identities (id, alias, approximate_point)
values
  ('30000000-0000-0000-0000-000000000001', 'Aster', extensions.ST_SetSRID(extensions.ST_MakePoint(-20, -10), 4326)::extensions.geography),
  ('30000000-0000-0000-0000-000000000002', 'Brasa', extensions.ST_SetSRID(extensions.ST_MakePoint(-21, -11), 4326)::extensions.geography),
  ('30000000-0000-0000-0000-000000000003', 'Cobalto', extensions.ST_SetSRID(extensions.ST_MakePoint(-22, -12), 4326)::extensions.geography),
  ('30000000-0000-0000-0000-000000000004', 'Duna', extensions.ST_SetSRID(extensions.ST_MakePoint(-23, -13), 4326)::extensions.geography)
on conflict do nothing;
