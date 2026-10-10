CREATE OR REPLACE FUNCTION public.on_comment_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE lnk text; vis text := 'shared'; share boolean := true; ev uuid;
BEGIN
  IF new.entity_type = 'complaint' THEN select visibility into vis from public.complaints where id = new.entity_id; lnk := '/reclamacoes';
  ELSIF new.entity_type = 'suggestion' THEN lnk := '/sugestoes';
  ELSIF new.entity_type = 'action' THEN lnk := '/plano';
  ELSE lnk := '/historico';
    select r.share_individual_scores into share from public.relationships r where r.id = new.relationship_id;
  END IF;
  IF vis = 'shared' AND share THEN
    perform public.notify_members(new.relationship_id, new.author_id, 'comment', 'Novo comentário', left(new.body, 140), lnk);
  END IF;
  RETURN new;
END $$;

DROP POLICY "complaints insert" ON public.complaints;
CREATE POLICY "complaints insert" ON public.complaints FOR INSERT TO authenticated
WITH CHECK (author_id = auth.uid() AND public.is_member(relationship_id, auth.uid()) AND
  (area_id IS NULL OR EXISTS (SELECT 1 FROM public.relationship_areas a WHERE a.id = area_id AND a.relationship_id = complaints.relationship_id)));
DROP POLICY "suggestions insert" ON public.suggestions;
CREATE POLICY "suggestions insert" ON public.suggestions FOR INSERT TO authenticated
WITH CHECK (author_id = auth.uid() AND public.is_member(relationship_id, auth.uid()) AND
  (area_id IS NULL OR EXISTS (SELECT 1 FROM public.relationship_areas a WHERE a.id = area_id AND a.relationship_id = suggestions.relationship_id)) AND
  (source_complaint_id IS NULL OR EXISTS (SELECT 1 FROM public.complaints c WHERE c.id = source_complaint_id AND c.relationship_id = suggestions.relationship_id AND (c.author_id = auth.uid() OR c.visibility = 'shared'))));
DROP POLICY "actions insert" ON public.improvement_actions;
CREATE POLICY "actions insert" ON public.improvement_actions FOR INSERT TO authenticated
WITH CHECK (created_by = auth.uid() AND public.is_member(relationship_id, auth.uid()) AND
  (area_id IS NULL OR EXISTS (SELECT 1 FROM public.relationship_areas a WHERE a.id = area_id AND a.relationship_id = improvement_actions.relationship_id)));

CREATE OR REPLACE FUNCTION public.guard_area_refs() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF new.area_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.relationship_areas a WHERE a.id = new.area_id AND a.relationship_id = new.relationship_id) THEN
    RAISE EXCEPTION 'Área inválida para este relacionamento';
  END IF;
  RETURN new;
END $$;
CREATE TRIGGER trg_area_complaint BEFORE UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.guard_area_refs();
CREATE TRIGGER trg_area_suggestion BEFORE UPDATE ON public.suggestions FOR EACH ROW EXECUTE FUNCTION public.guard_area_refs();
CREATE TRIGGER trg_area_action BEFORE UPDATE ON public.improvement_actions FOR EACH ROW EXECUTE FUNCTION public.guard_area_refs();

DROP POLICY "avatar own or partner read" ON storage.objects;
CREATE POLICY "avatar own or partner read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND ((storage.foldername(name))[1] = auth.uid()::text OR
  ((storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
   AND public.shares_relationship(auth.uid(), ((storage.foldername(name))[1])::uuid))));