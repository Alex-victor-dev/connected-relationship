CREATE TABLE public.couple_mission_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  mission_key text NOT NULL,
  period date NOT NULL,
  coins int NOT NULL CHECK (coins > 0),
  claimed_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (relationship_id, mission_key, period)
);
GRANT SELECT ON public.couple_mission_claims TO authenticated;
GRANT ALL ON public.couple_mission_claims TO service_role;
ALTER TABLE public.couple_mission_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read claims" ON public.couple_mission_claims FOR SELECT TO authenticated USING (public.is_member(relationship_id, auth.uid()));

CREATE TABLE public.couple_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  item_key text NOT NULL,
  cost int NOT NULL CHECK (cost >= 0),
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','owned','declined')),
  proposed_by uuid NOT NULL,
  confirmed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz
);
CREATE UNIQUE INDEX couple_purchases_owned_once ON public.couple_purchases(relationship_id, item_key) WHERE status IN ('proposed','owned');
GRANT SELECT ON public.couple_purchases TO authenticated;
GRANT ALL ON public.couple_purchases TO service_role;
ALTER TABLE public.couple_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read purchases" ON public.couple_purchases FOR SELECT TO authenticated USING (public.is_member(relationship_id, auth.uid()));

CREATE OR REPLACE FUNCTION public.shop_item_cost(_item text) RETURNS int LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _item WHEN 'quintal' THEN 150 WHEN 'pet_dog' THEN 120 WHEN 'pet_cat' THEN 120 WHEN 'pet_bunny' THEN 90 ELSE NULL END
$$;

CREATE OR REPLACE FUNCTION public.couple_balance(_rel uuid) RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (COALESCE((SELECT sum(coins) FROM public.couple_mission_claims WHERE relationship_id = _rel), 0)
        - COALESCE((SELECT sum(cost) FROM public.couple_purchases WHERE relationship_id = _rel AND status = 'owned'), 0))::int
$$;
REVOKE EXECUTE ON FUNCTION public.couple_balance(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.couple_balance(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_couple_mission(_rel uuid, _key text) RETURNS int
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE wk timestamptz := date_trunc('week', now()); done boolean; reward int;
BEGIN
  PERFORM public.require_approved();
  IF NOT public.is_member(_rel, auth.uid()) THEN RAISE EXCEPTION 'Sem acesso a este relacionamento'; END IF;
  reward := CASE _key WHEN 'evaluate' THEN 40 WHEN 'fridge' THEN 20 WHEN 'touch' THEN 15 WHEN 'together' THEN 30 WHEN 'talk' THEN 15 ELSE NULL END;
  IF reward IS NULL THEN RAISE EXCEPTION 'Missão desconhecida'; END IF;
  done := CASE _key
    WHEN 'evaluate' THEN EXISTS (SELECT 1 FROM public.evaluations WHERE relationship_id = _rel AND created_at >= wk)
    WHEN 'fridge' THEN EXISTS (SELECT 1 FROM public.couple_fridge_notes WHERE relationship_id = _rel AND created_at >= wk)
    WHEN 'touch' THEN (SELECT count(*) FROM public.couple_room_events WHERE relationship_id = _rel AND kind = 'touch' AND created_at >= wk) >= 3
    WHEN 'together' THEN EXISTS (SELECT 1 FROM public.couple_room_events WHERE relationship_id = _rel AND kind = 'invite' AND response = 'accepted' AND created_at >= wk)
    WHEN 'talk' THEN (SELECT count(*) FROM public.couple_room_events WHERE relationship_id = _rel AND kind = 'say' AND created_at >= wk) >= 5
  END;
  IF NOT done THEN RAISE EXCEPTION 'Essa missão ainda não foi concluída nesta semana'; END IF;
  INSERT INTO public.couple_mission_claims(relationship_id, mission_key, period, coins, claimed_by)
  VALUES (_rel, _key, wk::date, reward, auth.uid())
  ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RAISE EXCEPTION 'Essa missão já foi resgatada nesta semana'; END IF;
  RETURN reward;
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_couple_mission(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_couple_mission(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.propose_couple_purchase(_rel uuid, _item text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c int := public.shop_item_cost(_item); new_id uuid;
BEGIN
  PERFORM public.require_approved();
  IF NOT public.is_member(_rel, auth.uid()) THEN RAISE EXCEPTION 'Sem acesso a este relacionamento'; END IF;
  IF c IS NULL THEN RAISE EXCEPTION 'Item desconhecido'; END IF;
  IF _item LIKE 'pet_%' AND EXISTS (SELECT 1 FROM public.couple_purchases WHERE relationship_id = _rel AND item_key LIKE 'pet_%' AND status IN ('proposed','owned')) THEN
    RAISE EXCEPTION 'Vocês já têm um pet ou uma adoção esperando confirmação';
  END IF;
  IF public.couple_balance(_rel) < c THEN RAISE EXCEPTION 'Moedinhas insuficientes'; END IF;
  INSERT INTO public.couple_purchases(relationship_id, item_key, cost, proposed_by) VALUES (_rel, _item, c, auth.uid()) RETURNING id INTO new_id;
  RETURN new_id;
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Este item já foi comprado ou está esperando confirmação';
END $$;
REVOKE EXECUTE ON FUNCTION public.propose_couple_purchase(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.propose_couple_purchase(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.answer_couple_purchase(_id uuid, _accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.couple_purchases;
BEGIN
  PERFORM public.require_approved();
  SELECT * INTO p FROM public.couple_purchases WHERE id = _id FOR UPDATE;
  IF p.id IS NULL OR NOT public.is_member(p.relationship_id, auth.uid()) THEN RAISE EXCEPTION 'Compra não encontrada'; END IF;
  IF p.status <> 'proposed' THEN RAISE EXCEPTION 'Esta compra já foi respondida'; END IF;
  IF _accept AND p.proposed_by = auth.uid() THEN RAISE EXCEPTION 'Quem confirma é o seu par'; END IF;
  IF _accept THEN
    PERFORM pg_advisory_xact_lock(hashtext(p.relationship_id::text));
    IF public.couple_balance(p.relationship_id) < p.cost THEN RAISE EXCEPTION 'Moedinhas insuficientes'; END IF;
    UPDATE public.couple_purchases SET status = 'owned', confirmed_by = auth.uid(), confirmed_at = now() WHERE id = _id;
  ELSE
    UPDATE public.couple_purchases SET status = 'declined', confirmed_by = auth.uid(), confirmed_at = now() WHERE id = _id;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.answer_couple_purchase(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.answer_couple_purchase(uuid, boolean) TO authenticated;

ALTER TABLE public.couple_room_state DROP CONSTRAINT couple_room_state_spot_check;
ALTER TABLE public.couple_room_state ADD CONSTRAINT couple_room_state_spot_check CHECK (spot = ANY (ARRAY['bed','desk','sofa','kitchen','shelf','hammock','telescope','moon_table','garden','grill','swing','pool','pet_house']));
ALTER TABLE public.couple_room_events DROP CONSTRAINT couple_room_events_spot_check;
ALTER TABLE public.couple_room_events ADD CONSTRAINT couple_room_events_spot_check CHECK (spot IS NULL OR spot = ANY (ARRAY['bed','desk','sofa','kitchen','shelf','hammock','telescope','moon_table','garden','grill','swing','pool','pet_house']));

CREATE OR REPLACE FUNCTION public.guard_locked_room_spot() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.spot IN ('grill','swing','pool','pet_house') AND NOT EXISTS (
    SELECT 1 FROM public.couple_purchases WHERE relationship_id = NEW.relationship_id AND item_key = 'quintal' AND status = 'owned') THEN
    RAISE EXCEPTION 'O Quintal ainda não foi liberado';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_locked_room_spot BEFORE INSERT OR UPDATE ON public.couple_room_state FOR EACH ROW EXECUTE FUNCTION public.guard_locked_room_spot();

ALTER TABLE public.couple_mission_claims REPLICA IDENTITY FULL;
ALTER TABLE public.couple_purchases REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_mission_claims, public.couple_purchases;