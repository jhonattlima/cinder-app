create function public.get_my_onboarding_status()
returns table(onboarding_complete boolean)
language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'authentication required' using errcode = '28000'; end if;
  return query select exists (
    select 1 from private.profiles p
    join private.discovery_settings d on d.profile_id = p.id
    where p.id = current_user_id and p.alias is not null
  );
end;
$$;
revoke all on function public.get_my_onboarding_status() from public, anon;
grant execute on function public.get_my_onboarding_status() to authenticated;
