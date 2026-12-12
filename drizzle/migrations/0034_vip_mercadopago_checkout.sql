alter policy vip_settings_admin on public.vip_payment_settings using((select public.has_role((select auth.uid()),'admin'))) with check((select public.has_role((select auth.uid()),'admin')));
alter policy vip_plans_admin on public.vip_payment_plans using((select public.has_role((select auth.uid()),'admin'))) with check((select public.has_role((select auth.uid()),'admin')));
comment on column public.vip_payment_plans.card_url is 'DEPRECATED: Mercado Pago preferences are created per order; static checkout links must not be used';
alter table public.vip_payment_orders add column method text not null default 'pix' check(method in ('pix','card')), add column mp_preference_id text, add column mp_checkout_url text, add column mp_payment_id text unique, add column revoked_at timestamptz;
create function public.create_card_vip_payment(_rel uuid,_plan text) returns uuid language plpgsql security definer set search_path=public as $$
declare p public.vip_payment_plans; result uuid;
begin
 perform public.require_approved();
 if not public.is_member(_rel,auth.uid()) then raise exception 'not_member'; end if;
 perform pg_advisory_xact_lock(hashtext('vip-payment:'||_rel::text));
 select id into result from public.vip_payment_orders where relationship_id=_rel and status in ('draft','submitted');
 if result is not null then return result; end if;
 select * into p from public.vip_payment_plans where key=_plan and enabled;
 if p.key is null then raise exception 'plan_unavailable'; end if;
 insert into public.vip_payment_orders(relationship_id,requested_by,plan_key,price_cents,days,pix_key,method) values(_rel,auth.uid(),p.key,p.price_cents,p.days,'','card') returning id into result;
 return result;
end $$;
revoke all on function public.create_card_vip_payment(uuid,text) from public,anon;
grant execute on function public.create_card_vip_payment(uuid,text) to authenticated;
create function public.confirm_card_vip_payment(_id uuid,_payment text,_cents integer,_currency text,_status text) returns boolean language plpgsql security definer set search_path=public as $$
declare o public.vip_payment_orders; r public.relationships; v timestamptz; removed interval;
begin
 select * into o from public.vip_payment_orders where id=_id for update;
 if o.id is null or o.method<>'card' or _currency is distinct from 'BRL' or _cents is distinct from o.price_cents then return false; end if;
 if _status='approved' then
   if o.status='approved' and o.mp_payment_id=_payment then return true; end if;
   if o.status<>'draft' or o.revoked_at is not null then return false; end if;
   select * into r from public.relationships where id=o.relationship_id and status='active' for update;
   if r.id is null then return false; end if;
   v:=greatest(coalesce(r.subscription_valid_until,now()),now())+make_interval(days=>o.days);
   perform set_config('app.bypass','on',true);
   update public.relationships set subscription_plan='vip', subscription_started_at=case when r.subscription_plan='vip' and r.subscription_valid_until>now() and r.subscription_started_at is not null then r.subscription_started_at else now() end, subscription_valid_until=v where id=o.relationship_id;
   perform set_config('app.bypass','off',true);
   update public.vip_payment_orders set status='approved',mp_payment_id=_payment,reviewed_at=now(),granted_until=v where id=o.id;
   perform public.notify_members(o.relationship_id,null,'vip_payment','Casal VIP ativado!','Mercado Pago confirmou o pagamento. O VIP vale para vocês dois.','/vip');
   return true;
 elsif _status in ('refunded','charged_back') and o.status='approved' and o.mp_payment_id=_payment and o.revoked_at is null then
   select * into r from public.relationships where id=o.relationship_id for update;
   removed:=least(make_interval(days=>o.days),greatest(interval '0',o.granted_until-now()));
   perform set_config('app.bypass','on',true);
   update public.relationships set subscription_valid_until=greatest(now(),subscription_valid_until-removed), subscription_plan=case when subscription_valid_until-removed>now() then 'vip' else 'free' end where id=o.relationship_id;
   perform set_config('app.bypass','off',true);
   update public.vip_payment_orders set revoked_at=now(),review_note='Pagamento estornado pelo Mercado Pago.' where id=o.id;
   return true;
 end if;
 return false;
end $$;
revoke all on function public.confirm_card_vip_payment(uuid,text,integer,text,text) from public,anon,authenticated;
grant execute on function public.confirm_card_vip_payment(uuid,text,integer,text,text) to service_role;