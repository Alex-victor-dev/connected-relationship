CREATE TABLE public.couple_decor_layout (
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  item_key text NOT NULL CHECK (item_key LIKE 'decor\_%'),
  x numeric NOT NULL CHECK (x BETWEEN 0 AND 100),
  y numeric NOT NULL CHECK (y BETWEEN 0 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (relationship_id, item_key)
);
GRANT SELECT, INSERT, UPDATE ON public.couple_decor_layout TO authenticated;
GRANT ALL ON public.couple_decor_layout TO service_role;
ALTER TABLE public.couple_decor_layout ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read decor layout" ON public.couple_decor_layout FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "members place owned decor" ON public.couple_decor_layout FOR INSERT TO authenticated
  WITH CHECK (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid())
    AND EXISTS (SELECT 1 FROM public.couple_purchases p WHERE p.relationship_id = couple_decor_layout.relationship_id AND p.item_key = couple_decor_layout.item_key AND p.status = 'owned'));
CREATE POLICY "members move owned decor" ON public.couple_decor_layout FOR UPDATE TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid())
    AND EXISTS (SELECT 1 FROM public.couple_purchases p WHERE p.relationship_id = couple_decor_layout.relationship_id AND p.item_key = couple_decor_layout.item_key AND p.status = 'owned'));