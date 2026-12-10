CREATE TABLE public.couple_room_finishes (
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  scene text NOT NULL CHECK (scene ~ '^[a-z0-9_]{1,32}$'),
  finishes jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(finishes) = 'object' AND pg_column_size(finishes) < 1024),
  updated_by uuid NOT NULL DEFAULT auth.uid(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (relationship_id, scene)
);
GRANT SELECT, INSERT, UPDATE ON public.couple_room_finishes TO authenticated;
GRANT ALL ON public.couple_room_finishes TO service_role;
ALTER TABLE public.couple_room_finishes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read finishes" ON public.couple_room_finishes FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "Members add finishes" ON public.couple_room_finishes FOR INSERT TO authenticated
  WITH CHECK (updated_by = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "Members change finishes" ON public.couple_room_finishes FOR UPDATE TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()))
  WITH CHECK (updated_by = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));