ALTER TABLE public.surprise_gifts ADD COLUMN reaction text NOT NULL DEFAULT 'celebrate' CHECK (reaction IN ('celebrate','kiss','love','wink'));

CREATE OR REPLACE FUNCTION public.surprise_exchange_state(_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.surprise_exchanges; me uuid := auth.uid(); h boolean; colors integer[]; gift jsonb; opened jsonb;
BEGIN
  SELECT * INTO r FROM public.surprise_exchanges WHERE id = _id;
  IF me IS NULL OR r.id IS NULL OR me NOT IN (r.host_id, r.guest_id) OR NOT public.is_member(r.relationship_id, me) OR NOT public.is_approved(me) THEN RAISE EXCEPTION 'Troca não encontrada.'; END IF;
  h := me = r.host_id;
  colors := public.surprise_common_slots(r.relationship_id, r.host_id, r.guest_id);
  IF r.phase = 'exchanging' AND (CASE WHEN h THEN r.host_opened ELSE r.guest_opened END) THEN
    SELECT jsonb_build_object('slot', g.slot, 'name', g.name, 'message', g.message, 'photo_path', g.photo_path, 'reaction', g.reaction) INTO gift
    FROM public.surprise_gifts g WHERE g.relationship_id = r.relationship_id AND g.owner_id = CASE WHEN h THEN r.guest_id ELSE r.host_id END AND g.slot = r.current_slot;
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('slot', g.slot, 'name', g.name, 'message', g.message, 'photo_path', g.photo_path, 'reaction', g.reaction) ORDER BY g.slot), '[]'::jsonb) INTO opened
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