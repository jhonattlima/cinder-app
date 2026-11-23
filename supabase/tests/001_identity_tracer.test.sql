begin;
select plan(5);
select has_table('private', 'profiles', 'profiles are private');
select has_table('private', 'discovery_settings', 'discovery settings are private');
select has_index('private', 'discovery_settings', 'discovery_settings_point_gist', 'private point has GiST index');
select function_returns('public', 'set_my_profile', array['text'], 'setof record', 'profile RPC exposes a safe result');
select function_returns('public', 'set_my_discovery_settings', array['double precision', 'double precision', 'integer'], 'setof record', 'discovery RPC does not expose point or radius');
select * from finish();
rollback;
