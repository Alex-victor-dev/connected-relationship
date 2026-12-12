create table public.vip_payment_settings (
 id boolean primary key default true check(id), pix_key text not null default '' check(length(pix_key)<=140)
);
grant select, update on public.vip_payment_settings to authenticated;
grant all on public.vip_payment_settings to service_role;
alter table public.vip_payment_settings enable row level security;
create policy vip_settings_read on public.vip_payment_settings for select to authenticated using(true);
create policy vip_settings_admin on public.vip_payment_settings for update to authenticated using((select public.has_role(auth.uid(),'admin'))) with check((select public.has_role(auth.uid(),'admin')));
insert into public.vip_payment_settings(id) values(true);
create table public.vip_payment_plans (
 key text primary key check(key in ('monthly','quarterly','yearly')), name text not null,
 price_cents integer not null check(price_cents between 100 and 1000000), days integer not null check(days between 1 and 400),
 enabled boolean not null default true, card_url text not null default '' check(card_url = '' or card_url ~ '^https://pay\.kiwify\.com\.br/[A-Za-z0-9/?=&_%.-]+$')
);
grant select, update on public.vip_payment_plans to authenticated;
grant all on public.vip_payment_plans to service_role;
alter table public.vip_payment_plans enable row level security;
create policy vip_plans_read on public.vip_payment_plans for select to authenticated using(true);
create policy vip_plans_admin on public.vip_payment_plans for update to authenticated using((select public.has_role(auth.uid(),'admin'))) with check((select public.has_role(auth.uid(),'admin')));
insert into public.vip_payment_plans(key,name,price_cents,days) values('monthly','Mensal',2999,30),('quarterly','Trimestral',7990,90),('yearly','Anual',24990,365);
create table public.vip_payment_orders (
 id uuid primary key default gen_random_uuid(), relationship_id uuid not null references public.relationships(id),
 requested_by uuid not null references public.profiles(id), plan_key text not null references public.vip_payment_plans(key),
 price_cents integer not null, days integer not null, pix_key text not null,
 status text not null default 'draft' check(status in ('draft','submitted','approved','rejected','cancelled')),
 receipt_path text unique, review_note text not null default '' check(length(review_note)<=500),
 reviewed_by uuid references public.profiles(id), reviewed_at timestamptz, granted_until timestamptz, created_at timestamptz not null default now()
);
grant select on public.vip_payment_orders to authenticated;
grant all on public.vip_payment_orders to service_role;
alter table public.vip_payment_orders enable row level security;
create policy vip_orders_read on public.vip_payment_orders for select to authenticated using(public.is_member(relationship_id,(select auth.uid())) or requested_by=(select auth.uid()) or (select public.has_role(auth.uid(),'admin')));
create unique index vip_order_open_once on public.vip_payment_orders(relationship_id) where status in ('draft','submitted');
create index vip_orders_rel_created on public.vip_payment_orders(relationship_id,created_at desc);
create index vip_orders_requester on public.vip_payment_orders(requested_by);
create index vip_orders_reviewer on public.vip_payment_orders(reviewed_by);
create index vip_orders_plan on public.vip_payment_orders(plan_key);
create index vip_orders_status_created on public.vip_payment_orders(status,created_at desc);
create function public.create_vip_payment(_rel uuid,_plan text) returns uuid language plpgsql security definer set search_path=public as $$
declare p public.vip_payment_plans; k text; result uuid;
begin
 perform public.require_approved();
 if not public.is_member(_rel,auth.uid()) then raise exception 'not_member'; end if;
 perform pg_advisory_xact_lock(hashtext('vip-payment:'||_rel::text));
 select id into result from public.vip_payment_orders where relationship_id=_rel and status in ('draft','submitted');
 if result is not null then return result; end if;
 select * into p from public.vip_payment_plans where key=_plan and enabled;
 if p.key is null then raise exception 'plan_unavailable'; end if;
 select pix_key into k from public.vip_payment_settings where id;
 if coalesce(btrim(k),'')='' then raise exception 'pix_unavailable'; end if;
 insert into public.vip_payment_orders(relationship_id,requested_by,plan_key,price_cents,days,pix_key) values(_rel,auth.uid(),p.key,p.price_cents,p.days,k) returning id into result;
 return result;
end $$;
create function public.submit_vip_receipt(_id uuid,_path text) returns void language plpgsql security definer set search_path=public as $$
declare o public.vip_payment_orders;
begin
 select * into o from public.vip_payment_orders where id=_id for update;
 if o.id is null or o.requested_by is distinct from auth.uid() or not public.is_member(o.relationship_id,auth.uid()) then raise exception 'not_allowed'; end if;
 if o.status='submitted' and o.receipt_path=_path then return; end if;
 if o.status<>'draft' then raise exception 'order_closed'; end if;
 if _path is null or _path not like (auth.uid()::text||'/'||o.id::text||'/%') or not exists(select 1 from storage.objects where bucket_id='vip-receipts' and name=_path) then raise exception 'invalid_receipt'; end if;
 update public.vip_payment_orders set status='submitted',receipt_path=_path where id=_id;
end $$;
create function public.cancel_vip_payment(_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 update public.vip_payment_orders set status='cancelled' where id=_id and requested_by=auth.uid() and status='draft';
 if not found then raise exception 'not_allowed'; end if;
end $$;
create function public.review_vip_payment(_id uuid,_approve boolean,_note text default '') returns timestamptz language plpgsql security definer set search_path=public as $$
declare o public.vip_payment_orders; v timestamptz;
begin
 if not public.has_role(auth.uid(),'admin') then raise exception 'forbidden'; end if;
 if _approve is null or length(coalesce(_note,''))>500 then raise exception 'invalid_review'; end if;
 select * into o from public.vip_payment_orders where id=_id for update;
 if o.id is null then raise exception 'not_found'; end if;
 if o.status='approved' and _approve then return o.granted_until; end if;
 if o.status='rejected' and not _approve then return null; end if;
 if o.status<>'submitted' or o.receipt_path is null then raise exception 'receipt_required'; end if;
 if not _approve and btrim(coalesce(_note,''))='' then raise exception 'reason_required'; end if;
 if _approve then
   if not exists(select 1 from public.relationships where id=o.relationship_id and status='active') then raise exception 'relationship_ended'; end if;
   v:=public.admin_grant_vip(o.relationship_id,o.days);
 end if;
 update public.vip_payment_orders set status=case when _approve then 'approved' else 'rejected' end,reviewed_by=auth.uid(),reviewed_at=now(),review_note=coalesce(_note,''),granted_until=v where id=_id;
 perform public.notify_members(o.relationship_id,null,'vip_payment',case when _approve then 'Casal VIP ativado!' else 'Pagamento precisa de revisão' end,case when _approve then 'O pagamento foi confirmado e o VIP vale para vocês dois.' else _note end,'/vip');
 return v;
end $$;
revoke all on function public.create_vip_payment(uuid,text),public.submit_vip_receipt(uuid,text),public.cancel_vip_payment(uuid),public.review_vip_payment(uuid,boolean,text) from public,anon;
grant execute on function public.create_vip_payment(uuid,text),public.submit_vip_receipt(uuid,text),public.cancel_vip_payment(uuid),public.review_vip_payment(uuid,boolean,text) to authenticated;
create policy vip_receipt_insert on storage.objects for insert to authenticated with check(bucket_id='vip-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text and exists(select 1 from public.vip_payment_orders o where o.id::text=(storage.foldername(name))[2] and o.requested_by=auth.uid() and o.status='draft' and public.is_member(o.relationship_id,auth.uid())));
create policy vip_receipt_read on storage.objects for select to authenticated using(bucket_id='vip-receipts' and ((storage.foldername(name))[1]=(select auth.uid())::text or (select public.has_role(auth.uid(),'admin'))));
