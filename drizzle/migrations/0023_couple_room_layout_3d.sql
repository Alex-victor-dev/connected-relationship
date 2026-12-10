CREATE TABLE public.couple_room_layout_3d (
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  scene text NOT NULL CHECK (scene ~ '^[a-z_]{1,40}$'),
  positions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(positions) = 'array' AND jsonb_array_length(positions) <= 200),
  version integer NOT NULL DEFAULT 1,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (relationship_id, scene)
);
GRANT SELECT ON public.couple_room_layout_3d TO authenticated;
GRANT ALL ON public.couple_room_layout_3d TO service_role;
ALTER TABLE public.couple_room_layout_3d ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read 3D layout" ON public.couple_room_layout_3d FOR SELECT TO authenticated
  USING (public.is_member(relationship_id, auth.uid()) AND public.is_approved(auth.uid()));

CREATE OR REPLACE FUNCTION public.save_couple_layout_3d(_rel uuid, _scene text, _positions jsonb, _expected integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _cur integer; _p jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_member(_rel, auth.uid()) OR NOT public.is_approved(auth.uid()) THEN
    RAISE EXCEPTION 'not_member';
  END IF;
  IF jsonb_typeof(_positions) <> 'array' OR jsonb_array_length(_positions) > 200 THEN RAISE EXCEPTION 'invalid_layout'; END IF;
  FOR _p IN SELECT * FROM jsonb_array_elements(_positions) LOOP
    IF jsonb_typeof(_p->'id') <> 'string' OR jsonb_typeof(_p->'x') <> 'number' OR jsonb_typeof(_p->'z') <> 'number' OR jsonb_typeof(_p->'rotation') <> 'number'
      OR abs((_p->>'x')::numeric) > 20 OR abs((_p->>'z')::numeric) > 20 OR abs((_p->>'rotation')::numeric) > 6.3 THEN
      RAISE EXCEPTION 'invalid_layout';
    END IF;
  END LOOP;
  PERFORM pg_advisory_xact_lock(hashtext('layout3d:' || _rel::text || ':' || _scene));
  SELECT version INTO _cur FROM public.couple_room_layout_3d WHERE relationship_id = _rel AND scene = _scene;
  IF coalesce(_cur, 0) <> coalesce(_expected, 0) THEN RAISE EXCEPTION 'stale_layout'; END IF;
  INSERT INTO public.couple_room_layout_3d (relationship_id, scene, positions, version, updated_by, updated_at)
  VALUES (_rel, _scene, _positions, 1, auth.uid(), now())
  ON CONFLICT (relationship_id, scene) DO UPDATE SET positions = EXCLUDED.positions, version = public.couple_room_layout_3d.version + 1, updated_by = auth.uid(), updated_at = now();
  RETURN coalesce(_cur, 0) + 1;
END $$;
REVOKE ALL ON FUNCTION public.save_couple_layout_3d(uuid, text, jsonb, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_couple_layout_3d(uuid, text, jsonb, integer) TO authenticated;