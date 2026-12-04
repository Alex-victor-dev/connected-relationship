CREATE TABLE public.couple_room_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('say','invite','touch')),
  spot text CHECK (spot IS NULL OR spot IN ('bed','desk','sofa','kitchen','shelf')),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 140),
  response text CHECK (response IS NULL OR response IN ('accepted','declined')),
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'invite' OR spot IS NOT NULL),
  CHECK (kind <> 'say' OR char_length(btrim(body)) > 0)
);
CREATE INDEX couple_room_events_rel_idx ON public.couple_room_events(relationship_id, created_at DESC);
GRANT SELECT, INSERT ON public.couple_room_events TO authenticated;
GRANT ALL ON public.couple_room_events TO service_role;
ALTER TABLE public.couple_room_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read room events" ON public.couple_room_events FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "sender inserts room events" ON public.couple_room_events FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND response IS NULL AND responded_at IS NULL
    AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));

CREATE OR REPLACE FUNCTION public.respond_room_invite(_id uuid, _accept boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e public.couple_room_events;
BEGIN
  PERFORM public.require_approved();
  SELECT * INTO e FROM public.couple_room_events WHERE id = _id FOR UPDATE;
  IF e.id IS NULL OR e.kind <> 'invite' OR NOT public.is_member(e.relationship_id, auth.uid()) OR e.sender_id = auth.uid() THEN
    RAISE EXCEPTION 'Convite não encontrado';
  END IF;
  IF e.response IS NOT NULL THEN RAISE EXCEPTION 'Este convite já foi respondido'; END IF;
  UPDATE public.couple_room_events SET response = CASE WHEN _accept THEN 'accepted' ELSE 'declined' END, responded_at = now() WHERE id = _id;
  IF _accept THEN
    INSERT INTO public.couple_room_state(relationship_id, owner_id, spot, updated_at)
    VALUES (e.relationship_id, auth.uid(), e.spot, now())
    ON CONFLICT (relationship_id, owner_id) DO UPDATE SET spot = EXCLUDED.spot, updated_at = now();
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.respond_room_invite(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.respond_room_invite(uuid, boolean) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_room_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_room_state;