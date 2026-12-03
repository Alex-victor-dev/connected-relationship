CREATE TABLE public.surprise_robot_styles (
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slot integer NOT NULL CHECK (slot BETWEEN 0 AND 8),
  nickname text NOT NULL DEFAULT '' CHECK (char_length(nickname) <= 24),
  skin text NOT NULL DEFAULT 'classic' CHECK (skin IN ('classic','feminine','masculine','cute','gamer')),
  accessory text NOT NULL DEFAULT 'none' CHECK (accessory IN ('none','bow','cap','crown','glasses','heart','flower','headphones')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (relationship_id, owner_id, slot)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.surprise_robot_styles TO authenticated;
GRANT ALL ON public.surprise_robot_styles TO service_role;
ALTER TABLE public.surprise_robot_styles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read robot styles" ON public.surprise_robot_styles FOR SELECT TO authenticated
  USING (public.is_member(relationship_id, auth.uid()) AND public.is_approved(auth.uid()));
CREATE POLICY "Owner inserts robot styles" ON public.surprise_robot_styles FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND public.is_member(relationship_id, auth.uid()) AND public.is_approved(auth.uid()));
CREATE POLICY "Owner updates robot styles" ON public.surprise_robot_styles FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() AND public.is_member(relationship_id, auth.uid()) AND public.is_approved(auth.uid()))
  WITH CHECK (owner_id = auth.uid() AND public.is_member(relationship_id, auth.uid()) AND public.is_approved(auth.uid()));
CREATE POLICY "Owner deletes robot styles" ON public.surprise_robot_styles FOR DELETE TO authenticated
  USING (owner_id = auth.uid() AND public.is_member(relationship_id, auth.uid()));
CREATE OR REPLACE FUNCTION public.touch_robot_style() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER touch_robot_style BEFORE UPDATE ON public.surprise_robot_styles FOR EACH ROW EXECUTE FUNCTION public.touch_robot_style();