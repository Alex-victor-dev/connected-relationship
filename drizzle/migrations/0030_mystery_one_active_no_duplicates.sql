CREATE OR REPLACE FUNCTION public.guard_mystery_suggestion_unique() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  perform 1 from public.mystery_games where id = new.game_id for update;
  if exists (select 1 from public.mystery_suggestions s where s.game_id = new.game_id and s.id <> new.id
    and lower(btrim(s.name)) = lower(btrim(new.name))) then raise exception 'duplicate_suggestion'; end if;
  return new;
end $$;
CREATE TRIGGER mystery_suggestion_unique BEFORE INSERT OR UPDATE OF name ON public.mystery_suggestions
  FOR EACH ROW EXECUTE FUNCTION public.guard_mystery_suggestion_unique();

CREATE OR REPLACE FUNCTION public.create_mystery_game(_rel uuid, _question text, _emoji text, _target integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); _partner uuid; _id uuid;
begin
  if _uid is null or not public.is_member(_rel, _uid) then raise exception 'not_member'; end if;
  perform pg_advisory_xact_lock(hashtext('mystery:' || _rel::text));
  if exists (select 1 from public.mystery_games where relationship_id = _rel
    and status in ('awaiting_suggestions','preparing','awaiting_choice','chosen')) then raise exception 'game_active'; end if;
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
REVOKE EXECUTE ON FUNCTION public.guard_mystery_suggestion_unique() FROM public, anon, authenticated;