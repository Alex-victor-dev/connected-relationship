CREATE TABLE public.surprise_gifts (
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slot integer NOT NULL CHECK (slot BETWEEN 0 AND 8),
  name text NOT NULL DEFAULT '' CHECK (length(name) <= 80),
  message text NOT NULL DEFAULT '' CHECK (length(message) <= 600),
  photo_path text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (relationship_id, owner_id, slot)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.surprise_gifts TO authenticated;
GRANT ALL ON public.surprise_gifts TO service_role;
ALTER TABLE public.surprise_gifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY surprise_gifts_owner_all ON public.surprise_gifts FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND public.is_member(relationship_id, auth.uid()) AND public.is_approved(auth.uid()))
  WITH CHECK (owner_id = auth.uid() AND public.is_member(relationship_id, auth.uid()) AND public.is_approved(auth.uid()));

CREATE TABLE public.surprise_exchanges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  host_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  phase text NOT NULL DEFAULT 'waiting' CHECK (phase IN ('waiting','selecting','confirming','exchanging','complete','cancelled')),
  current_slot integer,
  proposed_by uuid,
  completed integer[] NOT NULL DEFAULT '{}',
  host_sent boolean NOT NULL DEFAULT false, guest_sent boolean NOT NULL DEFAULT false,
  host_opened boolean NOT NULL DEFAULT false, guest_opened boolean NOT NULL DEFAULT false,
  host_ready boolean NOT NULL DEFAULT false, guest_ready boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX surprise_exchanges_rel_idx ON public.surprise_exchanges(relationship_id, created_at DESC);
GRANT SELECT ON public.surprise_exchanges TO authenticated;
GRANT ALL ON public.surprise_exchanges TO service_role;
ALTER TABLE public.surprise_exchanges ENABLE ROW LEVEL SECURITY;
CREATE POLICY surprise_exchanges_member_read ON public.surprise_exchanges FOR SELECT TO authenticated
  USING ((host_id = auth.uid() OR guest_id = auth.uid()) AND public.is_member(relationship_id, auth.uid()) AND public.is_approved(auth.uid()));

CREATE FUNCTION public.surprise_common_slots(_rel uuid, _a uuid, _b uuid) RETURNS integer[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(array_agg(a.slot ORDER BY a.slot), '{}'::integer[])
  FROM public.surprise_gifts a JOIN public.surprise_gifts b ON a.slot = b.slot AND b.relationship_id = _rel AND b.owner_id = _b
  WHERE a.relationship_id = _rel AND a.owner_id = _a AND a.name <> '' AND b.name <> '' AND a.photo_path IS NOT NULL AND b.photo_path IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.surprise_common_slots(uuid,uuid,uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.guard_surprise_gift() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE rel uuid; own uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN rel := OLD.relationship_id; own := OLD.owner_id; ELSE rel := NEW.relationship_id; own := NEW.owner_id; END IF;
  IF EXISTS (SELECT 1 FROM public.surprise_exchanges e WHERE e.relationship_id = rel AND e.phase NOT IN ('complete','cancelled') AND own IN (e.host_id, e.guest_id)) THEN
    RAISE EXCEPTION 'Os presentes ficam travados durante uma troca ativa.';
  END IF;
  IF TG_OP <> 'DELETE' THEN
    IF NEW.photo_path IS NOT NULL AND NEW.photo_path NOT LIKE (NEW.relationship_id::text || '/' || NEW.owner_id::text || '/%') THEN
      RAISE EXCEPTION 'Foto inválida.';
    END IF;
    NEW.updated_at := now();
    RETURN NEW;
  END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER guard_surprise_gift BEFORE INSERT OR UPDATE OR DELETE ON public.surprise_gifts FOR EACH ROW EXECUTE FUNCTION public.guard_surprise_gift();

CREATE FUNCTION public.surprise_exchange_action(_id uuid, _op text, _slot integer DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.surprise_exchanges; me uuid := auth.uid(); rel uuid; partner uuid; h boolean; colors integer[]; result uuid;
BEGIN
  IF me IS NULL OR NOT public.is_approved(me) THEN RAISE EXCEPTION 'Entre com uma conta liberada.'; END IF;
  IF _op = 'create' THEN
    rel := public.current_relationship_id();
    IF rel IS NULL OR NOT public.is_member(rel, me) THEN RAISE EXCEPTION 'Conecte-se ao seu par primeiro.'; END IF;
    PERFORM pg_advisory_xact_lock(hashtext(rel::text));
    SELECT m.user_id INTO partner FROM public.relationship_members m WHERE m.relationship_id = rel AND m.status = 'active' AND m.user_id <> me LIMIT 1;
    IF partner IS NULL THEN RAISE EXCEPTION 'Convide seu par para o relacionamento antes de criar uma troca.'; END IF;
    IF EXISTS (SELECT 1 FROM public.surprise_exchanges e WHERE e.relationship_id = rel AND e.phase NOT IN ('complete','cancelled')) THEN RAISE EXCEPTION 'Já existe uma troca em andamento.'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.surprise_gifts g WHERE g.relationship_id = rel AND g.owner_id = me AND g.name <> '' AND g.photo_path IS NOT NULL) THEN RAISE EXCEPTION 'Prepare pelo menos um presente com nome e foto.'; END IF;
    INSERT INTO public.surprise_exchanges(relationship_id, host_id, guest_id) VALUES (rel, me, partner) RETURNING id INTO result;
    PERFORM public.notify_members(rel, me, 'surpresa', 'Nova troca de surpresas', 'Seu par criou uma troca dos Robôs da Surpresa. Entre na sala!', '/surpresas/' || result::text);
    RETURN result;
  END IF;
  SELECT * INTO r FROM public.surprise_exchanges WHERE id = _id FOR UPDATE;
  IF r.id IS NULL OR me NOT IN (r.host_id, r.guest_id) OR NOT public.is_member(r.relationship_id, me) THEN RAISE EXCEPTION 'Troca não encontrada.'; END IF;
  h := me = r.host_id;
  IF _op = 'cancel' THEN
    IF r.phase IN ('complete','cancelled') THEN RETURN r.id; END IF;
    UPDATE public.surprise_exchanges SET phase = 'cancelled', updated_at = now() WHERE id = r.id; RETURN r.id;
  END IF;
  IF r.phase IN ('complete','cancelled') THEN RAISE EXCEPTION 'Esta troca já terminou.'; END IF;
  colors := public.surprise_common_slots(r.relationship_id, r.host_id, r.guest_id);
  IF _op = 'accept' THEN
    IF h OR r.phase <> 'waiting' THEN RAISE EXCEPTION 'Aguarde seu par entrar.'; END IF;
    IF coalesce(array_length(colors,1),0) = 0 THEN RAISE EXCEPTION 'Prepare pelo menos um presente com nome e foto em uma cor que seu par também usou.'; END IF;
    UPDATE public.surprise_exchanges SET phase = 'selecting', updated_at = now() WHERE id = r.id;
  ELSIF _op = 'choose' THEN
    IF r.phase <> 'selecting' OR _slot IS NULL OR _slot = ANY(r.completed) OR NOT (_slot = ANY(colors)) THEN RAISE EXCEPTION 'Esta cor não está disponível agora.'; END IF;
    UPDATE public.surprise_exchanges SET current_slot = _slot, proposed_by = me, phase = 'confirming', updated_at = now() WHERE id = r.id;
  ELSIF _op = 'decline_color' THEN
    IF r.phase <> 'confirming' THEN RAISE EXCEPTION 'Nada para recusar.'; END IF;
    UPDATE public.surprise_exchanges SET current_slot = NULL, proposed_by = NULL, phase = 'selecting', updated_at = now() WHERE id = r.id;
  ELSIF _op = 'confirm' THEN
    IF r.phase <> 'confirming' OR r.proposed_by = me THEN RAISE EXCEPTION 'Aguarde seu par confirmar a cor.'; END IF;
    UPDATE public.surprise_exchanges SET phase = 'exchanging', updated_at = now() WHERE id = r.id;
  ELSIF _op = 'send' THEN
    IF r.phase <> 'exchanging' THEN RAISE EXCEPTION 'Confirmem a cor primeiro.'; END IF;
    UPDATE public.surprise_exchanges SET host_sent = host_sent OR h, guest_sent = guest_sent OR NOT h, updated_at = now() WHERE id = r.id;
  ELSIF _op = 'open' THEN
    IF r.phase <> 'exchanging' OR NOT (r.host_sent AND r.guest_sent) THEN RAISE EXCEPTION 'Os dois precisam enviar antes de abrir.'; END IF;
    UPDATE public.surprise_exchanges SET host_opened = host_opened OR h, guest_opened = guest_opened OR NOT h, updated_at = now() WHERE id = r.id;
  ELSIF _op = 'ready' THEN
    IF r.phase <> 'exchanging' OR NOT (r.host_opened AND r.guest_opened) THEN RAISE EXCEPTION 'Os dois precisam abrir antes de seguir.'; END IF;
    UPDATE public.surprise_exchanges SET host_ready = host_ready OR h, guest_ready = guest_ready OR NOT h, updated_at = now() WHERE id = r.id RETURNING * INTO r;
    IF r.host_ready AND r.guest_ready THEN
      UPDATE public.surprise_exchanges SET completed = array_append(r.completed, r.current_slot),
        phase = CASE WHEN colors <@ array_append(r.completed, r.current_slot) THEN 'complete' ELSE 'selecting' END,
        current_slot = NULL, proposed_by = NULL, host_sent = false, guest_sent = false, host_opened = false, guest_opened = false,
        host_ready = false, guest_ready = false, updated_at = now() WHERE id = r.id;
    END IF;
  ELSE RAISE EXCEPTION 'Ação inválida.';
  END IF;
  RETURN r.id;
END $$;
REVOKE ALL ON FUNCTION public.surprise_exchange_action(uuid,text,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.surprise_exchange_action(uuid,text,integer) TO authenticated;

CREATE FUNCTION public.surprise_exchange_state(_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.surprise_exchanges; me uuid := auth.uid(); h boolean; colors integer[]; gift jsonb; opened jsonb;
BEGIN
  SELECT * INTO r FROM public.surprise_exchanges WHERE id = _id;
  IF me IS NULL OR r.id IS NULL OR me NOT IN (r.host_id, r.guest_id) OR NOT public.is_member(r.relationship_id, me) OR NOT public.is_approved(me) THEN RAISE EXCEPTION 'Troca não encontrada.'; END IF;
  h := me = r.host_id;
  colors := public.surprise_common_slots(r.relationship_id, r.host_id, r.guest_id);
  IF r.phase = 'exchanging' AND (CASE WHEN h THEN r.host_opened ELSE r.guest_opened END) THEN
    SELECT jsonb_build_object('slot', g.slot, 'name', g.name, 'message', g.message, 'photo_path', g.photo_path) INTO gift
    FROM public.surprise_gifts g WHERE g.relationship_id = r.relationship_id AND g.owner_id = CASE WHEN h THEN r.guest_id ELSE r.host_id END AND g.slot = r.current_slot;
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('slot', g.slot, 'name', g.name, 'message', g.message, 'photo_path', g.photo_path) ORDER BY g.slot), '[]'::jsonb) INTO opened
  FROM public.surprise_gifts g WHERE g.relationship_id = r.relationship_id AND g.owner_id = CASE WHEN h THEN r.guest_id ELSE r.host_id END AND g.slot = ANY(r.completed);
  RETURN jsonb_build_object('id', r.id, 'phase', r.phase, 'slot', r.current_slot, 'completed', to_jsonb(r.completed), 'colors', to_jsonb(colors),
    'isHost', h, 'proposedByMe', r.proposed_by = me,
    'mySent', CASE WHEN h THEN r.host_sent ELSE r.guest_sent END, 'otherSent', CASE WHEN h THEN r.guest_sent ELSE r.host_sent END,
    'myOpened', CASE WHEN h THEN r.host_opened ELSE r.guest_opened END, 'otherOpened', CASE WHEN h THEN r.guest_opened ELSE r.host_opened END,
    'myReady', CASE WHEN h THEN r.host_ready ELSE r.guest_ready END, 'otherReady', CASE WHEN h THEN r.guest_ready ELSE r.host_ready END,
    'gift', gift, 'received', opened);
END $$;
REVOKE ALL ON FUNCTION public.surprise_exchange_state(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.surprise_exchange_state(uuid) TO authenticated;

CREATE FUNCTION public.can_view_surprise_photo(_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.surprise_gifts g JOIN public.surprise_exchanges e
      ON e.relationship_id = g.relationship_id AND g.owner_id IN (e.host_id, e.guest_id) AND g.owner_id <> auth.uid()
    WHERE g.photo_path = _name AND auth.uid() IN (e.host_id, e.guest_id)
      AND public.is_member(e.relationship_id, auth.uid()) AND public.is_approved(auth.uid())
      AND (g.slot = ANY(e.completed) OR (e.phase = 'exchanging' AND e.current_slot = g.slot
        AND CASE WHEN auth.uid() = e.host_id THEN e.host_opened ELSE e.guest_opened END)));
$$;
REVOKE ALL ON FUNCTION public.can_view_surprise_photo(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_surprise_photo(text) TO authenticated;

CREATE POLICY surprise_photos_owner_rw ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'surprise-photos' AND (storage.foldername(name))[2] = auth.uid()::text AND public.is_member(((storage.foldername(name))[1])::uuid, auth.uid()) AND public.is_approved(auth.uid()))
  WITH CHECK (bucket_id = 'surprise-photos' AND (storage.foldername(name))[2] = auth.uid()::text AND public.is_member(((storage.foldername(name))[1])::uuid, auth.uid()) AND public.is_approved(auth.uid()));
CREATE POLICY surprise_photos_partner_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'surprise-photos' AND public.can_view_surprise_photo(name));

CREATE FUNCTION public.is_surprise_member(_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.surprise_exchanges e WHERE e.id = _id AND auth.uid() IN (e.host_id, e.guest_id) AND public.is_member(e.relationship_id, auth.uid()));
$$;
REVOKE ALL ON FUNCTION public.is_surprise_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_surprise_member(uuid) TO authenticated;
CREATE FUNCTION public.ring_surprise_exchange() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN PERFORM realtime.send('{}'::jsonb, 'changed', 'surprise:' || NEW.id::text, true); RETURN NEW; END $$;
CREATE TRIGGER surprise_exchange_changed AFTER UPDATE ON public.surprise_exchanges FOR EACH ROW EXECUTE FUNCTION public.ring_surprise_exchange();
CREATE POLICY surprise_exchange_broadcast ON realtime.messages FOR SELECT TO authenticated
  USING (realtime.topic() LIKE 'surprise:%' AND public.is_surprise_member(substring(realtime.topic() FROM 10)::uuid));