CREATE TABLE public.mystery_boxes (
  game_id uuid NOT NULL REFERENCES public.mystery_games(id) ON DELETE CASCADE,
  box integer NOT NULL CHECK (box >= 1),
  suggestion_id uuid NOT NULL UNIQUE REFERENCES public.mystery_suggestions(id) ON DELETE CASCADE,
  PRIMARY KEY (game_id, box)
);
GRANT SELECT ON public.mystery_boxes TO authenticated;
GRANT ALL ON public.mystery_boxes TO service_role;
ALTER TABLE public.mystery_boxes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Organizer reads boxes" ON public.mystery_boxes FOR SELECT TO authenticated
  USING (game_id IN (select id from public.mystery_games where organizer_id = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.send_mystery_boxes(_id uuid, _order uuid[]) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); g public.mystery_games; _n int;
begin
  select * into g from public.mystery_games where id = _id for update;
  if g.id is null or g.organizer_id <> _uid or g.status <> 'preparing' then raise exception 'not_allowed'; end if;
  if coalesce(array_length(_order, 1), 0) <> g.target
     or (select count(distinct x) from unnest(_order) x) <> g.target then raise exception 'invalid_boxes'; end if;
  select count(*) into _n from public.mystery_suggestions where game_id = _id and id = any(_order);
  if _n <> g.target then raise exception 'invalid_boxes'; end if;
  insert into public.mystery_boxes (game_id, box, suggestion_id)
    select _id, i, _order[i] from generate_subscripts(_order, 1) i;
  update public.mystery_games set status = 'awaiting_choice', updated_at = now() where id = _id;
  perform public.notify_members(g.relationship_id, _uid, 'mystery', 'Seus presentes estão prontos 🎁',
    'Escolha uma caixa: ' || g.question, '/sugestoes-misteriosas/' || _id);
end $$;
REVOKE EXECUTE ON FUNCTION public.send_mystery_boxes(uuid, uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.send_mystery_boxes(uuid, uuid[]) TO authenticated;