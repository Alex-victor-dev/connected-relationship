alter table public.vip_payment_orders add column mp_checkout_started boolean not null default false, add column mp_attempt integer not null default 1;
create function public.reserve_vip_card_checkout(_id uuid) returns integer language plpgsql security definer set search_path=public as $$
declare o public.vip_payment_orders;
begin
 select * into o from public.vip_payment_orders where id=_id for update;
 if o.id is null or o.requested_by is distinct from auth.uid() or o.method<>'card' or o.status<>'draft' or not public.is_member(o.relationship_id,auth.uid()) then raise exception 'not_allowed'; end if;
 update public.vip_payment_orders set mp_checkout_started=true where id=o.id;
 return o.mp_attempt;
end $$;
revoke all on function public.reserve_vip_card_checkout(uuid) from public,anon;
grant execute on function public.reserve_vip_card_checkout(uuid) to authenticated;
create or replace function public.cancel_vip_payment(_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 update public.vip_payment_orders set status='cancelled' where id=_id and requested_by=auth.uid() and status='draft' and not mp_checkout_started;
 if not found then raise exception 'not_allowed'; end if;
end $$;