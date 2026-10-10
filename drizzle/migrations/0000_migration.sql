
create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id,
    left(coalesce(nullif(new.raw_user_meta_data->>'name',''), nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)), 120))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create table public.relationships (
  id uuid primary key default gen_random_uuid(),
  name text,
  created_by uuid not null references public.profiles(id),
  status text not null default 'active' check (status in ('active','ended')),
  share_individual_scores boolean not null default true,
  ended_at timestamptz,
  ended_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.relationships to authenticated;
grant all on public.relationships to service_role;
alter table public.relationships enable row level security;

create table public.relationship_members (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'partner' check (role in ('owner','partner')),
  status text not null default 'active' check (status in ('active','left')),
  joined_at timestamptz not null default now(),
  left_at timestamptz
);
create unique index rm_one_active_per_user on public.relationship_members(user_id) where status = 'active';
create index rm_rel_idx on public.relationship_members(relationship_id);
grant select on public.relationship_members to authenticated;
grant all on public.relationship_members to service_role;
alter table public.relationship_members enable row level security;

create or replace function public.is_member(_rel uuid, _uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.relationship_members m join public.relationships r on r.id = m.relationship_id
    where m.relationship_id = _rel and m.user_id = _uid and m.status = 'active' and r.status = 'active')
$$;

create or replace function public.shares_relationship(_a uuid, _b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.relationship_members a join public.relationship_members b
    on a.relationship_id = b.relationship_id
    where a.user_id = _a and b.user_id = _b and a.status = 'active' and b.status = 'active')
$$;

create or replace function public.current_relationship_id() returns uuid
language sql stable security definer set search_path = public as $$
  select m.relationship_id from public.relationship_members m join public.relationships r on r.id = m.relationship_id
  where m.user_id = auth.uid() and m.status = 'active' and r.status = 'active' limit 1
$$;

create policy "profiles self or partner read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_relationship(auth.uid(), id));
create policy "profiles self insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles self update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "rel members read" on public.relationships for select to authenticated using (public.is_member(id, auth.uid()));
create policy "rel members update" on public.relationships for update to authenticated
  using (public.is_member(id, auth.uid())) with check (public.is_member(id, auth.uid()));

create policy "members read" on public.relationship_members for select to authenticated
  using (public.is_member(relationship_id, auth.uid()));

create or replace function public.guard_relationship_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('app.bypass', true), '') = 'on' then new.updated_at = now(); return new; end if;
  if new.status is distinct from old.status or new.created_by is distinct from old.created_by
     or new.ended_at is distinct from old.ended_at or new.ended_by is distinct from old.ended_by then
    raise exception 'Use o procedimento de encerramento para alterar o status do relacionamento';
  end if;
  new.updated_at = now();
  return new;
end $$;
create trigger trg_guard_relationship before update on public.relationships
for each row execute function public.guard_relationship_update();

create table public.relationship_invites (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  invited_by uuid not null references public.profiles(id),
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending','accepted','declined','expired','cancelled')),
  expires_at timestamptz not null,
  accepted_by uuid references public.profiles(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index ri_rel_idx on public.relationship_invites(relationship_id);
grant select on public.relationship_invites to authenticated;
grant all on public.relationship_invites to service_role;
alter table public.relationship_invites enable row level security;
create policy "invites members read" on public.relationship_invites for select to authenticated
  using (public.is_member(relationship_id, auth.uid()));

create table public.relationship_areas (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  name text not null,
  description text not null default '',
  position int not null default 0,
  target_level int not null default 4 check (target_level between 1 and 5),
  created_at timestamptz not null default now()
);
create index ra_rel_idx on public.relationship_areas(relationship_id);
grant select, update on public.relationship_areas to authenticated;
grant all on public.relationship_areas to service_role;
alter table public.relationship_areas enable row level security;
create policy "areas members read" on public.relationship_areas for select to authenticated using (public.is_member(relationship_id, auth.uid()));
create policy "areas members update" on public.relationship_areas for update to authenticated
  using (public.is_member(relationship_id, auth.uid())) with check (public.is_member(relationship_id, auth.uid()));

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  area_id uuid not null references public.relationship_areas(id) on delete cascade,
  evaluator_id uuid not null references public.profiles(id),
  score int not null check (score between 1 and 5),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);
create index ev_rel_area_idx on public.evaluations(relationship_id, area_id, created_at desc);
create index ev_eval_idx on public.evaluations(evaluator_id, area_id, created_at desc);
grant select, insert on public.evaluations to authenticated;
grant all on public.evaluations to service_role;
alter table public.evaluations enable row level security;

create or replace function public.can_see_evaluation(_rel uuid, _area uuid, _evaluator uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member(_rel, auth.uid()) and (
    _evaluator = auth.uid() or (
      coalesce((select share_individual_scores from public.relationships where id = _rel), false)
      and exists (select 1 from public.evaluations e where e.area_id = _area and e.evaluator_id = auth.uid())
    ))
$$;
create policy "evaluations read" on public.evaluations for select to authenticated
  using (public.can_see_evaluation(relationship_id, area_id, evaluator_id));
create policy "evaluations insert own" on public.evaluations for insert to authenticated
  with check (evaluator_id = auth.uid() and public.is_member(relationship_id, auth.uid())
    and exists (select 1 from public.relationship_areas a where a.id = area_id and a.relationship_id = evaluations.relationship_id));

create table public.regression_alerts (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  area_id uuid not null references public.relationship_areas(id) on delete cascade,
  evaluator_id uuid not null references public.profiles(id),
  evaluation_id uuid not null references public.evaluations(id) on delete cascade,
  previous_score int not null,
  new_score int not null,
  status text not null default 'open' check (status in ('open','in_recovery','resolved')),
  created_at timestamptz not null default now()
);
create index alerts_rel_idx on public.regression_alerts(relationship_id, created_at desc);
grant select, update on public.regression_alerts to authenticated;
grant all on public.regression_alerts to service_role;
alter table public.regression_alerts enable row level security;
create policy "alerts read" on public.regression_alerts for select to authenticated
  using (public.can_see_evaluation(relationship_id, area_id, evaluator_id));
create policy "alerts update" on public.regression_alerts for update to authenticated
  using (public.can_see_evaluation(relationship_id, area_id, evaluator_id)) with check (public.is_member(relationship_id, auth.uid()));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  relationship_id uuid references public.relationships(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notif_recipient_idx on public.notifications(recipient_id, created_at desc);
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "notif own read" on public.notifications for select to authenticated using (recipient_id = auth.uid());
create policy "notif own update" on public.notifications for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create policy "notif own delete" on public.notifications for delete to authenticated using (recipient_id = auth.uid());

create or replace function public.notify_members(_rel uuid, _except uuid, _type text, _title text, _msg text, _link text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (recipient_id, relationship_id, type, title, message, link)
  select m.user_id, _rel, _type, _title, _msg, _link from public.relationship_members m
  where m.relationship_id = _rel and m.status = 'active' and (_except is null or m.user_id <> _except);
end $$;
revoke execute on function public.notify_members(uuid, uuid, text, text, text, text) from public, anon, authenticated;

create or replace function public.on_evaluation_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare prev int; area_name text; share boolean;
begin
  select score into prev from public.evaluations
   where evaluator_id = new.evaluator_id and area_id = new.area_id and id <> new.id and created_at <= new.created_at
   order by created_at desc limit 1;
  if prev is not null and new.score < prev then
    select name into area_name from public.relationship_areas where id = new.area_id;
    select share_individual_scores into share from public.relationships where id = new.relationship_id;
    insert into public.regression_alerts (relationship_id, area_id, evaluator_id, evaluation_id, previous_score, new_score)
    values (new.relationship_id, new.area_id, new.evaluator_id, new.id, prev, new.score);
    if share then
      perform public.notify_members(new.relationship_id, null, 'regression', 'Alerta de regressão: ' || area_name,
        'A nota caiu de ' || prev || ' para ' || new.score || '. Que tal conversarem e criarem um plano de recuperação?', '/historico');
    else
      insert into public.notifications (recipient_id, relationship_id, type, title, message, link)
      values (new.evaluator_id, new.relationship_id, 'regression', 'Alerta de regressão: ' || area_name,
        'Sua nota caiu de ' || prev || ' para ' || new.score || '.', '/historico');
    end if;
  end if;
  return new;
end $$;
create trigger trg_evaluation_insert after insert on public.evaluations
for each row execute function public.on_evaluation_insert();

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  area_id uuid references public.relationship_areas(id) on delete set null,
  title text not null check (char_length(title) between 3 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  suggested_action text check (char_length(suggested_action) <= 2000),
  priority text not null default 'media' check (priority in ('baixa','media','alta')),
  status text not null default 'nova' check (status in ('nova','em_analise','acao_acordada','em_andamento','resolvida','encerrada_autor')),
  visibility text not null default 'private' check (visibility in ('private','shared')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index complaints_rel_idx on public.complaints(relationship_id, created_at desc);
grant select, insert, update, delete on public.complaints to authenticated;
grant all on public.complaints to service_role;
alter table public.complaints enable row level security;
create policy "complaints read" on public.complaints for select to authenticated
  using (public.is_member(relationship_id, auth.uid()) and (author_id = auth.uid() or visibility = 'shared'));
create policy "complaints insert" on public.complaints for insert to authenticated
  with check (author_id = auth.uid() and public.is_member(relationship_id, auth.uid()));
create policy "complaints update" on public.complaints for update to authenticated
  using (public.is_member(relationship_id, auth.uid()) and (author_id = auth.uid() or visibility = 'shared'))
  with check (public.is_member(relationship_id, auth.uid()));
create policy "complaints delete" on public.complaints for delete to authenticated
  using (author_id = auth.uid());

create or replace function public.guard_complaint_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.author_id <> old.author_id or new.relationship_id <> old.relationship_id then
    raise exception 'Campos imutáveis';
  end if;
  if auth.uid() is distinct from old.author_id then
    if new.title <> old.title or new.description <> old.description or new.visibility <> old.visibility
       or new.priority <> old.priority or new.area_id is distinct from old.area_id
       or new.suggested_action is distinct from old.suggested_action then
      raise exception 'Somente o autor pode editar o conteúdo da reclamação';
    end if;
    if new.status = 'encerrada_autor' then raise exception 'Somente o autor pode encerrar'; end if;
  end if;
  new.updated_at = now();
  return new;
end $$;
create trigger trg_guard_complaint before update on public.complaints for each row execute function public.guard_complaint_update();

create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  area_id uuid references public.relationship_areas(id) on delete set null,
  source_complaint_id uuid references public.complaints(id) on delete set null,
  title text not null check (char_length(title) between 3 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  expected_benefit text check (char_length(expected_benefit) <= 2000),
  status text not null default 'proposta' check (status in ('proposta','em_discussao','aprovada','em_andamento','concluida','cancelada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index suggestions_rel_idx on public.suggestions(relationship_id, created_at desc);
grant select, insert, update, delete on public.suggestions to authenticated;
grant all on public.suggestions to service_role;
alter table public.suggestions enable row level security;
create policy "suggestions read" on public.suggestions for select to authenticated using (public.is_member(relationship_id, auth.uid()));
create policy "suggestions insert" on public.suggestions for insert to authenticated
  with check (author_id = auth.uid() and public.is_member(relationship_id, auth.uid()));
create policy "suggestions update" on public.suggestions for update to authenticated
  using (public.is_member(relationship_id, auth.uid())) with check (public.is_member(relationship_id, auth.uid()));
create policy "suggestions delete" on public.suggestions for delete to authenticated using (author_id = auth.uid());

create or replace function public.guard_suggestion_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.author_id <> old.author_id or new.relationship_id <> old.relationship_id then raise exception 'Campos imutáveis'; end if;
  if auth.uid() is distinct from old.author_id and (new.title <> old.title or new.description <> old.description
     or new.expected_benefit is distinct from old.expected_benefit) then
    raise exception 'Somente o autor pode editar o conteúdo da sugestão';
  end if;
  new.updated_at = now();
  return new;
end $$;
create trigger trg_guard_suggestion before update on public.suggestions for each row execute function public.guard_suggestion_update();

create table public.suggestion_approvals (
  suggestion_id uuid not null references public.suggestions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (suggestion_id, user_id)
);
grant select, insert, delete on public.suggestion_approvals to authenticated;
grant all on public.suggestion_approvals to service_role;
alter table public.suggestion_approvals enable row level security;
create policy "approvals read" on public.suggestion_approvals for select to authenticated
  using (exists (select 1 from public.suggestions s where s.id = suggestion_id and public.is_member(s.relationship_id, auth.uid())));
create policy "approvals insert" on public.suggestion_approvals for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.suggestions s where s.id = suggestion_id and public.is_member(s.relationship_id, auth.uid())));
create policy "approvals delete" on public.suggestion_approvals for delete to authenticated using (user_id = auth.uid());

create or replace function public.on_approval_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare s record; cnt int;
begin
  select * into s from public.suggestions where id = new.suggestion_id;
  select count(*) into cnt from public.suggestion_approvals a join public.relationship_members m
    on m.user_id = a.user_id and m.relationship_id = s.relationship_id and m.status = 'active'
    where a.suggestion_id = new.suggestion_id;
  if cnt >= 2 and s.status in ('proposta','em_discussao') then
    update public.suggestions set status = 'aprovada' where id = s.id;
    perform public.notify_members(s.relationship_id, null, 'suggestion_approved', 'Sugestão aprovada pelos dois', s.title, '/sugestoes');
  elsif cnt = 1 then
    perform public.notify_members(s.relationship_id, new.user_id, 'suggestion_vote', 'Seu par aprovou uma sugestão', s.title || ' — falta sua aprovação.', '/sugestoes');
  end if;
  return new;
end $$;
create trigger trg_approval_insert after insert on public.suggestion_approvals for each row execute function public.on_approval_insert();

create table public.improvement_actions (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  area_id uuid references public.relationship_areas(id) on delete set null,
  source_type text not null default 'manual' check (source_type in ('manual','complaint','suggestion','regression')),
  source_id uuid,
  problem text not null default '' check (char_length(problem) <= 2000),
  title text not null check (char_length(title) between 3 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  due_date date,
  status text not null default 'pendente' check (status in ('pendente','em_andamento','concluida','cancelada')),
  result text check (char_length(result) <= 2000),
  completed_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index actions_rel_idx on public.improvement_actions(relationship_id, created_at desc);
grant select, insert, update, delete on public.improvement_actions to authenticated;
grant all on public.improvement_actions to service_role;
alter table public.improvement_actions enable row level security;
create policy "actions read" on public.improvement_actions for select to authenticated using (public.is_member(relationship_id, auth.uid()));
create policy "actions insert" on public.improvement_actions for insert to authenticated
  with check (created_by = auth.uid() and public.is_member(relationship_id, auth.uid()));
create policy "actions update" on public.improvement_actions for update to authenticated
  using (public.is_member(relationship_id, auth.uid())) with check (public.is_member(relationship_id, auth.uid()));
create policy "actions delete" on public.improvement_actions for delete to authenticated using (created_by = auth.uid());

create or replace function public.guard_action_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.created_by <> old.created_by or new.relationship_id <> old.relationship_id then raise exception 'Campos imutáveis'; end if;
  if new.status = 'concluida' and old.status <> 'concluida' then new.completed_at = now(); end if;
  if new.status <> 'concluida' then new.completed_at = null; end if;
  new.updated_at = now();
  return new;
end $$;
create trigger trg_guard_action before update on public.improvement_actions for each row execute function public.guard_action_update();

create table public.improvement_action_members (
  action_id uuid not null references public.improvement_actions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  responsibility text not null default 'responsavel',
  primary key (action_id, user_id)
);
grant select, insert, delete on public.improvement_action_members to authenticated;
grant all on public.improvement_action_members to service_role;
alter table public.improvement_action_members enable row level security;
create policy "action members read" on public.improvement_action_members for select to authenticated
  using (exists (select 1 from public.improvement_actions a where a.id = action_id and public.is_member(a.relationship_id, auth.uid())));
create policy "action members insert" on public.improvement_action_members for insert to authenticated
  with check (exists (select 1 from public.improvement_actions a where a.id = action_id and public.is_member(a.relationship_id, auth.uid()) and public.is_member(a.relationship_id, user_id)));
create policy "action members delete" on public.improvement_action_members for delete to authenticated
  using (exists (select 1 from public.improvement_actions a where a.id = action_id and public.is_member(a.relationship_id, auth.uid())));

create or replace function public.on_action_member_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  select * into a from public.improvement_actions where id = new.action_id;
  if new.user_id is distinct from auth.uid() then
    insert into public.notifications (recipient_id, relationship_id, type, title, message, link)
    values (new.user_id, a.relationship_id, 'action_assigned', 'Nova ação atribuída a você', a.title, '/plano');
  end if;
  return new;
end $$;
create trigger trg_action_member_insert after insert on public.improvement_action_members for each row execute function public.on_action_member_insert();

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  entity_type text not null check (entity_type in ('complaint','suggestion','action','alert')),
  entity_id uuid not null,
  author_id uuid not null references public.profiles(id),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index comments_entity_idx on public.comments(entity_type, entity_id, created_at);
grant select, insert, delete on public.comments to authenticated;
grant all on public.comments to service_role;
alter table public.comments enable row level security;

create or replace function public.can_access_entity(_type text, _id uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if _type = 'complaint' then
    return exists (select 1 from public.complaints c where c.id = _id and public.is_member(c.relationship_id, auth.uid()) and (c.author_id = auth.uid() or c.visibility = 'shared'));
  elsif _type = 'suggestion' then
    return exists (select 1 from public.suggestions s where s.id = _id and public.is_member(s.relationship_id, auth.uid()));
  elsif _type = 'action' then
    return exists (select 1 from public.improvement_actions a where a.id = _id and public.is_member(a.relationship_id, auth.uid()));
  elsif _type = 'alert' then
    return exists (select 1 from public.regression_alerts r where r.id = _id and public.can_see_evaluation(r.relationship_id, r.area_id, r.evaluator_id));
  end if;
  return false;
end $$;
create policy "comments read" on public.comments for select to authenticated using (public.can_access_entity(entity_type, entity_id));
create policy "comments insert" on public.comments for insert to authenticated
  with check (author_id = auth.uid() and public.is_member(relationship_id, auth.uid()) and public.can_access_entity(entity_type, entity_id));
create policy "comments delete" on public.comments for delete to authenticated using (author_id = auth.uid());

create or replace function public.on_comment_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare vis text := 'shared'; lnk text;
begin
  if new.entity_type = 'complaint' then
    select visibility into vis from public.complaints where id = new.entity_id; lnk := '/reclamacoes';
  elsif new.entity_type = 'suggestion' then lnk := '/sugestoes';
  elsif new.entity_type = 'action' then lnk := '/plano';
  else lnk := '/historico'; end if;
  if vis = 'shared' then
    perform public.notify_members(new.relationship_id, new.author_id, 'comment', 'Novo comentário', left(new.body, 140), lnk);
  end if;
  return new;
end $$;
create trigger trg_comment_insert after insert on public.comments for each row execute function public.on_comment_insert();

create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.relationships(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  actor_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  visibility text not null default 'shared' check (visibility in ('private','shared')),
  created_at timestamptz not null default now()
);
create index activity_rel_idx on public.activity_log(relationship_id, created_at desc);
create index activity_entity_idx on public.activity_log(entity_type, entity_id);
grant select on public.activity_log to authenticated;
grant all on public.activity_log to service_role;
alter table public.activity_log enable row level security;
create policy "activity read" on public.activity_log for select to authenticated
  using (public.is_member(relationship_id, auth.uid()) and (visibility = 'shared' or actor_id = auth.uid()));

create or replace function public.log_entity_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare etype text := tg_argv[0]; vis text := 'shared'; act text; det jsonb := '{}'::jsonb; notify_title text;
begin
  if etype = 'complaint' then vis := new.visibility; end if;
  if tg_op = 'INSERT' then
    act := 'created'; det := jsonb_build_object('title', new.title, 'status', new.status);
    if vis = 'shared' then
      notify_title := case etype when 'complaint' then 'Nova reclamação compartilhada' when 'suggestion' then 'Nova sugestão de melhoria' else 'Nova ação no plano' end;
      perform public.notify_members(new.relationship_id, auth.uid(), etype || '_created', notify_title, new.title,
        case etype when 'complaint' then '/reclamacoes' when 'suggestion' then '/sugestoes' else '/plano' end);
    end if;
  else
    if etype = 'complaint' and new.visibility <> old.visibility then
      insert into public.activity_log (relationship_id, entity_type, entity_id, actor_id, action, details, visibility)
      values (new.relationship_id, etype, new.id, auth.uid(), 'visibility_changed', jsonb_build_object('from', old.visibility, 'to', new.visibility, 'title', new.title), new.visibility);
      if new.visibility = 'shared' then
        perform public.notify_members(new.relationship_id, auth.uid(), 'complaint_shared', 'Uma reclamação foi compartilhada com você', new.title, '/reclamacoes');
      end if;
    end if;
    if new.status = old.status then return new; end if;
    act := 'status_changed'; det := jsonb_build_object('title', new.title, 'from', old.status, 'to', new.status);
    if vis = 'shared' then
      perform public.notify_members(new.relationship_id, auth.uid(), etype || '_status', 'Status atualizado: ' || new.title,
        'Novo status: ' || replace(new.status, '_', ' '), case etype when 'complaint' then '/reclamacoes' when 'suggestion' then '/sugestoes' else '/plano' end);
    end if;
  end if;
  insert into public.activity_log (relationship_id, entity_type, entity_id, actor_id, action, details, visibility)
  values (new.relationship_id, etype, new.id, auth.uid(), act, det, vis);
  return new;
end $$;
create trigger trg_log_complaint after insert or update on public.complaints for each row execute function public.log_entity_change('complaint');
create trigger trg_log_suggestion after insert or update on public.suggestions for each row execute function public.log_entity_change('suggestion');
create trigger trg_log_action after insert or update on public.improvement_actions for each row execute function public.log_entity_change('action');

create or replace function public.seed_default_areas(_rel uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.relationship_areas (relationship_id, name, description, position) values
  (_rel,'Sexualidade e intimidade','Qualidade, frequência e conexão na vida íntima e sexual do casal.',1),
  (_rel,'Carinho e afeto','Gestos de cuidado, toque, palavras gentis e demonstrações de amor no dia a dia.',2),
  (_rel,'Lazer e diversão','Momentos de leveza, passeios, hobbies e experiências prazerosas juntos.',3),
  (_rel,'Felicidade e satisfação','Sensação geral de bem-estar e contentamento com o relacionamento.',4),
  (_rel,'Conexão emocional','Sentir-se compreendido, próximo e emocionalmente ligado ao parceiro.',5),
  (_rel,'Comunicação','Clareza, escuta ativa e abertura para falar sobre qualquer assunto.',6),
  (_rel,'Confiança','Segurança de que o outro é honesto, cumpre o que promete e age de boa-fé.',7),
  (_rel,'Lealdade e fidelidade','Compromisso com os acordos do casal e proteção da relação.',8),
  (_rel,'Respeito','Consideração pelos limites, opiniões, tempo e dignidade do outro.',9),
  (_rel,'Admiração','Reconhecer e valorizar as qualidades e conquistas do parceiro.',10),
  (_rel,'Companheirismo','Estar junto nas tarefas, desafios e na rotina como um time.',11),
  (_rel,'Apoio emocional','Acolhimento nos momentos difíceis e incentivo nos sonhos pessoais.',12),
  (_rel,'Reciprocidade','Equilíbrio entre dar e receber atenção, esforço e cuidado.',13),
  (_rel,'Atenção e prioridade','Sentir-se prioridade e receber atenção de qualidade.',14),
  (_rel,'Romance','Surpresas, encontros, datas especiais e a chama da paixão.',15),
  (_rel,'Compatibilidade','Afinidade de valores, estilo de vida, gostos e ritmos.',16),
  (_rel,'Resolução de conflitos','Capacidade de discordar com respeito e chegar a acordos.',17),
  (_rel,'Liberdade e individualidade','Espaço para amigos, interesses e identidade próprios.',18),
  (_rel,'Parceria financeira','Transparência, planejamento e acordos sobre dinheiro.',19),
  (_rel,'Futuro e propósito','Planos em comum, visão de longo prazo e sentido compartilhado.',20);
end $$;
revoke execute on function public.seed_default_areas(uuid) from public, anon, authenticated;

create or replace function public.create_relationship(_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Não autenticado'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if public.current_relationship_id() is not null then raise exception 'Você já participa de um relacionamento ativo'; end if;
  insert into public.relationships (name, created_by) values (nullif(trim(left(coalesce(_name,''), 120)), ''), uid) returning id into rid;
  insert into public.relationship_members (relationship_id, user_id, role) values (rid, uid, 'owner');
  perform public.seed_default_areas(rid);
  return rid;
end $$;

create or replace function public.create_invite(_ttl_hours int default 72) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare rid uuid := public.current_relationship_id(); tok text; cnt int; exp timestamptz;
begin
  if rid is null then raise exception 'Você não participa de um relacionamento ativo'; end if;
  select count(*) into cnt from public.relationship_members where relationship_id = rid and status = 'active';
  if cnt >= 2 then raise exception 'O relacionamento já possui dois participantes'; end if;
  if _ttl_hours is null or _ttl_hours < 1 or _ttl_hours > 720 then raise exception 'Validade inválida (1 a 720 horas)'; end if;
  update public.relationship_invites set status = 'cancelled' where relationship_id = rid and status = 'pending';
  tok := encode(extensions.gen_random_bytes(32), 'hex');
  exp := now() + make_interval(hours => _ttl_hours);
  insert into public.relationship_invites (relationship_id, invited_by, token_hash, expires_at)
  values (rid, auth.uid(), encode(extensions.digest(tok, 'sha256'), 'hex'), exp);
  return json_build_object('token', tok, 'expires_at', exp);
end $$;

create or replace function public.cancel_invite(_invite_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.relationship_invites set status = 'cancelled'
  where id = _invite_id and status = 'pending' and public.is_member(relationship_id, auth.uid());
  if not found then raise exception 'Convite não encontrado ou não pode ser cancelado'; end if;
end $$;

create or replace function public.get_invite_info(_token text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare inv record; inviter text; relname text; cnt int; mine uuid; st text;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  select * into inv from public.relationship_invites where token_hash = encode(extensions.digest(coalesce(_token,''), 'sha256'), 'hex');
  if not found then return json_build_object('status', 'not_found'); end if;
  st := inv.status;
  if st = 'pending' and inv.expires_at < now() then
    update public.relationship_invites set status = 'expired' where id = inv.id; st := 'expired';
  end if;
  if st = 'pending' and (select status from public.relationships where id = inv.relationship_id) <> 'active' then st := 'cancelled'; end if;
  select name into inviter from public.profiles where id = inv.invited_by;
  select name into relname from public.relationships where id = inv.relationship_id;
  select count(*) into cnt from public.relationship_members where relationship_id = inv.relationship_id and status = 'active';
  mine := public.current_relationship_id();
  return json_build_object(
    'status', st,
    'inviter_name', inviter,
    'relationship_name', case when st = 'pending' then relname else null end,
    'expires_at', inv.expires_at,
    'is_own_invite', inv.invited_by = auth.uid() or mine is not distinct from inv.relationship_id,
    'already_linked', mine is not null and mine <> inv.relationship_id,
    'accepted_by_me', inv.accepted_by is not distinct from auth.uid(),
    'full', cnt >= 2);
end $$;

create or replace function public.accept_invite(_token text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare inv record; uid uuid := auth.uid(); cnt int; rel record; nm text;
begin
  if uid is null then raise exception 'Não autenticado'; end if;
  select * into inv from public.relationship_invites
    where token_hash = encode(extensions.digest(coalesce(_token,''), 'sha256'), 'hex') for update;
  if not found then raise exception 'Convite inválido'; end if;
  if inv.status <> 'pending' then raise exception 'Este convite não está mais disponível'; end if;
  if inv.expires_at < now() then raise exception 'Este convite expirou'; end if;
  if inv.invited_by = uid then raise exception 'Você não pode aceitar o próprio convite'; end if;
  select * into rel from public.relationships where id = inv.relationship_id for update;
  if rel.status <> 'active' then raise exception 'Este relacionamento não está mais ativo'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if exists (select 1 from public.relationship_members where user_id = uid and status = 'active') then
    raise exception 'Você já participa de um relacionamento ativo';
  end if;
  select count(*) into cnt from public.relationship_members where relationship_id = rel.id and status = 'active';
  if cnt >= 2 then raise exception 'Este relacionamento já possui dois participantes'; end if;
  insert into public.relationship_members (relationship_id, user_id, role) values (rel.id, uid, 'partner');
  update public.relationship_invites set status = 'accepted', accepted_by = uid, accepted_at = now() where id = inv.id;
  update public.relationship_invites set status = 'cancelled' where relationship_id = rel.id and status = 'pending';
  select name into nm from public.profiles where id = uid;
  perform public.notify_members(rel.id, uid, 'invite_accepted', 'Convite aceito!', coalesce(nm,'Seu par') || ' entrou no relacionamento.', '/meu-relacionamento');
  return rel.id;
end $$;

create or replace function public.decline_invite(_token text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare inv record;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  select * into inv from public.relationship_invites
    where token_hash = encode(extensions.digest(coalesce(_token,''), 'sha256'), 'hex') for update;
  if not found or inv.status <> 'pending' then raise exception 'Convite indisponível'; end if;
  if inv.invited_by = auth.uid() then raise exception 'Use a opção cancelar convite'; end if;
  update public.relationship_invites set status = 'declined' where id = inv.id;
  insert into public.notifications (recipient_id, relationship_id, type, title, message, link)
  values (inv.invited_by, inv.relationship_id, 'invite_declined', 'Convite recusado', 'O convite enviado foi recusado.', '/meu-relacionamento');
end $$;

create or replace function public.end_relationship(_confirmation text) returns void
language plpgsql security definer set search_path = public as $$
declare rid uuid := public.current_relationship_id();
begin
  if rid is null then raise exception 'Nenhum relacionamento ativo'; end if;
  if _confirmation is distinct from 'ENCERRAR' then raise exception 'Confirmação inválida'; end if;
  perform public.notify_members(rid, auth.uid(), 'relationship_ended', 'O vínculo foi encerrado', 'Seu par encerrou o relacionamento na plataforma.', '/');
  update public.notifications set relationship_id = null where relationship_id = rid and type = 'relationship_ended';
  perform set_config('app.bypass', 'on', true);
  update public.relationships set status = 'ended', ended_at = now(), ended_by = auth.uid() where id = rid;
  perform set_config('app.bypass', 'off', true);
  update public.relationship_members set status = 'left', left_at = now() where relationship_id = rid and status = 'active';
  update public.relationship_invites set status = 'cancelled' where relationship_id = rid and status = 'pending';
end $$;

revoke execute on function public.create_relationship(text), public.create_invite(int), public.cancel_invite(uuid),
  public.get_invite_info(text), public.accept_invite(text), public.decline_invite(text), public.end_relationship(text) from public, anon;
grant execute on function public.create_relationship(text), public.create_invite(int), public.cancel_invite(uuid),
  public.get_invite_info(text), public.accept_invite(text), public.decline_invite(text), public.end_relationship(text) to authenticated;

create policy "avatar own or partner read" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text
    or public.shares_relationship(auth.uid(), ((storage.foldername(name))[1])::uuid)));
create policy "avatar own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar own update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
