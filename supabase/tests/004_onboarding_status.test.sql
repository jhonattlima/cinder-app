begin;
select plan(5);
insert into auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('20000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'onboarding-fixture@example.test', '{}', '{}', now(), now()),
       ('20000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'onboarding-other@example.test', '{}', '{}', now(), now());
select ok(not has_function_privilege('anon', 'public.get_my_onboarding_status()', 'execute'), 'anonymous callers cannot read onboarding status');
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000001', true);
select is((select onboarding_complete from public.get_my_onboarding_status()), false, 'new profile is incomplete');
select * from public.set_my_profile('Fixture');
select is((select onboarding_complete from public.get_my_onboarding_status()), false, 'alias alone is incomplete');
select * from public.set_my_discovery_settings(-23.55, -46.63, 5000);
select is((select onboarding_complete from public.get_my_onboarding_status()), true, 'profile and location complete onboarding');
select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000002', true);
select is((select onboarding_complete from public.get_my_onboarding_status()), false, 'another user cannot inherit completion');
select * from finish();
rollback;
