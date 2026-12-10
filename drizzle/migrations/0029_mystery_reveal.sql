ALTER TABLE public.mystery_games ADD COLUMN revealed_name text;

CREATE OR REPLACE FUNCTION public.mystery_result_action(_id uuid, _op text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); g public.mystery_games; _name text;
begin
  select * into g from public.mystery_games where id = _id for update;
  if g.id is null or g.organizer_id <> _uid then raise exception 'not_allowed'; end if;
  if _op = 'reveal' then
    if g.status not in ('chosen','done') or g.revealed_name is not null then raise exception 'not_allowed'; end if;
    select s.name into _name from public.mystery_boxes b join public.mystery_suggestions s on s.id = b.suggestion_id
      where b.game_id = _id and b.box = g.chosen_box;
    update public.mystery_games set revealed_name = _name, updated_at = now() where id = _id;
    perform public.notify_members(g.relationship_id, _uid, 'mystery', 'Surpresa revelada! 🎉',
      'Sua caixa tinha: ' || _name, '/sugestoes-misteriosas/' || _id);
  elsif _op = 'done' then
    if g.status <> 'chosen' then raise exception 'not_allowed'; end if;
    update public.mystery_games set status = 'done', updated_at = now() where id = _id;
    perform public.notify_members(g.relationship_id, _uid, 'mystery', 'Surpresa realizada ❤️',
      g.question || ' virou memória do casal.', '/sugestoes-misteriosas/' || _id);
  else raise exception 'invalid_op'; end if;
end $$;
REVOKE EXECUTE ON FUNCTION public.mystery_result_action(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mystery_result_action(uuid, text) TO authenticated;