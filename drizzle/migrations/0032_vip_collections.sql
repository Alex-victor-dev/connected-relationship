alter table public.relationships add column subscription_started_at timestamptz;

alter table public.couple_avatars drop constraint if exists couple_avatars_accessory_check;
alter table public.couple_avatars add constraint couple_avatars_accessory_check check (accessory in
  ('none','glasses','headphones','tiara','cap','beard','vip_laurel','vip_moon','vip_crown','vip_crystal','vip_imperial','vip_halo'));

create or replace function public.guard_relationship_update()
 returns trigger language plpgsql set search_path to 'public' as $$
begin
  if coalesce(current_setting('app.bypass', true), '') = 'on' then new.updated_at = now(); return new; end if;
  if new.status is distinct from old.status or new.created_by is distinct from old.created_by
     or new.ended_at is distinct from old.ended_at or new.ended_by is distinct from old.ended_by then
    raise exception 'Use o procedimento de encerramento para alterar o status do relacionamento';
  end if;
  if new.subscription_plan is distinct from old.subscription_plan
     or new.subscription_valid_until is distinct from old.subscription_valid_until
     or new.subscription_started_at is distinct from old.subscription_started_at then
    raise exception 'subscription_locked';
  end if;
  new.updated_at = now();
  return new;
end $$;

create or replace function public.vip_months(_rel uuid)
 returns integer language sql stable security definer set search_path to 'public' as $$
  select case when r.subscription_plan = 'vip' and r.subscription_valid_until > now() and r.subscription_started_at is not null
    then (extract(year from age(now(), r.subscription_started_at)) * 12 + extract(month from age(now(), r.subscription_started_at)))::int + 1
    else 0 end
  from relationships r where r.id = _rel;
$$;
revoke execute on function public.vip_months(uuid) from public, anon;
grant execute on function public.vip_months(uuid) to authenticated;

create or replace function public.admin_grant_vip(_rel uuid, _days integer)
 returns timestamptz language plpgsql security definer set search_path to 'public' as $$
declare _until timestamptz;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  if _days is null or _days < 1 or _days > 400 then raise exception 'invalid_days'; end if;
  perform set_config('app.bypass', 'on', true);
  update relationships set
    subscription_started_at = case when subscription_plan = 'vip' and subscription_valid_until > now() and subscription_started_at is not null
      then subscription_started_at else now() end,
    subscription_plan = 'vip',
    subscription_valid_until = greatest(coalesce(subscription_valid_until, now()), now()) + make_interval(days => _days)
  where id = _rel returning subscription_valid_until into _until;
  perform set_config('app.bypass', 'off', true);
  if _until is null then raise exception 'not_found'; end if;
  return _until;
end $$;

create or replace function public.guard_vip_accessory()
 returns trigger language plpgsql security definer set search_path to 'public' as $$
declare _tier int := array_position(array['vip_laurel','vip_moon','vip_crown','vip_crystal','vip_imperial','vip_halo'], new.accessory);
begin
  if _tier is not null and coalesce(public.vip_months(new.relationship_id), 0) < _tier then
    raise exception 'vip_locked';
  end if;
  return new;
end $$;
create trigger couple_avatars_vip_guard before insert or update on public.couple_avatars
  for each row execute function public.guard_vip_accessory();