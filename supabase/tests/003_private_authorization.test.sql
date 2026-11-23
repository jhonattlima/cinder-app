begin;
select plan(11);

select has_function('public', 'get_my_match_opportunities', array[]::text[], 'participant projection is the only future match read contract');
select ok(exists (
  select 1 from pg_policies where schemaname = 'private' and tablename = 'profiles' and policyname = 'profiles_owner_select'
), 'profile ownership policy exists');
select ok(exists (
  select 1 from pg_policies where schemaname = 'private' and tablename = 'lists' and policyname = 'lists_owner_select'
), 'list ownership policy exists');
select ok(exists (
  select 1 from pg_policies where schemaname = 'private' and tablename = 'match_opportunities' and policyname = 'matches_participant_select'
), 'match participant policy exists');
select ok(not has_table_privilege('authenticated', 'private.discovery_settings', 'select'), 'authenticated cannot read raw approximate points');
select ok(not has_table_privilege('authenticated', 'private.messages', 'select'), 'authenticated cannot directly read messages');
select ok(not has_table_privilege('authenticated', 'private.reports', 'select'), 'authenticated cannot directly read reports');
select ok(not has_table_privilege('anon', 'private.profiles', 'select'), 'anonymous callers cannot read profiles');
select ok(not has_function_privilege('anon', 'public.set_my_profile(text)', 'execute'), 'anonymous callers cannot execute owner mutation');
select ok(not exists (
  select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'private' and p.proname = 'enqueue_match'
    and has_function_privilege('authenticated', p.oid, 'execute')
), 'private worker helper is not executable by clients');
select ok(not exists (
  select 1
  from information_schema.routine_column_usage
  where specific_schema = 'public' and routine_name = 'get_my_match_opportunities'
    and column_name in ('approximate_point', 'radius_m', 'email')
), 'participant projection cannot depend on coordinates, radius, or email');

select * from finish();
rollback;
