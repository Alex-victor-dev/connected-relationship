CREATE TABLE public.couple_furniture_upgrades (
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  instance_id text NOT NULL,
  level int NOT NULL CHECK (level BETWEEN 2 AND 10),
  cost int NOT NULL CHECK (cost > 0),
  upgraded_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (relationship_id, instance_id, level)
);
GRANT SELECT ON public.couple_furniture_upgrades TO authenticated;
GRANT ALL ON public.couple_furniture_upgrades TO service_role;
ALTER TABLE public.couple_furniture_upgrades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read furniture upgrades" ON public.couple_furniture_upgrades FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));

CREATE OR REPLACE FUNCTION public.furniture_upgrade_cost(_instance text, _level int) RETURNS int LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN _instance = 'builtin:quarto:sofa' THEN (ARRAY[150,350,700,1200])[_level - 1]
    WHEN _instance = 'builtin:quarto:bed' THEN (ARRAY[250,600,1500])[_level - 1]
    WHEN _instance = 'builtin:mansao_dentro:tv_rack' THEN (ARRAY[200,500,1200])[_level - 1]
  END
$$;

CREATE OR REPLACE FUNCTION public.couple_balance(_rel uuid) RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN NOT public.is_member(_rel, auth.uid()) THEN 0 ELSE
   (COALESCE((SELECT sum(coins) FROM public.couple_mission_claims WHERE relationship_id = _rel), 0)
  - COALESCE((SELECT sum(cost) FROM public.couple_purchases WHERE relationship_id = _rel AND status = 'owned'), 0)
  - COALESCE((SELECT sum(cost) FROM public.couple_furniture_upgrades WHERE relationship_id = _rel), 0))::int END
$$;

CREATE OR REPLACE FUNCTION public.upgrade_couple_furniture(_rel uuid, _instance text, _level int) RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _current int; _cost int; _bal int;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_approved(auth.uid()) OR NOT public.is_member(_rel, auth.uid()) THEN RAISE EXCEPTION 'not_member'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('couple_coins:' || _rel::text));
  SELECT COALESCE(max(level), 1) INTO _current FROM public.couple_furniture_upgrades WHERE relationship_id = _rel AND instance_id = _instance;
  IF _level <= _current THEN RETURN _current; END IF; -- idempotent repeat
  IF _level <> _current + 1 THEN RAISE EXCEPTION 'skip_level'; END IF;
  _cost := public.furniture_upgrade_cost(_instance, _level);
  IF _cost IS NULL THEN RAISE EXCEPTION 'not_upgradable'; END IF;
  _bal := public.couple_balance(_rel);
  IF _bal < _cost THEN RAISE EXCEPTION 'insufficient_coins'; END IF;
  INSERT INTO public.couple_furniture_upgrades (relationship_id, instance_id, level, cost, upgraded_by) VALUES (_rel, _instance, _level, _cost, auth.uid());
  RETURN _level;
END $$;
REVOKE EXECUTE ON FUNCTION public.upgrade_couple_furniture(uuid, text, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.upgrade_couple_furniture(uuid, text, int) TO authenticated;