-- The Data API sees no private schema relation. Policies below are a second,
-- operation-specific boundary for workers and future server-side callers.

revoke all on schema private from anon, authenticated, public;
revoke all on all tables in schema private from anon, authenticated, public;
revoke all on all sequences in schema private from anon, authenticated, public;
revoke all on all functions in schema private from anon, authenticated, public;

create policy profiles_owner_select on private.profiles for select to authenticated using (id = auth.uid());
create policy profiles_owner_update on private.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy discovery_settings_owner_select on private.discovery_settings for select to authenticated using (profile_id = auth.uid());
create policy discovery_settings_owner_update on private.discovery_settings for update to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy lists_owner_select on private.lists for select to authenticated using (owner_id = auth.uid());
create policy lists_owner_insert on private.lists for insert to authenticated with check (owner_id = auth.uid());
create policy lists_owner_update on private.lists for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy lists_owner_delete on private.lists for delete to authenticated using (owner_id = auth.uid());
create policy list_items_owner_select on private.list_items for select to authenticated using (
  exists (select 1 from private.lists l where l.id = list_id and l.owner_id = auth.uid())
);
create policy list_items_owner_insert on private.list_items for insert to authenticated with check (
  exists (select 1 from private.lists l where l.id = list_id and l.owner_id = auth.uid())
);
create policy list_items_owner_update on private.list_items for update to authenticated using (
  exists (select 1 from private.lists l where l.id = list_id and l.owner_id = auth.uid())
) with check (
  exists (select 1 from private.lists l where l.id = list_id and l.owner_id = auth.uid())
);
create policy list_items_owner_delete on private.list_items for delete to authenticated using (
  exists (select 1 from private.lists l where l.id = list_id and l.owner_id = auth.uid())
);
create policy imports_owner_select on private.imports for select to authenticated using (owner_id = auth.uid());
create policy import_diagnostics_owner_select on private.import_row_diagnostics for select to authenticated using (
  exists (select 1 from private.imports i where i.id = import_id and i.owner_id = auth.uid())
);
create policy matches_participant_select on private.match_opportunities for select to authenticated using (
  auth.uid() in (participant_low_id, participant_high_id)
);
create policy match_evidence_participant_select on private.match_evidence for select to authenticated using (
  exists (select 1 from private.match_opportunities m where m.id = match_id and auth.uid() in (m.participant_low_id, m.participant_high_id))
);
create policy conversations_participant_select on private.conversations for select to authenticated using (
  exists (select 1 from private.match_opportunities m where m.id = match_id and auth.uid() in (m.participant_low_id, m.participant_high_id))
);
create policy messages_participant_select on private.messages for select to authenticated using (
  exists (
    select 1 from private.conversations c
    join private.match_opportunities m on m.id = c.match_id
    where c.id = conversation_id and auth.uid() in (m.participant_low_id, m.participant_high_id)
  )
);
create policy blocks_owner_select on private.blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_owner_insert on private.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy blocks_owner_delete on private.blocks for delete to authenticated using (blocker_id = auth.uid());
create policy notifications_recipient_select on private.notification_events for select to authenticated using (recipient_id = auth.uid());
create policy notifications_recipient_update on private.notification_events for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create policy devices_owner_select on private.device_state for select to authenticated using (owner_id = auth.uid());
create policy devices_owner_insert on private.device_state for insert to authenticated with check (owner_id = auth.uid());
create policy devices_owner_update on private.device_state for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy devices_owner_delete on private.device_state for delete to authenticated using (owner_id = auth.uid());

create function private.enqueue_match(p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_profile_id is null then
    raise exception 'profile id is required' using errcode = '22023';
  end if;

  insert into private.match_queue_state (profile_id, lifecycle, requested_at, updated_at)
  values (p_profile_id, 'queued', now(), now())
  on conflict (profile_id) do update
    set lifecycle = 'queued', requested_at = excluded.requested_at,
        attempt_count = private.match_queue_state.attempt_count + 1, updated_at = now();
end;
$$;

create function public.get_my_match_opportunities()
returns table (match_id uuid, other_alias text, lifecycle text, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  return query
  select m.id,
    p.alias,
    m.lifecycle,
    m.created_at
  from private.match_opportunities m
  join private.profiles p on p.id = case
    when m.participant_low_id = current_user_id then m.participant_high_id
    else m.participant_low_id
  end
  where current_user_id in (m.participant_low_id, m.participant_high_id)
    and m.lifecycle = 'open';
end;
$$;

revoke all on all functions in schema public from anon, public;
revoke all on function private.enqueue_match(uuid) from anon, authenticated, public;
grant execute on function public.set_my_profile(text) to authenticated;
grant execute on function public.set_my_discovery_settings(double precision, double precision, integer) to authenticated;
grant execute on function public.get_my_match_opportunities() to authenticated;
