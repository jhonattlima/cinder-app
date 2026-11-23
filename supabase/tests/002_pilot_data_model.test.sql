begin;
select plan(9);

select has_schema('private', 'private schema holds pilot work objects');
select has_table('private', 'lists', 'private lists exist');
select has_table('private', 'match_opportunities', 'private matches exist');
select has_table('private', 'reports', 'private moderation reports exist');
select has_table('private', 'notification_events', 'private notification state exists');
select has_index('private', 'discovery_settings', 'discovery_settings_point_gist', 'raw geography uses a GiST index');
select is((select count(*) from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'), 0::bigint, 'public schema has no pilot tables');
select ok(not exists (
  select 1 from information_schema.columns
  where table_schema = 'public' and column_name in ('approximate_point', 'radius_m', 'email', 'exact_distance_m')
), 'public schema exposes no geography, radius, email, or exact-distance field');
select function_returns('public', 'get_my_match_opportunities', array[]::text[], 'setof record', 'public match contract is a narrow record projection');

select * from finish();
rollback;
