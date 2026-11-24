alter table private.profiles add column alias_changed_at timestamptz;
update private.profiles set alias_changed_at = updated_at where alias is not null;
alter table private.discovery_settings drop constraint discovery_settings_radius_m_check;
alter table private.discovery_settings add constraint discovery_settings_radius_m_check check (radius_m between 1000 and 100000 and (radius_m = 1000 or radius_m % 5000 = 0));

create or replace function public.set_my_profile(p_alias text) returns table(id uuid, alias text)
language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := auth.uid(); current_alias text; last_change timestamptz;
begin
  if current_user_id is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if p_alias is null or char_length(trim(p_alias)) not between 3 and 30 then raise exception 'alias must be 3 to 30 characters' using errcode = '22023'; end if;
  insert into private.profiles (id) values (current_user_id) on conflict on constraint profiles_pkey do nothing;
  select p.alias, p.alias_changed_at into current_alias, last_change from private.profiles p where p.id = current_user_id for update;
  if current_alias is distinct from trim(p_alias) then
    if current_alias is not null and last_change is not null and last_change + interval '30 days' > now() then
      raise exception 'alias change cooldown' using errcode = 'P0001';
    end if;
    update private.profiles p set alias = trim(p_alias), alias_changed_at = now(), updated_at = now() where p.id = current_user_id;
  end if;
  return query select p.id, p.alias from private.profiles p where p.id = current_user_id;
end;
$$;

create or replace function public.set_my_discovery_settings(p_latitude double precision, p_longitude double precision, p_radius_m integer)
returns table(profile_id uuid, discovery_configured boolean) language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if p_latitude is null or p_longitude is null or p_radius_m is null or p_latitude not between -90 and 90 or p_longitude not between -180 and 180 or p_radius_m not between 1000 and 100000 or (p_radius_m <> 1000 and p_radius_m % 5000 <> 0) then raise exception 'invalid discovery setting' using errcode = '22023'; end if;
  insert into private.profiles (id) values (current_user_id) on conflict on constraint profiles_pkey do nothing;
  insert into private.discovery_settings (profile_id, approximate_point, radius_m) values (current_user_id, extensions.ST_SetSRID(extensions.ST_MakePoint(p_longitude, p_latitude), 4326)::extensions.geography, p_radius_m) on conflict on constraint discovery_settings_pkey do update set approximate_point = excluded.approximate_point, radius_m = excluded.radius_m, updated_at = now();
  return query select current_user_id, true;
end;
$$;

create function public.get_my_settings() returns table(alias text, radius_km integer, alias_change_available_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'authentication required' using errcode = '28000'; end if;
  return query select p.alias, d.radius_m / 1000, case when p.alias_changed_at is not null then p.alias_changed_at + interval '30 days' else null end
  from private.profiles p join private.discovery_settings d on d.profile_id = p.id where p.id = current_user_id;
end;
$$;

create function public.update_my_settings(p_alias text, p_radius_km integer) returns table(alias text, radius_km integer, alias_change_available_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if p_radius_km is null or p_radius_km not between 1 and 100 or (p_radius_km <> 1 and p_radius_km % 5 <> 0) then raise exception 'invalid radius' using errcode = '22023'; end if;
  if not exists (select 1 from private.discovery_settings d where d.profile_id = current_user_id) then raise exception 'discovery not configured' using errcode = '22023'; end if;
  perform public.set_my_profile(p_alias);
  update private.discovery_settings d set radius_m = p_radius_km * 1000, updated_at = now() where d.profile_id = current_user_id;
  return query select * from public.get_my_settings();
end;
$$;
revoke all on function public.get_my_settings(), public.update_my_settings(text, integer) from public, anon;
grant execute on function public.get_my_settings(), public.update_my_settings(text, integer) to authenticated;
