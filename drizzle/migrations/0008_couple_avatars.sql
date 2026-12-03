CREATE TABLE public.couple_avatars (
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skin text NOT NULL DEFAULT 'medium' CHECK (skin IN ('light','fair','medium','tan','brown','deep')),
  hair text NOT NULL DEFAULT 'short' CHECK (hair IN ('short','long','curly','bun','wavy','buzz')),
  hair_color text NOT NULL DEFAULT 'brown' CHECK (hair_color IN ('black','brown','blonde','red','gray','pink')),
  outfit text NOT NULL DEFAULT 'casual' CHECK (outfit IN ('casual','pajama','work','hoodie')),
  outfit_color text NOT NULL DEFAULT 'teal' CHECK (outfit_color IN ('teal','rose','navy','amber','lilac','green')),
  accessory text NOT NULL DEFAULT 'none' CHECK (accessory IN ('none','glasses','headphones','tiara','cap','beard')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (relationship_id, owner_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.couple_avatars TO authenticated;
GRANT ALL ON public.couple_avatars TO service_role;
ALTER TABLE public.couple_avatars ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read avatars" ON public.couple_avatars FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "owner inserts avatar" ON public.couple_avatars FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "owner updates avatar" ON public.couple_avatars FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()))
  WITH CHECK (owner_id = auth.uid() AND public.is_approved(auth.uid()) AND public.is_member(relationship_id, auth.uid()));
CREATE POLICY "owner deletes avatar" ON public.couple_avatars FOR DELETE TO authenticated
  USING (owner_id = auth.uid());
CREATE TRIGGER touch_couple_avatar BEFORE UPDATE ON public.couple_avatars
  FOR EACH ROW EXECUTE FUNCTION public.touch_robot_style();