CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own roles readable" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE TABLE public.user_access (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','BLOCKED')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT ON public.user_access TO authenticated;
GRANT ALL ON public.user_access TO service_role;
ALTER TABLE public.user_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own access readable" ON public.user_access FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Existing accounts keep access; new ones start pending.
INSERT INTO public.user_access (user_id, status) SELECT id, 'APPROVED' FROM public.profiles ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.on_profile_created_access()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_access (user_id, status) VALUES (new.id, 'PENDING') ON CONFLICT DO NOTHING;
  RETURN new;
END $$;
CREATE TRIGGER profile_access_after_insert AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.on_profile_created_access();

CREATE OR REPLACE FUNCTION public.is_approved(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_access WHERE user_id = _uid AND status = 'APPROVED')
$$;

CREATE OR REPLACE FUNCTION public.require_approved()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Seu acesso ainda não foi aprovado'; END IF;
END $$;

-- Restrictive policies: non-approved users can't touch app data via the API.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['activity_log','comments','complaints','evaluations','improvement_action_members','improvement_actions','notifications','regression_alerts','relationship_areas','relationship_invites','relationship_members','relationships','suggestion_approvals','suggestions'] LOOP
    EXECUTE format('CREATE POLICY "Approved users only" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_approved(auth.uid())) WITH CHECK (public.is_approved(auth.uid()))', t);
  END LOOP;
END $$;
CREATE POLICY "Approved users only" ON public.profiles AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.is_approved(auth.uid()) OR id = auth.uid()) WITH CHECK (public.is_approved(auth.uid()) OR id = auth.uid());

-- Admin RPCs
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (id uuid, name text, email text, created_at timestamptz, status text, is_admin boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso restrito a administradores'; END IF;
  RETURN QUERY SELECT p.id, p.name, u.email::text, u.created_at, coalesce(a.status,'PENDING'), public.has_role(p.id,'admin')
    FROM public.profiles p JOIN auth.users u ON u.id = p.id LEFT JOIN public.user_access a ON a.user_id = p.id
    ORDER BY u.created_at DESC;
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_user_status(_user_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso restrito a administradores'; END IF;
  IF _user_id = auth.uid() THEN RAISE EXCEPTION 'Você não pode alterar o próprio status'; END IF;
  IF _status NOT IN ('PENDING','APPROVED','BLOCKED') THEN RAISE EXCEPTION 'Status inválido'; END IF;
  INSERT INTO public.user_access (user_id, status, updated_at, updated_by) VALUES (_user_id, _status, now(), auth.uid())
    ON CONFLICT (user_id) DO UPDATE SET status = excluded.status, updated_at = now(), updated_by = auth.uid();
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_list_users() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_set_user_status(uuid, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_status(uuid, text) TO authenticated;

-- Guard existing privileged RPCs
CREATE OR REPLACE FUNCTION public.accept_invite(_token text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare inv record; uid uuid := auth.uid(); cnt int; rel record; nm text;
begin
  if uid is null then raise exception 'Não autenticado'; end if;
  perform public.require_approved();
  select * into inv from public.relationship_invites
    where token_hash = encode(extensions.digest(coalesce(_token,''), 'sha256'), 'hex') for update;
  if not found then raise exception 'Convite inválido'; end if;
  if inv.status <> 'pending' then raise exception 'Este convite não está mais disponível'; end if;
  if inv.expires_at < now() then raise exception 'Este convite expirou'; end if;
  if inv.invited_by = uid then raise exception 'Você não pode aceitar o próprio convite'; end if;
  select * into rel from public.relationships where id = inv.relationship_id for update;
  if rel.status <> 'active' then raise exception 'Este relacionamento não está mais ativo'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if exists (select 1 from public.relationship_members where user_id = uid and status = 'active') then
    raise exception 'Você já participa de um relacionamento ativo';
  end if;
  select count(*) into cnt from public.relationship_members where relationship_id = rel.id and status = 'active';
  if cnt >= 2 then raise exception 'Este relacionamento já possui dois participantes'; end if;
  insert into public.relationship_members (relationship_id, user_id, role) values (rel.id, uid, 'partner');
  update public.relationship_invites set status = 'accepted', accepted_by = uid, accepted_at = now() where id = inv.id;
  update public.relationship_invites set status = 'cancelled' where relationship_id = rel.id and status = 'pending';
  select name into nm from public.profiles where id = uid;
  perform public.notify_members(rel.id, uid, 'invite_accepted', 'Convite aceito!', coalesce(nm,'Seu par') || ' entrou no relacionamento.', '/meu-relacionamento');
  return rel.id;
end $function$;

CREATE OR REPLACE FUNCTION public.cancel_invite(_invite_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  perform public.require_approved();
  update public.relationship_invites set status = 'cancelled'
  where id = _invite_id and status = 'pending' and public.is_member(relationship_id, auth.uid());
  if not found then raise exception 'Convite não encontrado ou não pode ser cancelado'; end if;
end $function$;

CREATE OR REPLACE FUNCTION public.create_invite(_ttl_hours integer DEFAULT 72)
 RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare rid uuid := public.current_relationship_id(); tok text; cnt int; exp timestamptz;
begin
  perform public.require_approved();
  if rid is null then raise exception 'Você não participa de um relacionamento ativo'; end if;
  select count(*) into cnt from public.relationship_members where relationship_id = rid and status = 'active';
  if cnt >= 2 then raise exception 'O relacionamento já possui dois participantes'; end if;
  if _ttl_hours is null or _ttl_hours < 1 or _ttl_hours > 720 then raise exception 'Validade inválida (1 a 720 horas)'; end if;
  update public.relationship_invites set status = 'cancelled' where relationship_id = rid and status = 'pending';
  tok := encode(extensions.gen_random_bytes(32), 'hex');
  exp := now() + make_interval(hours => _ttl_hours);
  insert into public.relationship_invites (relationship_id, invited_by, token_hash, expires_at)
  values (rid, auth.uid(), encode(extensions.digest(tok, 'sha256'), 'hex'), exp);
  return json_build_object('token', tok, 'expires_at', exp);
end $function$;

CREATE OR REPLACE FUNCTION public.create_relationship(_name text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare rid uuid; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Não autenticado'; end if;
  perform public.require_approved();
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if public.current_relationship_id() is not null then raise exception 'Você já participa de um relacionamento ativo'; end if;
  insert into public.relationships (name, created_by) values (nullif(trim(left(coalesce(_name,''), 120)), ''), uid) returning id into rid;
  insert into public.relationship_members (relationship_id, user_id, role) values (rid, uid, 'owner');
  perform public.seed_default_areas(rid);
  return rid;
end $function$;

CREATE OR REPLACE FUNCTION public.decline_invite(_token text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare inv record;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  perform public.require_approved();
  select * into inv from public.relationship_invites
    where token_hash = encode(extensions.digest(coalesce(_token,''), 'sha256'), 'hex') for update;
  if not found or inv.status <> 'pending' then raise exception 'Convite indisponível'; end if;
  if inv.invited_by = auth.uid() then raise exception 'Use a opção cancelar convite'; end if;
  update public.relationship_invites set status = 'declined' where id = inv.id;
  insert into public.notifications (recipient_id, relationship_id, type, title, message, link)
  values (inv.invited_by, inv.relationship_id, 'invite_declined', 'Convite recusado', 'O convite enviado foi recusado.', '/meu-relacionamento');
end $function$;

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
  update public.relationship_members set status = 'left', left_at = now() where relationship_id = rid and status = 'active';
  update public.relationship_invites set status = 'cancelled' where relationship_id = rid and status = 'pending';
end $function$;