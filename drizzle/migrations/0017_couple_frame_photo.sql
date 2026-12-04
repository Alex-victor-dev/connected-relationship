CREATE POLICY couple_frame_members_rw ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'couple-frame' AND public.is_member(((storage.foldername(name))[1])::uuid, auth.uid()) AND public.is_approved(auth.uid()))
  WITH CHECK (bucket_id = 'couple-frame' AND public.is_member(((storage.foldername(name))[1])::uuid, auth.uid()) AND public.is_approved(auth.uid()));