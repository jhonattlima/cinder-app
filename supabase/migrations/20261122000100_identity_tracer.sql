create schema if not exists private;
create extension if not exists postgis with schema extensions;

create table private.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  alias text,
  created_at timestamptz not null default now(),
  constraint profiles_alias_length check (alias is null or char_length(alias) between 3 and 30)
);
create table private.discovery_settings (
  profile_id uuid primary key references private.profiles(id) on delete cascade,
  approximate_point extensions.geography(point, 4326) not null,
  radius_m integer not null check (radius_m between 500 and 50000),
  updated_at timestamptz not null default now()
);
create index discovery_settings_point_gist on private.discovery_settings using gist (approximate_point);

alter table private.profiles enable row level security;
alter table private.discovery_settings enable row level security;
revoke all on table private.profiles, private.discovery_settings from anon, authenticated, public;

create function private.bootstrap_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into private.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure private.bootstrap_profile();

create function public.set_my_profile(p_alias text) returns table(id uuid, alias text) language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if char_length(trim(p_alias)) not between 3 and 30 then raise exception 'alias must be 3 to 30 characters' using errcode = '22023'; end if;
  insert into private.profiles (id, alias) values (current_user_id, trim(p_alias)) on conflict on constraint profiles_pkey do update set alias = excluded.alias;
  return query select p.id, p.alias from private.profiles p where p.id = current_user_id;
end;
$$;
create function public.set_my_discovery_settings(p_latitude double precision, p_longitude double precision, p_radius_m integer) returns table(profile_id uuid, discovery_configured boolean) language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if p_latitude not between -90 and 90 or p_longitude not between -180 and 180 or p_radius_m not between 500 and 50000 then raise exception 'invalid discovery setting' using errcode = '22023'; end if;
  insert into private.profiles (id) values (current_user_id) on conflict on constraint profiles_pkey do nothing;
  insert into private.discovery_settings (profile_id, approximate_point, radius_m) values (current_user_id, extensions.ST_SetSRID(extensions.ST_MakePoint(p_longitude, p_latitude), 4326)::extensions.geography, p_radius_m) on conflict on constraint discovery_settings_pkey do update set approximate_point = excluded.approximate_point, radius_m = excluded.radius_m, updated_at = now();
  return query select current_user_id, true;
end;
$$;
revoke all on function public.set_my_profile(text), public.set_my_discovery_settings(double precision, double precision, integer) from public;
grant execute on function public.set_my_profile(text), public.set_my_discovery_settings(double precision, double precision, integer) to authenticated;
