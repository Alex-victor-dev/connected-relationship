DROP INDEX IF EXISTS public.couple_purchases_owned_once;
CREATE UNIQUE INDEX couple_purchases_owned_once ON public.couple_purchases(relationship_id, item_key) WHERE status IN ('proposed','owned') AND item_key NOT LIKE 'decor\_%';
CREATE UNIQUE INDEX couple_purchases_decor_pending_once ON public.couple_purchases(relationship_id, item_key) WHERE status = 'proposed' AND item_key LIKE 'decor\_%';

CREATE OR REPLACE FUNCTION public.propose_couple_resale(_rel uuid, _item text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE p public.couple_purchases; r uuid;
BEGIN
  PERFORM public.require_approved();
  IF NOT public.is_member(_rel, auth.uid()) THEN RAISE EXCEPTION 'not_member'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(_rel::text));
  SELECT id INTO r FROM public.couple_resales WHERE relationship_id = _rel AND item_key = _item AND status = 'proposed';
  IF r IS NOT NULL THEN RETURN r; END IF;
  SELECT * INTO p FROM public.couple_purchases WHERE relationship_id = _rel AND item_key = _item AND status = 'owned' ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'not_owned'; END IF;
  INSERT INTO public.couple_resales (purchase_id, relationship_id, item_key, refund, proposed_by)
  VALUES (p.id, _rel, _item, floor(p.cost * 0.5)::int, auth.uid()) RETURNING id INTO r;
  RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.propose_couple_resale(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.propose_couple_resale(uuid, text) TO authenticated;