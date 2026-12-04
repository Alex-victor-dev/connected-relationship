CREATE TABLE public.couple_room_state (
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  spot text NOT NULL DEFAULT 'sofa' CHECK (spot IN ('bed','desk','sofa','kitchen','shelf')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (relationship_id, owner_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.couple_room_state TO authenticated;
GRANT ALL ON public.couple_room_state TO service_role;
ALTER TABLE public.couple_room_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read room state" ON public.couple_room_state FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "owner inserts room state" ON public.couple_room_state FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "owner updates room state" ON public.couple_room_state FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()))
  WITH CHECK (owner_id = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "owner deletes room state" ON public.couple_room_state FOR DELETE TO authenticated
  USING (owner_id = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE TRIGGER touch_couple_room_state BEFORE UPDATE ON public.couple_room_state
  FOR EACH ROW EXECUTE FUNCTION public.touch_robot_style();