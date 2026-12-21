-- Reversal: recreate create_mystery_journey without the vip_required line and drop trg_journey_finished_memory + mj_finished_memory().

CREATE OR REPLACE FUNCTION public.create_mystery_journey(_rel uuid, _title text, _objective text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare uid uuid := auth.uid(); partner uuid; n integer; v_id uuid;
begin
  if uid is null or not public.is_approved(uid) or not public.is_member(_rel, uid) then raise exception 'not_allowed'; end if;
  select count(*), max(m.user_id::text) filter (where m.user_id <> uid) into n, partner
    from public.relationship_members m where m.relationship_id = _rel and m.status = 'active';
  if n <> 2 or partner is null then raise exception 'no_partner'; end if;
  -- Starting a new experience is a Casal VIP benefit; experiences already started keep working after the VIP ends.
  if not public.is_couple_vip(_rel) then raise exception 'vip_required'; end if;
  if char_length(btrim(coalesce(_title, ''))) not between 2 and 120
     or coalesce(_objective, '') not in ('dating','engagement','trip','gift','birthday','date','anniversary','custom') then raise exception 'invalid_journey'; end if;
  begin
    insert into public.mystery_journeys (relationship_id, organizer_id, partner_id, title_secret, objective_type)
    values (_rel, uid, partner, btrim(_title), _objective) returning id into v_id;
  exception when unique_violation then raise exception 'journey_active'; end;
  return v_id;
end $$;
REVOKE EXECUTE ON FUNCTION public.create_mystery_journey(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_mystery_journey(uuid, text, text) TO authenticated, service_role;

-- A finished experience leaves one shared record in Nossa História, with nothing from the secret planning.
CREATE FUNCTION public.mj_finished_memory() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare n integer;
begin
  if exists (select 1 from public.couple_memories m where m.journey_id = new.id) then return new; end if;
  select count(*) into n from public.mystery_journey_steps s where s.journey_id = new.id and s.status = 'COMPLETED';
  insert into public.couple_memories (relationship_id, author_id, title, description, memory_date, category, journey_id)
  values (new.relationship_id, new.organizer_id, 'Jornada Misteriosa concluída 🎁',
    case when n = 1 then 'Uma missão vivida juntos.' when n > 1 then n || ' missões vividas juntos.' else '' end,
    (now() at time zone 'America/Sao_Paulo')::date, 'mystery_journey', new.id);
  return new;
end $$;
REVOKE EXECUTE ON FUNCTION public.mj_finished_memory() FROM public, anon, authenticated;
CREATE TRIGGER trg_journey_finished_memory AFTER UPDATE OF status ON public.mystery_journeys
  FOR EACH ROW WHEN (new.status = 'completed' AND old.status IS DISTINCT FROM 'completed') EXECUTE FUNCTION public.mj_finished_memory();