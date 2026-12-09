ALTER TABLE public.couple_purchases DROP CONSTRAINT IF EXISTS couple_purchases_status_check;
ALTER TABLE public.couple_purchases ADD CONSTRAINT couple_purchases_status_check CHECK (status = ANY (ARRAY['proposed','owned','declined','sold']));

CREATE TABLE public.couple_resales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id uuid NOT NULL REFERENCES public.couple_purchases(id) ON DELETE CASCADE,
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  item_key text NOT NULL,
  refund integer NOT NULL CHECK (refund >= 0),
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','sold','declined')),
  proposed_by uuid NOT NULL,
  answered_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz
);
CREATE UNIQUE INDEX couple_resales_open_once ON public.couple_resales (purchase_id) WHERE status IN ('proposed','sold');
GRANT SELECT ON public.couple_resales TO authenticated;
GRANT ALL ON public.couple_resales TO service_role;
ALTER TABLE public.couple_resales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read resales" ON public.couple_resales FOR SELECT TO authenticated USING (public.is_member(relationship_id, auth.uid()));

CREATE OR REPLACE FUNCTION public.couple_balance(_rel uuid) RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN NOT public.is_member(_rel, auth.uid()) THEN 0 ELSE
   (COALESCE((SELECT sum(coins) FROM public.couple_mission_claims WHERE relationship_id = _rel), 0)
  - COALESCE((SELECT sum(cost) FROM public.couple_purchases WHERE relationship_id = _rel AND status IN ('owned','sold')), 0)
  - COALESCE((SELECT sum(cost) FROM public.couple_furniture_upgrades WHERE relationship_id = _rel), 0)
  + COALESCE((SELECT sum(refund) FROM public.couple_resales WHERE relationship_id = _rel AND status = 'sold'), 0))::int END
$$;

CREATE OR REPLACE FUNCTION public.propose_couple_resale(_rel uuid, _item text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE p public.couple_purchases; r uuid;
BEGIN
  PERFORM public.require_approved();
  IF NOT public.is_member(_rel, auth.uid()) THEN RAISE EXCEPTION 'not_member'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(_rel::text));
  SELECT * INTO p FROM public.couple_purchases WHERE relationship_id = _rel AND item_key = _item AND status = 'owned' FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'not_owned'; END IF;
  SELECT id INTO r FROM public.couple_resales WHERE purchase_id = p.id AND status = 'proposed';
  IF r IS NOT NULL THEN RETURN r; END IF;
  INSERT INTO public.couple_resales (purchase_id, relationship_id, item_key, refund, proposed_by)
  VALUES (p.id, _rel, _item, floor(p.cost * 0.5)::int, auth.uid()) RETURNING id INTO r;
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.answer_couple_resale(_id uuid, _accept boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE s public.couple_resales;
BEGIN
  PERFORM public.require_approved();
  SELECT * INTO s FROM public.couple_resales WHERE id = _id FOR UPDATE;
  IF s.id IS NULL OR NOT public.is_member(s.relationship_id, auth.uid()) THEN RAISE EXCEPTION 'not_found'; END IF;
  IF s.status <> 'proposed' THEN RETURN; END IF;
  IF _accept AND s.proposed_by = auth.uid() THEN RAISE EXCEPTION 'partner_only'; END IF;
  IF _accept THEN
    UPDATE public.couple_purchases SET status = 'sold' WHERE id = s.purchase_id AND status = 'owned';
    IF NOT FOUND THEN RAISE EXCEPTION 'not_owned'; END IF;
    UPDATE public.couple_resales SET status = 'sold', answered_by = auth.uid(), answered_at = now() WHERE id = _id;
  ELSE
    UPDATE public.couple_resales SET status = 'declined', answered_by = auth.uid(), answered_at = now() WHERE id = _id;
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.propose_couple_resale(uuid, text) FROM public, anon;
REVOKE ALL ON FUNCTION public.answer_couple_resale(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.propose_couple_resale(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.answer_couple_resale(uuid, boolean) TO authenticated;