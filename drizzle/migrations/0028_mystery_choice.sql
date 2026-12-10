ALTER TABLE public.mystery_games ADD COLUMN chosen_box integer;

CREATE OR REPLACE FUNCTION public.choose_mystery_box(_id uuid, _box integer) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); g public.mystery_games;
begin
  select * into g from public.mystery_games where id = _id for update;
  if g.id is null or g.partner_id <> _uid or g.status <> 'awaiting_choice' or g.chosen_box is not null then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.mystery_boxes where game_id = _id and box = _box) then raise exception 'invalid_boxes'; end if;
  update public.mystery_games set chosen_box = _box, status = 'chosen', updated_at = now() where id = _id;
  perform public.notify_members(g.relationship_id, _uid, 'mystery', 'Seu amor escolheu! 🎁',
    'Seu amor escolheu a caixa número ' || _box || '.', '/sugestoes-misteriosas/' || _id);
end $$;
REVOKE EXECUTE ON FUNCTION public.choose_mystery_box(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.choose_mystery_box(uuid, integer) TO authenticated;