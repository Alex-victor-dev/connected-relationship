CREATE TABLE public.couple_fridge_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 200),
  color text NOT NULL DEFAULT 'yellow' CHECK (color IN ('yellow','pink','blue','green')),
  magnet text NOT NULL DEFAULT 'heart' CHECK (magnet IN ('heart','star','flower','robot')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX couple_fridge_notes_rel_idx ON public.couple_fridge_notes(relationship_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.couple_fridge_notes TO authenticated;
GRANT ALL ON public.couple_fridge_notes TO service_role;
ALTER TABLE public.couple_fridge_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read fridge notes" ON public.couple_fridge_notes FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "author posts fridge notes" ON public.couple_fridge_notes FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "members remove fridge notes" ON public.couple_fridge_notes FOR DELETE TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
ALTER TABLE public.couple_fridge_notes REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_fridge_notes;