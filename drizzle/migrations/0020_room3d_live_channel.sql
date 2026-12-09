CREATE POLICY room3d_live_read ON realtime.messages FOR SELECT TO authenticated
  USING (realtime.topic() LIKE 'room3d:%' AND public.is_member(substring(realtime.topic() FROM 8)::uuid, auth.uid()));
CREATE POLICY room3d_live_write ON realtime.messages FOR INSERT TO authenticated
  WITH CHECK (realtime.topic() LIKE 'room3d:%' AND public.is_member(substring(realtime.topic() FROM 8)::uuid, auth.uid()));