ALTER TABLE public.user_access DROP CONSTRAINT IF EXISTS user_access_status_check;
ALTER TABLE public.user_access ADD CONSTRAINT user_access_status_check CHECK (status IN ('PENDING','APPROVED','BLOCKED','INACTIVE'));
ALTER TABLE public.user_access ADD COLUMN IF NOT EXISTS approved_via_invite boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.admin_set_user_status(_user_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso restrito a administradores'; END IF;
  IF _user_id = auth.uid() THEN RAISE EXCEPTION 'Você não pode alterar o próprio status'; END IF;
  IF _status NOT IN ('PENDING','APPROVED','BLOCKED','INACTIVE') THEN RAISE EXCEPTION 'Status inválido'; END IF;
  INSERT INTO public.user_access (user_id, status, updated_at, updated_by) VALUES (_user_id, _status, now(), auth.uid())
    ON CONFLICT (user_id) DO UPDATE SET status = excluded.status, approved_via_invite = false, updated_at = now(), updated_by = auth.uid();
END $$;

-- Partner invited by an approved user joins already active.
CREATE OR REPLACE FUNCTION public.accept_invite(_token text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare inv record; uid uuid := auth.uid(); cnt int; rel record; nm text; st text;
begin
  if uid is null then raise exception 'Não autenticado'; end if;
  select status into st from public.user_access where user_id = uid;
  if st = 'BLOCKED' then raise exception 'Seu acesso está bloqueado'; end if;
  select * into inv from public.relationship_invites
    where token_hash = encode(extensions.digest(coalesce(_token,''), 'sha256'), 'hex') for update;
  if not found then raise exception 'Convite inválido'; end if;
  if inv.status <> 'pending' then raise exception 'Este convite não está mais disponível'; end if;
  if inv.expires_at < now() then raise exception 'Este convite expirou'; end if;
  if inv.invited_by = uid then raise exception 'Você não pode aceitar o próprio convite'; end if;
  if not public.is_approved(inv.invited_by) then raise exception 'Quem enviou o convite não tem acesso ativo'; end if;
  select * into rel from public.relationships where id = inv.relationship_id for update;
  if rel.status <> 'active' then raise exception 'Este relacionamento não está mais ativo'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if exists (select 1 from public.relationship_members where user_id = uid and status = 'active') then
    raise exception 'Você já participa de um relacionamento ativo';
  end if;
  select count(*) into cnt from public.relationship_members where relationship_id = rel.id and status = 'active';
  if cnt >= 2 then raise exception 'Este relacionamento já possui dois participantes'; end if;
  if coalesce(st,'PENDING') <> 'APPROVED' then
    insert into public.user_access (user_id, status, approved_via_invite, updated_at, updated_by)
      values (uid, 'APPROVED', true, now(), inv.invited_by)
      on conflict (user_id) do update set status = 'APPROVED', approved_via_invite = true, updated_at = now(), updated_by = inv.invited_by;
  end if;
  insert into public.relationship_members (relationship_id, user_id, role) values (rel.id, uid, 'partner');
  update public.relationship_invites set status = 'accepted', accepted_by = uid, accepted_at = now() where id = inv.id;
  update public.relationship_invites set status = 'cancelled' where relationship_id = rel.id and status = 'pending';
  select name into nm from public.profiles where id = uid;
  perform public.notify_members(rel.id, uid, 'invite_accepted', 'Convite aceito!', coalesce(nm,'Seu par') || ' entrou no relacionamento.', '/meu-relacionamento');
  return rel.id;
end $function$;

-- Ending the relationship deactivates partners who got access through the invite.
CREATE OR REPLACE FUNCTION public.end_relationship(_confirmation text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare rid uuid := public.current_relationship_id();
begin
  perform public.require_approved();
  if rid is null then raise exception 'Nenhum relacionamento ativo'; end if;
  if _confirmation is distinct from 'ENCERRAR' then raise exception 'Confirmação inválida'; end if;
  perform public.notify_members(rid, auth.uid(), 'relationship_ended', 'O vínculo foi encerrado', 'Seu par encerrou o relacionamento na plataforma.', '/');
  update public.notifications set relationship_id = null where relationship_id = rid and type = 'relationship_ended';
  perform set_config('app.bypass', 'on', true);
  update public.relationships set status = 'ended', ended_at = now(), ended_by = auth.uid() where id = rid;
  perform set_config('app.bypass', 'off', true);
  update public.user_access a set status = 'INACTIVE', updated_at = now()
    from public.relationship_members m
    where m.relationship_id = rid and m.status = 'active' and m.user_id = a.user_id
      and a.approved_via_invite and not public.has_role(a.user_id, 'admin');
  update public.relationship_members set status = 'left', left_at = now() where relationship_id = rid and status = 'active';
  update public.relationship_invites set status = 'cancelled' where relationship_id = rid and status = 'pending';
end $function$;