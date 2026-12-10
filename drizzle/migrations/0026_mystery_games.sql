CREATE TABLE public.mystery_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  organizer_id uuid NOT NULL REFERENCES public.profiles(id),
  partner_id uuid NOT NULL REFERENCES public.profiles(id),
  question text NOT NULL CHECK (char_length(question) BETWEEN 3 AND 140),
  emoji text NOT NULL DEFAULT '✨' CHECK (char_length(emoji) <= 8),
  target integer NOT NULL CHECK (target BETWEEN 2 AND 20),
  status text NOT NULL DEFAULT 'awaiting_suggestions' CHECK (status IN ('awaiting_suggestions','preparing','awaiting_choice','chosen','done','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mystery_games_rel_idx ON public.mystery_games (relationship_id, created_at DESC);
CREATE INDEX mystery_games_org_idx ON public.mystery_games (organizer_id);
CREATE INDEX mystery_games_partner_idx ON public.mystery_games (partner_id);
GRANT SELECT ON public.mystery_games TO authenticated;
GRANT ALL ON public.mystery_games TO service_role;
ALTER TABLE public.mystery_games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read games" ON public.mystery_games FOR SELECT TO authenticated
  USING (public.is_member(relationship_id, (select auth.uid())));

CREATE TABLE public.mystery_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.mystery_games(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mystery_suggestions_game_idx ON public.mystery_suggestions (game_id, created_at);
CREATE INDEX mystery_suggestions_author_idx ON public.mystery_suggestions (author_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mystery_suggestions TO authenticated;
GRANT ALL ON public.mystery_suggestions TO service_role;
ALTER TABLE public.mystery_suggestions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.mystery_can_write(_game uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists (select 1 from public.mystery_games g where g.id = _game
    and g.partner_id = auth.uid() and g.status = 'awaiting_suggestions');
$$;
CREATE OR REPLACE FUNCTION public.mystery_can_read(_game uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists (select 1 from public.mystery_games g where g.id = _game and (
    g.partner_id = auth.uid() or (g.organizer_id = auth.uid() and g.status <> 'awaiting_suggestions')));
$$;
REVOKE EXECUTE ON FUNCTION public.mystery_can_write(uuid), public.mystery_can_read(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mystery_can_write(uuid), public.mystery_can_read(uuid) TO authenticated, service_role;

CREATE POLICY "Read suggestions" ON public.mystery_suggestions FOR SELECT TO authenticated
  USING (public.mystery_can_read(game_id));
CREATE POLICY "Partner adds suggestions" ON public.mystery_suggestions FOR INSERT TO authenticated
  WITH CHECK (author_id = (select auth.uid()) AND public.mystery_can_write(game_id));
CREATE POLICY "Partner edits suggestions" ON public.mystery_suggestions FOR UPDATE TO authenticated
  USING (author_id = (select auth.uid()) AND public.mystery_can_write(game_id))
  WITH CHECK (author_id = (select auth.uid()) AND public.mystery_can_write(game_id));
CREATE POLICY "Partner deletes suggestions" ON public.mystery_suggestions FOR DELETE TO authenticated
  USING (author_id = (select auth.uid()) AND public.mystery_can_write(game_id));

CREATE OR REPLACE FUNCTION public.guard_mystery_suggestion() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _target int; _count int;
begin
  perform 1 from public.mystery_games where id = new.game_id for update;
  select target into _target from public.mystery_games where id = new.game_id;
  select count(*) into _count from public.mystery_suggestions where game_id = new.game_id;
  if _count >= _target then raise exception 'limit_reached'; end if;
  new.name := btrim(new.name);
  return new;
end $$;
CREATE TRIGGER mystery_suggestion_limit BEFORE INSERT ON public.mystery_suggestions
  FOR EACH ROW EXECUTE FUNCTION public.guard_mystery_suggestion();

CREATE OR REPLACE FUNCTION public.create_mystery_game(_rel uuid, _question text, _emoji text, _target integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); _partner uuid; _id uuid;
begin
  if _uid is null or not public.is_member(_rel, _uid) then raise exception 'not_member'; end if;
  select user_id into _partner from public.relationship_members
    where relationship_id = _rel and status = 'active' and user_id <> _uid limit 1;
  if _partner is null then raise exception 'no_partner'; end if;
  if _target < 2 or _target > 20 then raise exception 'invalid_target'; end if;
  insert into public.mystery_games (relationship_id, organizer_id, partner_id, question, emoji, target)
    values (_rel, _uid, _partner, btrim(_question), coalesce(nullif(_emoji, ''), '✨'), _target) returning id into _id;
  perform public.notify_members(_rel, _uid, 'mystery', 'Novo Presente Misterioso 🎁',
    'Seu amor quer ' || _target || ' sugestões: ' || btrim(_question), '/sugestoes-misteriosas/' || _id);
  return _id;
end $$;

CREATE OR REPLACE FUNCTION public.mystery_game_action(_id uuid, _op text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); g public.mystery_games; _count int;
begin
  select * into g from public.mystery_games where id = _id for update;
  if g.id is null or not public.is_member(g.relationship_id, _uid) then raise exception 'not_found'; end if;
  if _op = 'submit' then
    if g.partner_id <> _uid or g.status <> 'awaiting_suggestions' then raise exception 'not_allowed'; end if;
    select count(*) into _count from public.mystery_suggestions where game_id = _id;
    if _count <> g.target then raise exception 'incomplete'; end if;
    update public.mystery_games set status = 'preparing', updated_at = now() where id = _id;
    perform public.notify_members(g.relationship_id, _uid, 'mystery', 'Sugestões recebidas 🎁',
      'Hora de preparar os presentes: ' || g.question, '/sugestoes-misteriosas/' || _id);
  elsif _op = 'cancel' then
    if g.status in ('done','cancelled') then raise exception 'not_allowed'; end if;
    update public.mystery_games set status = 'cancelled', updated_at = now() where id = _id;
  else raise exception 'invalid_op'; end if;
end $$;
REVOKE EXECUTE ON FUNCTION public.create_mystery_game(uuid, text, text, integer), public.mystery_game_action(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_mystery_game(uuid, text, text, integer), public.mystery_game_action(uuid, text) TO authenticated;