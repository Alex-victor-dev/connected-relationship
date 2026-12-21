-- Reversal: drop the mj_* / journey_* / *_relationship_stage functions, the storage and realtime policies named journey_*,
-- the tables below and relationships.stage / stage_changed_at. Nothing pre-existing is altered besides those two columns.

ALTER TABLE public.relationships
  ADD COLUMN stage text NOT NULL DEFAULT 'namorados' CHECK (stage IN ('namorados','noivos','casados')),
  ADD COLUMN stage_changed_at timestamptz;

CREATE TABLE public.mystery_journeys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  organizer_id uuid NOT NULL REFERENCES public.profiles(id),
  partner_id uuid NOT NULL REFERENCES public.profiles(id),
  title_secret text NOT NULL CHECK (char_length(btrim(title_secret)) BETWEEN 2 AND 120),
  objective_type text NOT NULL DEFAULT 'custom' CHECK (objective_type IN ('dating','engagement','trip','gift','birthday','date','anniversary','custom')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed','cancelled')),
  celebration_title text NOT NULL DEFAULT '' CHECK (char_length(celebration_title) <= 140),
  celebration_message text NOT NULL DEFAULT '' CHECK (char_length(celebration_message) <= 4000),
  revealed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX mystery_journeys_one_live ON public.mystery_journeys (relationship_id, organizer_id) WHERE status IN ('active','paused');
CREATE INDEX mystery_journeys_org_idx ON public.mystery_journeys (organizer_id);
CREATE INDEX mystery_journeys_partner_idx ON public.mystery_journeys (partner_id, relationship_id);

CREATE TABLE public.mystery_journey_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id uuid NOT NULL REFERENCES public.mystery_journeys(id) ON DELETE CASCADE,
  position integer NOT NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  instruction text NOT NULL CHECK (char_length(btrim(instruction)) BETWEEN 1 AND 2000),
  completion_type text NOT NULL DEFAULT 'confirm' CHECK (completion_type IN ('confirm','photo','text')),
  requires_approval boolean NOT NULL DEFAULT false,
  release_type text NOT NULL DEFAULT 'manual' CHECK (release_type IN ('immediate','manual','scheduled','after_previous')),
  scheduled_for timestamptz,
  show_countdown boolean NOT NULL DEFAULT false,
  depends_on_step_id uuid REFERENCES public.mystery_journey_steps(id) ON DELETE SET NULL,
  completion_message text NOT NULL DEFAULT '' CHECK (char_length(completion_message) <= 1000),
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','HIDDEN','SCHEDULED','AVAILABLE','REVEALED','IN_PROGRESS','PENDING_APPROVAL','COMPLETED','DEFERRED','DECLINED','CANCELLED')),
  decline_note text NOT NULL DEFAULT '' CHECK (char_length(decline_note) <= 500),
  released_at timestamptz, revealed_at timestamptz, started_at timestamptz, submitted_at timestamptz, completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mystery_journey_steps_journey_idx ON public.mystery_journey_steps (journey_id, position);
CREATE INDEX mystery_journey_steps_dep_idx ON public.mystery_journey_steps (depends_on_step_id);
CREATE INDEX mystery_journey_steps_due_idx ON public.mystery_journey_steps (scheduled_for) WHERE status = 'SCHEDULED';

CREATE TABLE public.mystery_journey_step_hints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id uuid NOT NULL REFERENCES public.mystery_journeys(id) ON DELETE CASCADE,
  step_id uuid NOT NULL REFERENCES public.mystery_journey_steps(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
  revealed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mystery_journey_step_hints_step_idx ON public.mystery_journey_step_hints (step_id, position);
CREATE INDEX mystery_journey_step_hints_journey_idx ON public.mystery_journey_step_hints (journey_id);

CREATE TABLE public.mystery_journey_step_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id uuid NOT NULL REFERENCES public.mystery_journeys(id) ON DELETE CASCADE,
  step_id uuid REFERENCES public.mystery_journey_steps(id) ON DELETE CASCADE,
  path text NOT NULL UNIQUE,
  media_type text NOT NULL DEFAULT 'photo' CHECK (media_type IN ('photo','video')),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mystery_journey_step_attachments_step_idx ON public.mystery_journey_step_attachments (step_id);
CREATE INDEX mystery_journey_step_attachments_journey_idx ON public.mystery_journey_step_attachments (journey_id);

CREATE TABLE public.mystery_journey_step_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id uuid NOT NULL REFERENCES public.mystery_journeys(id) ON DELETE CASCADE,
  step_id uuid NOT NULL REFERENCES public.mystery_journey_steps(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  path text UNIQUE,
  media_type text NOT NULL DEFAULT 'photo' CHECK (media_type IN ('photo','video')),
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mystery_journey_step_submissions_step_idx ON public.mystery_journey_step_submissions (step_id, created_at);
CREATE INDEX mystery_journey_step_submissions_journey_idx ON public.mystery_journey_step_submissions (journey_id);
CREATE INDEX mystery_journey_step_submissions_author_idx ON public.mystery_journey_step_submissions (author_id);

CREATE TABLE public.couple_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 140),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 4000),
  memory_date date NOT NULL,
  category text NOT NULL DEFAULT 'custom' CHECK (category IN ('dating','engagement','wedding','trip','mystery_journey','birthday','anniversary','custom')),
  location text NOT NULL DEFAULT '' CHECK (char_length(location) <= 140),
  journey_id uuid REFERENCES public.mystery_journeys(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX couple_memories_rel_idx ON public.couple_memories (relationship_id, memory_date DESC);
CREATE INDEX couple_memories_author_idx ON public.couple_memories (author_id);
CREATE INDEX couple_memories_journey_idx ON public.couple_memories (journey_id);

CREATE TABLE public.couple_memory_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id uuid NOT NULL REFERENCES public.couple_memories(id) ON DELETE CASCADE,
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  path text NOT NULL UNIQUE,
  media_type text NOT NULL DEFAULT 'photo' CHECK (media_type IN ('photo','video')),
  caption text NOT NULL DEFAULT '' CHECK (char_length(caption) <= 300),
  is_cover boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX couple_memory_media_memory_idx ON public.couple_memory_media (memory_id, position);
CREATE INDEX couple_memory_media_rel_idx ON public.couple_memory_media (relationship_id);
CREATE INDEX couple_memory_media_author_idx ON public.couple_memory_media (created_by);

CREATE TABLE public.relationship_stage_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES public.profiles(id),
  target_stage text NOT NULL CHECK (target_stage IN ('noivos','casados')),
  event_date date NOT NULL,
  journey_id uuid REFERENCES public.mystery_journeys(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','declined','cancelled')),
  answered_by uuid REFERENCES public.profiles(id),
  answered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX relationship_stage_requests_one_pending ON public.relationship_stage_requests (relationship_id) WHERE status = 'pending';
CREATE INDEX relationship_stage_requests_rel_idx ON public.relationship_stage_requests (relationship_id, created_at DESC);
CREATE INDEX relationship_stage_requests_journey_idx ON public.relationship_stage_requests (journey_id);

-- Secret tables: read-only for the organizer; every write goes through RPCs. The participant has no row access at all.
GRANT SELECT ON public.mystery_journeys, public.mystery_journey_steps, public.mystery_journey_step_hints,
  public.mystery_journey_step_attachments, public.mystery_journey_step_submissions, public.relationship_stage_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.couple_memories, public.couple_memory_media TO authenticated;
GRANT ALL ON public.mystery_journeys, public.mystery_journey_steps, public.mystery_journey_step_hints, public.mystery_journey_step_attachments,
  public.mystery_journey_step_submissions, public.relationship_stage_requests, public.couple_memories, public.couple_memory_media TO service_role;

ALTER TABLE public.mystery_journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mystery_journey_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mystery_journey_step_hints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mystery_journey_step_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mystery_journey_step_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_memory_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relationship_stage_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY journey_organizer_read ON public.mystery_journeys FOR SELECT TO authenticated
  USING (organizer_id = (select auth.uid()) AND public.is_member(relationship_id, (select auth.uid())));
CREATE POLICY journey_steps_organizer_read ON public.mystery_journey_steps FOR SELECT TO authenticated
  USING (journey_id IN (SELECT j.id FROM public.mystery_journeys j WHERE j.organizer_id = (select auth.uid())));
CREATE POLICY journey_hints_organizer_read ON public.mystery_journey_step_hints FOR SELECT TO authenticated
  USING (journey_id IN (SELECT j.id FROM public.mystery_journeys j WHERE j.organizer_id = (select auth.uid())));
CREATE POLICY journey_attachments_organizer_read ON public.mystery_journey_step_attachments FOR SELECT TO authenticated
  USING (journey_id IN (SELECT j.id FROM public.mystery_journeys j WHERE j.organizer_id = (select auth.uid())));
CREATE POLICY journey_submissions_organizer_read ON public.mystery_journey_step_submissions FOR SELECT TO authenticated
  USING (journey_id IN (SELECT j.id FROM public.mystery_journeys j WHERE j.organizer_id = (select auth.uid())));
CREATE POLICY stage_requests_members_read ON public.relationship_stage_requests FOR SELECT TO authenticated
  USING (public.is_member(relationship_id, (select auth.uid())));

CREATE POLICY memories_members_read ON public.couple_memories FOR SELECT TO authenticated
  USING (public.is_member(relationship_id, (select auth.uid())));
CREATE POLICY memories_author_insert ON public.couple_memories FOR INSERT TO authenticated
  WITH CHECK (author_id = (select auth.uid()) AND journey_id IS NULL AND public.is_member(relationship_id, (select auth.uid())) AND public.is_approved((select auth.uid())));
CREATE POLICY memories_author_update ON public.couple_memories FOR UPDATE TO authenticated
  USING (author_id = (select auth.uid()) AND public.is_member(relationship_id, (select auth.uid())))
  WITH CHECK (author_id = (select auth.uid()) AND public.is_member(relationship_id, (select auth.uid())));
CREATE POLICY memories_author_delete ON public.couple_memories FOR DELETE TO authenticated
  USING (author_id = (select auth.uid()) AND public.is_member(relationship_id, (select auth.uid())));

CREATE POLICY memory_media_members_read ON public.couple_memory_media FOR SELECT TO authenticated
  USING (public.is_member(relationship_id, (select auth.uid())));
CREATE POLICY memory_media_author_insert ON public.couple_memory_media FOR INSERT TO authenticated
  WITH CHECK (created_by = (select auth.uid()) AND public.is_member(relationship_id, (select auth.uid())) AND public.is_approved((select auth.uid()))
    AND path LIKE relationship_id::text || '/memories/' || (select auth.uid())::text || '/%'
    AND EXISTS (SELECT 1 FROM public.couple_memories m WHERE m.id = memory_id AND m.relationship_id = couple_memory_media.relationship_id));
CREATE POLICY memory_media_author_update ON public.couple_memory_media FOR UPDATE TO authenticated
  USING (created_by = (select auth.uid()) AND public.is_member(relationship_id, (select auth.uid())))
  WITH CHECK (created_by = (select auth.uid()) AND public.is_member(relationship_id, (select auth.uid())));
CREATE POLICY memory_media_author_delete ON public.couple_memory_media FOR DELETE TO authenticated
  USING (created_by = (select auth.uid()) AND public.is_member(relationship_id, (select auth.uid())));

-- A memory keeps its couple, author and journey link for good.
CREATE FUNCTION public.guard_couple_memory() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
begin
  if new.relationship_id is distinct from old.relationship_id or new.author_id is distinct from old.author_id or new.journey_id is distinct from old.journey_id then
    raise exception 'not_allowed';
  end if;
  return new;
end $$;
CREATE TRIGGER trg_guard_couple_memory BEFORE UPDATE ON public.couple_memories FOR EACH ROW EXECUTE FUNCTION public.guard_couple_memory();

-- ---------- internal helpers (never callable by app users) ----------
CREATE FUNCTION public.mj_lock(_journey uuid, _role text) RETURNS public.mystery_journeys
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare j public.mystery_journeys; uid uuid := auth.uid();
begin
  if uid is null or not public.is_approved(uid) then raise exception 'not_allowed'; end if;
  select * into j from public.mystery_journeys where id = _journey for update;
  if not found then raise exception 'not_allowed'; end if;
  if not public.is_member(j.relationship_id, j.organizer_id) or not public.is_member(j.relationship_id, j.partner_id) then raise exception 'not_allowed'; end if;
  if (_role = 'organizer' and j.organizer_id <> uid) or (_role = 'partner' and j.partner_id <> uid) or _role not in ('organizer','partner') then
    raise exception 'not_allowed';
  end if;
  return j;
end $$;

CREATE FUNCTION public.mj_ring(_organizer uuid, _partner uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
begin
  perform realtime.send('{}'::jsonb, 'changed', 'journey:' || _organizer::text, true);
  if _partner is not null then perform realtime.send('{}'::jsonb, 'changed', 'journey:' || _partner::text, true); end if;
end $$;

CREATE FUNCTION public.mj_notify(_to uuid, _rel uuid, _title text, _msg text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  insert into public.notifications (recipient_id, relationship_id, type, title, message, link)
  values (_to, _rel, 'mystery_journey', _title, _msg, '/jornada-misteriosa');
$$;

-- Officially releases scheduled steps whose time has come. Paused, completed or cancelled journeys release nothing.
CREATE FUNCTION public.mj_release_due(_journey uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare r record; n integer := 0;
begin
  for r in
    select s.id, j.organizer_id, j.partner_id, j.relationship_id
    from public.mystery_journey_steps s join public.mystery_journeys j on j.id = s.journey_id
    where s.status = 'SCHEDULED' and s.scheduled_for <= now() and j.status = 'active' and (_journey is null or j.id = _journey)
    order by s.scheduled_for
    for update of s skip locked for share of j
  loop
    update public.mystery_journey_steps set status = 'AVAILABLE', released_at = now(), updated_at = now() where id = r.id and status = 'SCHEDULED';
    if found then
      n := n + 1;
      perform public.mj_notify(r.partner_id, r.relationship_id, 'Uma nova caixa misteriosa chegou 🎁', 'Abra para revelar sua missão.');
      perform public.mj_ring(r.organizer_id, r.partner_id);
    end if;
  end loop;
  return n;
end $$;

-- Releases "after the previous one" steps whose explicit dependency is completed. Only for active journeys.
CREATE FUNCTION public.mj_release_ready(_journey uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare j public.mystery_journeys; n integer;
begin
  select * into j from public.mystery_journeys where id = _journey;
  if not found or j.status <> 'active' then return 0; end if;
  update public.mystery_journey_steps s set status = 'AVAILABLE', released_at = now(), updated_at = now()
  where s.journey_id = j.id and s.status = 'HIDDEN' and s.release_type = 'after_previous' and s.depends_on_step_id is not null
    and exists (select 1 from public.mystery_journey_steps d where d.id = s.depends_on_step_id and d.status = 'COMPLETED');
  get diagnostics n = row_count;
  if n > 0 then
    perform public.mj_notify(j.partner_id, j.relationship_id, 'Uma nova caixa misteriosa chegou 🎁', 'Abra para revelar sua missão.');
    perform public.mj_ring(j.organizer_id, j.partner_id);
  end if;
  return n;
end $$;

CREATE FUNCTION public.process_scheduled_journey_steps() RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$ select public.mj_release_due(null); $$;

-- What the participant may know about one step. Closed boxes and countdowns carry no content.
CREATE FUNCTION public.mj_step_doc(s public.mystery_journey_steps) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  select case
    when s.status = 'SCHEDULED' then jsonb_build_object('id', s.id, 'status', 'SCHEDULED', 'scheduled_for', s.scheduled_for)
    when s.status = 'AVAILABLE' then jsonb_build_object('id', s.id, 'status', 'AVAILABLE', 'released_at', s.released_at)
    else jsonb_build_object('id', s.id, 'status', s.status, 'released_at', s.released_at, 'revealed_at', s.revealed_at, 'completed_at', s.completed_at,
      'title', s.title, 'instruction', s.instruction, 'completion_type', s.completion_type, 'requires_approval', s.requires_approval,
      'completion_message', case when s.status = 'COMPLETED' then s.completion_message else '' end,
      'hints', (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'revealed', h.revealed_at is not null,
          'body', case when h.revealed_at is not null then h.body end) order by h.position, h.created_at), '[]'::jsonb)
        from public.mystery_journey_step_hints h where h.step_id = s.id),
      'attachments', (select coalesce(jsonb_agg(jsonb_build_object('path', a.path, 'type', a.media_type) order by a.position, a.created_at), '[]'::jsonb)
        from public.mystery_journey_step_attachments a where a.step_id = s.id),
      'submissions', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'body', b.body, 'path', b.path, 'type', b.media_type, 'status', b.status) order by b.created_at), '[]'::jsonb)
        from public.mystery_journey_step_submissions b where b.step_id = s.id))
  end;
$$;

-- ---------- organizer RPCs ----------
CREATE FUNCTION public.create_mystery_journey(_rel uuid, _title text, _objective text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare uid uuid := auth.uid(); partner uuid; n integer; v_id uuid;
begin
  if uid is null or not public.is_approved(uid) or not public.is_member(_rel, uid) then raise exception 'not_allowed'; end if;
  select count(*), max(m.user_id::text) filter (where m.user_id <> uid) into n, partner
    from public.relationship_members m where m.relationship_id = _rel and m.status = 'active';
  if n <> 2 or partner is null then raise exception 'no_partner'; end if;
  if char_length(btrim(coalesce(_title, ''))) not between 2 and 120
     or coalesce(_objective, '') not in ('dating','engagement','trip','gift','birthday','date','anniversary','custom') then raise exception 'invalid_journey'; end if;
  begin
    insert into public.mystery_journeys (relationship_id, organizer_id, partner_id, title_secret, objective_type)
    values (_rel, uid, partner, btrim(_title), _objective) returning id into v_id;
  exception when unique_violation then raise exception 'journey_active'; end;
  return v_id;
end $$;

CREATE FUNCTION public.save_journey_step(_journey uuid, _step uuid, _data jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare j public.mystery_journeys; s public.mystery_journey_steps; v_id uuid; v_status text; h text; i integer := 0;
  v_title text := btrim(coalesce(_data->>'title', '')); v_instr text := btrim(coalesce(_data->>'instruction', ''));
  v_ctype text := coalesce(_data->>'completion_type', 'confirm'); v_rtype text := coalesce(_data->>'release_type', 'manual');
  v_at timestamptz := nullif(_data->>'scheduled_for', '')::timestamptz; v_dep uuid := nullif(_data->>'depends_on', '')::uuid;
  v_send boolean := coalesce((_data->>'send')::boolean, true); v_done text := btrim(coalesce(_data->>'completion_message', ''));
  v_appr boolean := coalesce((_data->>'requires_approval')::boolean, false); v_count boolean := coalesce((_data->>'show_countdown')::boolean, false);
begin
  j := public.mj_lock(_journey, 'organizer');
  if j.status not in ('active','paused') then raise exception 'journey_closed'; end if;
  if char_length(v_title) not between 1 and 120 or char_length(v_instr) not between 1 and 2000 or char_length(v_done) > 1000
     or v_ctype not in ('confirm','photo','text') or v_rtype not in ('immediate','manual','scheduled','after_previous') then raise exception 'invalid_step'; end if;
  if v_rtype = 'scheduled' and v_at is null then raise exception 'invalid_schedule'; end if;
  if v_rtype <> 'scheduled' then v_at := null; v_count := false; end if;
  if _step is not null then
    select * into s from public.mystery_journey_steps where id = _step and journey_id = j.id for update;
    if not found then raise exception 'not_allowed'; end if;
    if s.status not in ('DRAFT','HIDDEN','SCHEDULED','DEFERRED') then raise exception 'step_locked'; end if;
  end if;
  if v_rtype = 'after_previous' then
    if v_dep is null then
      select t.id into v_dep from public.mystery_journey_steps t
      where t.journey_id = j.id and t.status <> 'CANCELLED' and (_step is null or (t.id <> _step and t.position < s.position))
      order by t.position desc limit 1;
    end if;
    if v_dep is not null then
      if v_dep = _step or not exists (select 1 from public.mystery_journey_steps t where t.id = v_dep and t.journey_id = j.id) then raise exception 'invalid_dependency'; end if;
      if _step is not null and exists (
        with recursive c(id, dep, depth) as (
          select t.id, t.depends_on_step_id, 1 from public.mystery_journey_steps t where t.id = v_dep
          union all
          select t.id, t.depends_on_step_id, c.depth + 1 from public.mystery_journey_steps t join c on t.id = c.dep where c.depth < 500)
        select 1 from c where c.id = _step) then raise exception 'invalid_dependency'; end if;
    end if;
  else v_dep := null; end if;
  v_status := case
    when not v_send then 'DRAFT'
    when v_rtype = 'scheduled' then 'SCHEDULED'
    when v_rtype = 'immediate' and j.status = 'active' then 'AVAILABLE'
    when v_rtype = 'after_previous' and j.status = 'active'
      and (v_dep is null or exists (select 1 from public.mystery_journey_steps t where t.id = v_dep and t.status = 'COMPLETED')) then 'AVAILABLE'
    else 'HIDDEN' end;
  if _step is null then
    insert into public.mystery_journey_steps (journey_id, position, title, instruction, completion_type, requires_approval, release_type,
      scheduled_for, show_countdown, depends_on_step_id, completion_message, status, released_at)
    values (j.id, (select coalesce(max(t.position), 0) + 1 from public.mystery_journey_steps t where t.journey_id = j.id), v_title, v_instr, v_ctype, v_appr, v_rtype,
      v_at, v_count, v_dep, v_done, v_status, case when v_status = 'AVAILABLE' then now() end) returning id into v_id;
  else
    update public.mystery_journey_steps set title = v_title, instruction = v_instr, completion_type = v_ctype, requires_approval = v_appr, release_type = v_rtype,
      scheduled_for = v_at, show_countdown = v_count, depends_on_step_id = v_dep, completion_message = v_done, status = v_status,
      released_at = case when v_status = 'AVAILABLE' then now() end, updated_at = now() where id = _step;
    v_id := _step;
  end if;
  if _data ? 'hints' then
    delete from public.mystery_journey_step_hints where step_id = v_id;
    for h in select btrim(x) from jsonb_array_elements_text(_data->'hints') x where btrim(x) <> '' loop
      i := i + 1;
      if i > 10 or char_length(h) > 500 then raise exception 'invalid_step'; end if;
      insert into public.mystery_journey_step_hints (journey_id, step_id, position, body) values (j.id, v_id, i, h);
    end loop;
  end if;
  if v_status = 'AVAILABLE' then
    perform public.mj_notify(j.partner_id, j.relationship_id, 'Uma nova caixa misteriosa chegou 🎁', 'Abra para revelar sua missão.');
    perform public.mj_ring(j.organizer_id, j.partner_id);
  else
    perform public.mj_ring(j.organizer_id, case when v_count or s.show_countdown then j.partner_id end);
  end if;
  return v_id;
end $$;

CREATE FUNCTION public.journey_step_action(_step uuid, _op text, _at timestamptz DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare j public.mystery_journeys; s public.mystery_journey_steps; o public.mystery_journey_steps; v_j uuid;
  secret constant text[] := array['DRAFT','HIDDEN','SCHEDULED','DEFERRED'];
begin
  select t.journey_id into v_j from public.mystery_journey_steps t where t.id = _step;
  if v_j is null then raise exception 'not_allowed'; end if;
  j := public.mj_lock(v_j, 'organizer');
  select * into s from public.mystery_journey_steps where id = _step for update;
  if j.status not in ('active','paused') then raise exception 'journey_closed'; end if;
  if _op = 'release' then
    if s.status = 'AVAILABLE' then return; end if;
    if j.status <> 'active' then raise exception 'journey_paused'; end if;
    if s.status <> all (secret) then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'AVAILABLE', released_at = now(), updated_at = now() where id = s.id;
    perform public.mj_notify(j.partner_id, j.relationship_id, 'Uma nova caixa misteriosa chegou 🎁', 'Abra para revelar sua missão.');
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op = 'schedule' then
    if _at is null then raise exception 'invalid_schedule'; end if;
    if s.status <> all (secret) then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'SCHEDULED', release_type = 'scheduled', scheduled_for = _at, depends_on_step_id = null, updated_at = now() where id = s.id;
    perform public.mj_ring(j.organizer_id, case when s.show_countdown then j.partner_id end);
  elsif _op = 'defer' then
    if s.status = 'DEFERRED' then return; end if;
    if s.status not in ('SCHEDULED','HIDDEN') then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'DEFERRED', updated_at = now() where id = s.id;
    perform public.mj_ring(j.organizer_id, case when s.show_countdown then j.partner_id end);
  elsif _op = 'cancel' then
    if s.status = 'CANCELLED' then return; end if;
    if s.status <> all (secret) and s.status <> 'AVAILABLE' then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'CANCELLED', updated_at = now() where id = s.id;
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op = 'approve' then
    if s.status = 'COMPLETED' then return; end if;
    if s.status <> 'PENDING_APPROVAL' then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'COMPLETED', completed_at = now(), updated_at = now() where id = s.id;
    update public.mystery_journey_step_submissions set status = 'approved' where step_id = s.id and status = 'pending';
    perform public.mj_notify(j.partner_id, j.relationship_id, 'Missão aprovada ✓', 'Seu amor confirmou a sua missão.');
    perform public.mj_ring(j.organizer_id, j.partner_id);
    perform public.mj_release_ready(j.id);
  elsif _op = 'reject' then
    if s.status <> 'PENDING_APPROVAL' then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'REVEALED', submitted_at = null, updated_at = now() where id = s.id;
    update public.mystery_journey_step_submissions set status = 'rejected' where step_id = s.id and status = 'pending';
    perform public.mj_notify(j.partner_id, j.relationship_id, 'Tente mais uma vez 💫', 'Seu amor pediu um novo envio para a missão.');
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op = 'reopen' then
    if s.status <> 'DECLINED' then raise exception 'invalid_transition'; end if;
    -- a step that was already opened never goes back to a secret state
    update public.mystery_journey_steps set status = case when s.revealed_at is null then 'AVAILABLE' else 'REVEALED' end, updated_at = now() where id = s.id;
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op in ('up','down') then
    if s.status <> all (secret) then raise exception 'step_locked'; end if;
    select * into o from public.mystery_journey_steps t
    where t.journey_id = j.id and t.status = any (secret) and ((_op = 'up' and t.position < s.position) or (_op = 'down' and t.position > s.position))
    order by case when _op = 'up' then -t.position else t.position end limit 1 for update;
    if not found then return; end if;
    update public.mystery_journey_steps set position = o.position, updated_at = now() where id = s.id;
    update public.mystery_journey_steps set position = s.position, updated_at = now() where id = o.id;
    perform public.mj_ring(j.organizer_id, null);
  else raise exception 'invalid_transition'; end if;
end $$;

CREATE FUNCTION public.add_journey_hint(_step uuid, _body text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare j public.mystery_journeys; s public.mystery_journey_steps; v_j uuid; v_id uuid;
begin
  select t.journey_id into v_j from public.mystery_journey_steps t where t.id = _step;
  if v_j is null then raise exception 'not_allowed'; end if;
  j := public.mj_lock(v_j, 'organizer');
  select * into s from public.mystery_journey_steps where id = _step for update;
  if j.status not in ('active','paused') or s.status in ('COMPLETED','CANCELLED','DECLINED') then raise exception 'step_locked'; end if;
  if char_length(btrim(coalesce(_body, ''))) not between 1 and 500
     or (select count(*) from public.mystery_journey_step_hints h where h.step_id = s.id) >= 10 then raise exception 'invalid_step'; end if;
  insert into public.mystery_journey_step_hints (journey_id, step_id, position, body)
  values (j.id, s.id, (select coalesce(max(h.position), 0) + 1 from public.mystery_journey_step_hints h where h.step_id = s.id), btrim(_body)) returning id into v_id;
  if s.status in ('REVEALED','IN_PROGRESS','PENDING_APPROVAL') then
    perform public.mj_notify(j.partner_id, j.relationship_id, 'Uma nova dica chegou 💡', 'Toque para revelar quando quiser.');
    perform public.mj_ring(j.organizer_id, j.partner_id);
  else perform public.mj_ring(j.organizer_id, null); end if;
  return v_id;
end $$;

CREATE FUNCTION public.add_journey_attachment(_journey uuid, _step uuid, _path text, _type text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare j public.mystery_journeys; v_id uuid;
begin
  j := public.mj_lock(_journey, 'organizer');
  if j.status = 'cancelled' or coalesce(_type, '') not in ('photo','video') then raise exception 'not_allowed'; end if;
  if _step is not null and not exists (select 1 from public.mystery_journey_steps t where t.id = _step and t.journey_id = j.id and t.status not in ('CANCELLED','DECLINED')) then raise exception 'not_allowed'; end if;
  if _path is null or _path not like j.relationship_id::text || '/secret/' || j.id::text || '/%'
     or not exists (select 1 from storage.objects o where o.bucket_id = 'journey-media' and o.name = _path) then raise exception 'invalid_file'; end if;
  if (select count(*) from public.mystery_journey_step_attachments a where a.journey_id = j.id and a.step_id is not distinct from _step) >= 12 then raise exception 'too_many_files'; end if;
  insert into public.mystery_journey_step_attachments (journey_id, step_id, path, media_type, position)
  values (j.id, _step, _path, _type, (select count(*) from public.mystery_journey_step_attachments a where a.journey_id = j.id and a.step_id is not distinct from _step)) returning id into v_id;
  perform public.mj_ring(j.organizer_id, j.partner_id);
  return v_id;
end $$;

CREATE FUNCTION public.journey_action(_journey uuid, _op text, _title text DEFAULT '', _message text DEFAULT '', _release_overdue boolean DEFAULT false) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare j public.mystery_journeys; v_title text; v_msg text;
begin
  j := public.mj_lock(_journey, 'organizer');
  if _op = 'pause' then
    if j.status = 'paused' then return; end if;
    if j.status <> 'active' then raise exception 'invalid_transition'; end if;
    update public.mystery_journeys set status = 'paused', updated_at = now() where id = j.id;
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op = 'resume' then
    if j.status = 'active' then return; end if;
    if j.status <> 'paused' then raise exception 'invalid_transition'; end if;
    -- steps that came due during the pause wait for the organizer, unless they ask to release them now
    if not coalesce(_release_overdue, false) then
      update public.mystery_journey_steps set status = 'DEFERRED', updated_at = now() where journey_id = j.id and status = 'SCHEDULED' and scheduled_for <= now();
    end if;
    update public.mystery_journeys set status = 'active', updated_at = now() where id = j.id;
    perform public.mj_release_due(j.id);
    perform public.mj_release_ready(j.id);
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op = 'finish' then
    if j.status = 'completed' then return; end if;
    if j.status not in ('active','paused') then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'CANCELLED', updated_at = now() where journey_id = j.id and status in ('DRAFT','HIDDEN','SCHEDULED','DEFERRED','AVAILABLE');
    update public.mystery_journeys set status = 'completed', updated_at = now() where id = j.id;
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op = 'cancel' then
    if j.status = 'cancelled' then return; end if;
    if j.status not in ('active','paused') or j.revealed_at is not null then raise exception 'invalid_transition'; end if;
    update public.mystery_journeys set status = 'cancelled', updated_at = now() where id = j.id;
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op in ('save_reveal','reveal') then
    if j.status = 'cancelled' then raise exception 'invalid_transition'; end if;
    if j.revealed_at is not null then
      if _op = 'reveal' then return; end if;
      raise exception 'already_revealed';
    end if;
    v_title := btrim(coalesce(nullif(btrim(_title), ''), j.celebration_title));
    v_msg := btrim(coalesce(nullif(btrim(_message), ''), j.celebration_message));
    if char_length(v_title) > 140 or char_length(v_msg) > 4000 then raise exception 'invalid_journey'; end if;
    if _op = 'save_reveal' then
      update public.mystery_journeys set celebration_title = v_title, celebration_message = v_msg, updated_at = now() where id = j.id;
      perform public.mj_ring(j.organizer_id, null);
      return;
    end if;
    if v_title = '' then raise exception 'reveal_incomplete'; end if;
    update public.mystery_journeys set celebration_title = v_title, celebration_message = v_msg, revealed_at = now(), updated_at = now() where id = j.id;
    insert into public.couple_memories (relationship_id, author_id, title, description, memory_date, category, journey_id)
    values (j.relationship_id, j.organizer_id, v_title, v_msg, (now() at time zone 'America/Sao_Paulo')::date, 'mystery_journey', j.id);
    perform public.mj_notify(j.partner_id, j.relationship_id, 'A Grande Revelação chegou ✨', 'Abra a sua caixa especial.');
    perform public.mj_ring(j.organizer_id, j.partner_id);
  else raise exception 'invalid_transition'; end if;
end $$;

-- ---------- participant RPCs ----------
CREATE FUNCTION public.journey_participant_view(_rel uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare uid uuid := auth.uid(); res jsonb;
begin
  if uid is null or not public.is_approved(uid) or not public.is_member(_rel, uid) then raise exception 'not_allowed'; end if;
  perform public.mj_release_due(j.id) from public.mystery_journeys j where j.relationship_id = _rel and j.partner_id = uid and j.status = 'active';
  select coalesce(jsonb_agg(x.doc order by x.created_at desc), '[]'::jsonb) into res from (
    select j.created_at, jsonb_build_object('id', j.id, 'status', j.status, 'steps', st.steps,
      'revelation', case when j.revealed_at is not null then jsonb_build_object('title', j.celebration_title, 'message', j.celebration_message, 'revealed_at', j.revealed_at,
        'media', (select coalesce(jsonb_agg(jsonb_build_object('path', a.path, 'type', a.media_type) order by a.position, a.created_at), '[]'::jsonb)
          from public.mystery_journey_step_attachments a where a.journey_id = j.id and a.step_id is null)) end) as doc
    from public.mystery_journeys j
    cross join lateral (
      select coalesce(jsonb_agg(public.mj_step_doc(s) order by (s.status = 'SCHEDULED'), coalesce(s.released_at, s.scheduled_for), s.position), '[]'::jsonb) as steps
      from public.mystery_journey_steps s
      where s.journey_id = j.id and (s.status in ('AVAILABLE','REVEALED','IN_PROGRESS','PENDING_APPROVAL','COMPLETED','DECLINED')
        or (s.status = 'SCHEDULED' and s.show_countdown and j.status = 'active'))) st
    where j.relationship_id = _rel and j.partner_id = uid and j.status <> 'cancelled'
      and (j.revealed_at is not null or jsonb_array_length(st.steps) > 0)) x;
  return res;
end $$;

CREATE FUNCTION public.journey_participant_action(_step uuid, _op text, _body text DEFAULT '', _paths text[] DEFAULT '{}', _hint uuid DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare j public.mystery_journeys; s public.mystery_journey_steps; v_j uuid; uid uuid := auth.uid(); p text; i integer := 0;
  v_body text := btrim(coalesce(_body, '')); v_paths text[] := coalesce(_paths, '{}'); v_sub text;
begin
  select t.journey_id into v_j from public.mystery_journey_steps t where t.id = _step;
  if v_j is null then raise exception 'not_allowed'; end if;
  j := public.mj_lock(v_j, 'partner');
  select * into s from public.mystery_journey_steps where id = _step for update;
  -- a step that was never released does not exist for the participant
  if s.status in ('DRAFT','HIDDEN','SCHEDULED','DEFERRED','CANCELLED') then raise exception 'not_allowed'; end if;
  if j.status = 'paused' then raise exception 'journey_paused'; end if;
  if j.status <> 'active' then raise exception 'journey_closed'; end if;
  if _op = 'reveal' then
    if s.status <> 'AVAILABLE' then return; end if;
    update public.mystery_journey_steps set status = 'REVEALED', revealed_at = now(), updated_at = now() where id = s.id;
    perform public.mj_notify(j.organizer_id, j.relationship_id, 'Caixa aberta 🎁', s.title);
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op = 'hint' then
    if s.status not in ('REVEALED','IN_PROGRESS','PENDING_APPROVAL','COMPLETED') then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_step_hints set revealed_at = now() where id = _hint and step_id = s.id and revealed_at is null;
    if found then
      perform public.mj_notify(j.organizer_id, j.relationship_id, 'Dica revelada 💡', s.title);
      perform public.mj_ring(j.organizer_id, j.partner_id);
    end if;
  elsif _op = 'start' then
    if s.status = 'IN_PROGRESS' then return; end if;
    if s.status <> 'REVEALED' then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'IN_PROGRESS', started_at = now(), updated_at = now() where id = s.id;
    perform public.mj_ring(j.organizer_id, j.partner_id);
  elsif _op = 'complete' then
    if s.status in ('PENDING_APPROVAL','COMPLETED') then return; end if;
    if s.status not in ('REVEALED','IN_PROGRESS') then raise exception 'invalid_transition'; end if;
    if char_length(v_body) > 2000 or cardinality(v_paths) > 10 then raise exception 'invalid_submission'; end if;
    if s.completion_type = 'photo' and cardinality(v_paths) = 0 then raise exception 'photo_required'; end if;
    if s.completion_type = 'text' and v_body = '' then raise exception 'text_required'; end if;
    v_sub := case when s.requires_approval then 'pending' else 'approved' end;
    foreach p in array v_paths loop
      if p is null or p not like j.relationship_id::text || '/sub/' || j.id::text || '/' || uid::text || '/%'
         or not exists (select 1 from storage.objects o where o.bucket_id = 'journey-media' and o.name = p) then raise exception 'invalid_file'; end if;
      i := i + 1;
      insert into public.mystery_journey_step_submissions (journey_id, step_id, author_id, body, path, media_type, status)
      values (j.id, s.id, uid, case when i = 1 then v_body else '' end, p, case when p ~* '\.(mp4|mov|webm|m4v)$' then 'video' else 'photo' end, v_sub);
    end loop;
    if i = 0 then
      insert into public.mystery_journey_step_submissions (journey_id, step_id, author_id, body, status) values (j.id, s.id, uid, v_body, v_sub);
    end if;
    update public.mystery_journey_steps set status = case when s.requires_approval then 'PENDING_APPROVAL' else 'COMPLETED' end,
      submitted_at = now(), completed_at = case when s.requires_approval then null else now() end, updated_at = now() where id = s.id;
    perform public.mj_notify(j.organizer_id, j.relationship_id, case when s.requires_approval then 'Missão aguardando sua aprovação ⏳' else 'Missão concluída ✓' end, s.title);
    perform public.mj_ring(j.organizer_id, j.partner_id);
    if not s.requires_approval then perform public.mj_release_ready(j.id); end if;
  elsif _op = 'decline' then
    if s.status = 'DECLINED' then return; end if;
    if s.status not in ('AVAILABLE','REVEALED','IN_PROGRESS') or char_length(v_body) > 500 then raise exception 'invalid_transition'; end if;
    update public.mystery_journey_steps set status = 'DECLINED', decline_note = v_body, updated_at = now() where id = s.id;
    perform public.mj_notify(j.organizer_id, j.relationship_id, 'Missão recusada', 'Seu amor preferiu não fazer uma missão.');
    perform public.mj_ring(j.organizer_id, j.partner_id);
  else raise exception 'invalid_transition'; end if;
end $$;

-- ---------- Nossa Jornada: the official stage only changes when both confirm ----------
CREATE FUNCTION public.request_relationship_stage(_rel uuid, _stage text, _date date, _journey uuid DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare uid uuid := auth.uid(); cur text; v_id uuid;
begin
  if uid is null or not public.is_approved(uid) or not public.is_member(_rel, uid) then raise exception 'not_allowed'; end if;
  select r.stage into cur from public.relationships r where r.id = _rel for update;
  if (select count(*) from public.relationship_members m where m.relationship_id = _rel and m.status = 'active') <> 2 then raise exception 'no_partner'; end if;
  if _date is null or _date > (now() at time zone 'America/Sao_Paulo')::date + 1
     or not ((cur = 'namorados' and _stage = 'noivos') or (cur = 'noivos' and _stage = 'casados')) then raise exception 'invalid_stage'; end if;
  if _journey is not null and not exists (select 1 from public.mystery_journeys j
    where j.id = _journey and j.relationship_id = _rel and j.organizer_id = uid and j.revealed_at is not null) then raise exception 'not_allowed'; end if;
  begin
    insert into public.relationship_stage_requests (relationship_id, requested_by, target_stage, event_date, journey_id)
    values (_rel, uid, _stage, _date, _journey) returning id into v_id;
  exception when unique_violation then raise exception 'stage_pending'; end;
  perform public.notify_members(_rel, uid, 'stage_request', 'Um novo capítulo espera a sua confirmação 💍', 'Confirme em Nossa Jornada para registrar juntos.', '/nossa-jornada');
  return v_id;
end $$;

CREATE FUNCTION public.answer_relationship_stage(_id uuid, _accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
declare uid uuid := auth.uid(); q public.relationship_stage_requests; cur text;
begin
  if uid is null or not public.is_approved(uid) then raise exception 'not_allowed'; end if;
  select * into q from public.relationship_stage_requests where id = _id for update;
  if not found or not public.is_member(q.relationship_id, uid) then raise exception 'not_allowed'; end if;
  if q.status <> 'pending' then return; end if;
  if q.requested_by = uid then
    if coalesce(_accept, false) then raise exception 'not_allowed'; end if;
    update public.relationship_stage_requests set status = 'cancelled', answered_by = uid, answered_at = now() where id = q.id;
    return;
  end if;
  if not coalesce(_accept, false) then
    update public.relationship_stage_requests set status = 'declined', answered_by = uid, answered_at = now() where id = q.id;
    return;
  end if;
  select r.stage into cur from public.relationships r where r.id = q.relationship_id for update;
  if not ((cur = 'namorados' and q.target_stage = 'noivos') or (cur = 'noivos' and q.target_stage = 'casados')) then raise exception 'invalid_stage'; end if;
  update public.relationships set stage = q.target_stage, stage_changed_at = now() where id = q.relationship_id;
  update public.relationship_stage_requests set status = 'confirmed', answered_by = uid, answered_at = now() where id = q.id;
  insert into public.couple_memories (relationship_id, author_id, title, memory_date, category, journey_id)
  values (q.relationship_id, q.requested_by, case when q.target_stage = 'noivos' then 'Nosso noivado 💍' else 'Nosso casamento 💒' end, q.event_date,
    case when q.target_stage = 'noivos' then 'engagement' else 'wedding' end, q.journey_id);
  perform public.notify_members(q.relationship_id, uid, 'stage_confirmed', 'Novo capítulo confirmado ✨', 'Vocês registraram juntos a nova etapa.', '/nossa-jornada');
end $$;

-- ---------- private files: secret (organizer), sub (participant answers), memories (shared) ----------
CREATE FUNCTION public.journey_media_access(_name text, _write boolean) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
declare p text[] := string_to_array(coalesce(_name, ''), '/'); uid uuid := auth.uid(); rel uuid; jid uuid; j public.mystery_journeys;
begin
  if uid is null or coalesce(array_length(p, 1), 0) < 4 then return false; end if;
  begin rel := p[1]::uuid; exception when others then return false; end;
  if not public.is_member(rel, uid) or not public.is_approved(uid) then return false; end if;
  if p[2] = 'memories' then return (not _write) or p[3] = uid::text; end if;
  begin jid := p[3]::uuid; exception when others then return false; end;
  select * into j from public.mystery_journeys where id = jid and relationship_id = rel;
  if not found then return false; end if;
  if p[2] = 'secret' then
    if j.organizer_id = uid then return true; end if;
    if _write or j.partner_id <> uid or j.status = 'cancelled' then return false; end if;
    return exists (select 1 from public.mystery_journey_step_attachments a left join public.mystery_journey_steps s on s.id = a.step_id
      where a.path = _name and a.journey_id = j.id
        and ((a.step_id is null and j.revealed_at is not null) or s.status in ('REVEALED','IN_PROGRESS','PENDING_APPROVAL','COMPLETED','DECLINED')));
  elsif p[2] = 'sub' then
    if _write then return j.partner_id = uid and j.status = 'active' and array_length(p, 1) = 5 and p[4] = uid::text; end if;
    return uid in (j.organizer_id, j.partner_id);
  end if;
  return false;
end $$;

CREATE POLICY journey_media_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'journey-media' AND public.journey_media_access(name, false));
CREATE POLICY journey_media_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'journey-media' AND public.journey_media_access(name, true));
CREATE POLICY journey_media_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'journey-media' AND public.journey_media_access(name, true));

-- Data-free doorbell: each person only hears their own topic.
CREATE POLICY journey_ring_read ON realtime.messages FOR SELECT TO authenticated
  USING (realtime.topic() = 'journey:' || (select auth.uid())::text);

REVOKE EXECUTE ON FUNCTION public.mj_lock(uuid, text), public.mj_ring(uuid, uuid), public.mj_notify(uuid, uuid, text, text), public.mj_release_due(uuid),
  public.mj_release_ready(uuid), public.process_scheduled_journey_steps(), public.mj_step_doc(public.mystery_journey_steps), public.guard_couple_memory()
  FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_mystery_journey(uuid, text, text), public.save_journey_step(uuid, uuid, jsonb), public.journey_step_action(uuid, text, timestamptz),
  public.add_journey_hint(uuid, text), public.add_journey_attachment(uuid, uuid, text, text), public.journey_action(uuid, text, text, text, boolean),
  public.journey_participant_view(uuid), public.journey_participant_action(uuid, text, text, text[], uuid),
  public.request_relationship_stage(uuid, text, date, uuid), public.answer_relationship_stage(uuid, boolean), public.journey_media_access(text, boolean)
  FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_mystery_journey(uuid, text, text), public.save_journey_step(uuid, uuid, jsonb), public.journey_step_action(uuid, text, timestamptz),
  public.add_journey_hint(uuid, text), public.add_journey_attachment(uuid, uuid, text, text), public.journey_action(uuid, text, text, text, boolean),
  public.journey_participant_view(uuid), public.journey_participant_action(uuid, text, text, text[], uuid),
  public.request_relationship_stage(uuid, text, date, uuid), public.answer_relationship_stage(uuid, boolean), public.journey_media_access(text, boolean)
  TO authenticated, service_role;