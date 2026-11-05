CREATE OR REPLACE FUNCTION public.decline_invite(_token text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare inv record;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  if exists (select 1 from public.user_access where user_id = auth.uid() and status = 'BLOCKED') then raise exception 'Seu acesso está bloqueado'; end if;
  select * into inv from public.relationship_invites
    where token_hash = encode(extensions.digest(coalesce(_token,''), 'sha256'), 'hex') for update;
  if not found or inv.status <> 'pending' then raise exception 'Convite indisponível'; end if;
  if inv.invited_by = auth.uid() then raise exception 'Use a opção cancelar convite'; end if;
  update public.relationship_invites set status = 'declined' where id = inv.id;
  insert into public.notifications (recipient_id, relationship_id, type, title, message, link)
  values (inv.invited_by, inv.relationship_id, 'invite_declined', 'Convite recusado', 'O convite enviado foi recusado.', '/meu-relacionamento');
end $function$;