begin;
select plan(26);

-- These UUIDs and aliases are intentionally fictional. Keep the private-data
-- assertions behavioral: no test query returns a point, radius, email, or distance.
insert into auth.users (
  id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('10000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'owner-fixture@example.test', '{"provider":"test"}', '{}', now(), now()),
  ('10000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'outsider-fixture@example.test', '{"provider":"test"}', '{}', now(), now()),
  ('10000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'participant-fixture@example.test', '{"provider":"test"}', '{}', now(), now());

select has_function('public', 'get_my_match_opportunities', array[]::text[], 'participant projection is the only future match read contract');
select ok(not has_function_privilege('anon', 'public.set_my_profile(text)', 'execute'), 'anonymous callers cannot execute owner profile mutation');
select ok(not has_function_privilege('anon', 'public.set_my_discovery_settings(double precision, double precision, integer)', 'execute'), 'anonymous callers cannot execute owner discovery mutation');

-- Owner may use the approved, owner-derived RPCs and receives only their safe results.
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select lives_ok(
  $$select * from public.set_my_profile('Owner Fixture')$$,
  'owner can set only their own profile through the public RPC'
);
select is(
  (select id from public.set_my_profile('Owner Fixture')),
  '10000000-0000-0000-0000-000000000001'::uuid,
  'owner profile RPC returns the caller identity only'
);
select lives_ok(
  $$select * from public.set_my_discovery_settings(-23.5505, -46.6333, 5000)$$,
  'owner can save discovery settings through the public RPC'
);
select is(
  (select discovery_configured from public.set_my_discovery_settings(-23.5505, -46.6333, 5000)),
  true,
  'discovery RPC returns only a configured flag'
);
select throws_ok(
  $$select id from private.profiles$$,
  '42501',
  'permission denied for schema private',
  'owner cannot bypass the RPC boundary to read private profiles'
);
select throws_ok(
  $$select profile_id from private.discovery_settings$$,
  '42501',
  'permission denied for schema private',
  'owner cannot read raw discovery rows or approximate points'
);

-- An unrelated authenticated caller cannot forge the victim into an owner RPC.
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select is(
  (select id from public.set_my_profile('Outsider Fixture')),
  '10000000-0000-0000-0000-000000000002'::uuid,
  'forged owner argument is impossible because the RPC derives the caller identity'
);
select is(
  (select alias from public.set_my_profile('Outsider Fixture')),
  'Outsider Fixture',
  'outsider RPC returns only the outsider safe profile projection'
);
select throws_ok(
  $$select id from private.lists$$,
  '42501',
  'permission denied for schema private',
  'outsider cannot read a victim list directly'
);
select throws_ok(
  $$select private.enqueue_match('10000000-0000-0000-0000-000000000001'::uuid)$$,
  '42501',
  'permission denied for schema private',
  'outsider cannot execute a private worker helper'
);

reset role;
select is(
  (select alias from private.profiles where id = '10000000-0000-0000-0000-000000000001'::uuid),
  'Owner Fixture',
  'forged outsider call leaves the victim profile unchanged'
);

-- Anonymous callers are denied before any owner-derived function executes.
set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select set_config('request.jwt.claim.sub', '', true);
select throws_ok(
  $$select * from public.set_my_profile('Anonymous Fixture')$$,
  '42501',
  'permission denied for function set_my_profile',
  'anonymous caller cannot execute the owner profile RPC'
);
select throws_ok(
  $$select * from public.set_my_discovery_settings(-23.5505, -46.6333, 5000)$$,
  '42501',
  'permission denied for function set_my_discovery_settings',
  'anonymous caller cannot execute the owner discovery RPC'
);
select throws_ok(
  $$select id from private.profiles$$,
  '42501',
  'permission denied for schema private',
  'anonymous caller cannot read private profile state'
);

-- A future match read is a participant-only, narrow projection. Insert its
-- synthetic fixture as the migration owner, then exercise the public contract
-- as each potential caller rather than relying on policy metadata alone.
reset role;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select lives_ok(
  $$select * from public.set_my_profile('Participant Fixture')$$,
  'second participant can set their own safe profile projection'
);

reset role;
insert into private.match_opportunities (
  id, participant_low_id, participant_high_id, lifecycle
) values (
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000003',
  'open'
);

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select is(
  (select count(*) from public.get_my_match_opportunities()),
  1::bigint,
  'first participant receives only their open opportunity'
);
select is(
  (select other_alias from public.get_my_match_opportunities()),
  'Participant Fixture',
  'first participant receives the counterpart alias only'
);
select is(
  (select array_agg(key order by key)
   from public.get_my_match_opportunities() as opportunity
   cross join lateral jsonb_each(to_jsonb(opportunity))),
  array['created_at', 'lifecycle', 'match_id', 'other_alias']::text[],
  'opportunity projection contains only approved narrow columns'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select is(
  (select count(*) from public.get_my_match_opportunities()),
  1::bigint,
  'second participant receives only their open opportunity'
);
select is(
  (select other_alias from public.get_my_match_opportunities()),
  'Owner Fixture',
  'second participant receives the counterpart alias only'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select is(
  (select count(*) from public.get_my_match_opportunities()),
  0::bigint,
  'outsider receives no participant opportunity data'
);
select throws_ok(
  $$select id from private.match_opportunities$$,
  '42501',
  'permission denied for schema private',
  'outsider cannot read unrelated match state directly'
);

set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select set_config('request.jwt.claim.sub', '', true);
select throws_ok(
  $$select * from public.get_my_match_opportunities()$$,
  '42501',
  'permission denied for function get_my_match_opportunities',
  'anonymous caller cannot execute the participant projection'
);

select * from finish();
rollback;
