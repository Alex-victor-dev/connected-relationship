alter table public.relationships
  add column subscription_plan text not null default 'free' check (subscription_plan in ('free','vip')),
  add column subscription_valid_until timestamptz;

create or replace function public.guard_relationship_update()
 returns trigger language plpgsql set search_path to 'public' as $$
begin
  if coalesce(current_setting('app.bypass', true), '') = 'on' then new.updated_at = now(); return new; end if;
  if new.status is distinct from old.status or new.created_by is distinct from old.created_by
     or new.ended_at is distinct from old.ended_at or new.ended_by is distinct from old.ended_by then
    raise exception 'Use o procedimento de encerramento para alterar o status do relacionamento';
  end if;
  if new.subscription_plan is distinct from old.subscription_plan
     or new.subscription_valid_until is distinct from old.subscription_valid_until then
    raise exception 'subscription_locked';
  end if;
  new.updated_at = now();
  return new;
end $$;

create or replace function public.is_couple_vip(_rel uuid)
 returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from relationships r where r.id = _rel and r.subscription_plan = 'vip'
    and r.subscription_valid_until > now() and public.is_member(_rel, auth.uid()));
$$;
revoke execute on function public.is_couple_vip(uuid) from public, anon;
grant execute on function public.is_couple_vip(uuid) to authenticated;

create or replace function public.admin_grant_vip(_rel uuid, _days integer)
 returns timestamptz language plpgsql security definer set search_path to 'public' as $$
declare _until timestamptz;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  if _days is null or _days < 1 or _days > 400 then raise exception 'invalid_days'; end if;
  perform set_config('app.bypass', 'on', true);
  update relationships set subscription_plan = 'vip',
    subscription_valid_until = greatest(coalesce(subscription_valid_until, now()), now()) + make_interval(days => _days)
  where id = _rel returning subscription_valid_until into _until;
  perform set_config('app.bypass', 'off', true);
  if _until is null then raise exception 'not_found'; end if;
  return _until;
end $$;
revoke execute on function public.admin_grant_vip(uuid, integer) from public, anon;
grant execute on function public.admin_grant_vip(uuid, integer) to authenticated;