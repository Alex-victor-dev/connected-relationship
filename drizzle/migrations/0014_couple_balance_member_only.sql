CREATE OR REPLACE FUNCTION public.couple_balance(_rel uuid) RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN NOT public.is_member(_rel, auth.uid()) THEN 0 ELSE
   (COALESCE((SELECT sum(coins) FROM public.couple_mission_claims WHERE relationship_id = _rel), 0)
  - COALESCE((SELECT sum(cost) FROM public.couple_purchases WHERE relationship_id = _rel AND status = 'owned'), 0))::int END
$$;