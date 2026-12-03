import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ArrowLeft, Send, Gift, Check, X, PartyPopper, HeartHandshake } from 'lucide-react';
import { toast } from 'sonner';
import { useRelationship } from '@/components/relationship-context';
import { Robot } from '@/components/robot';
import { Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { ROBOTS, REACTIONS, resolveReaction, robotBySlot, exchangePermissions, resolveStyle, type RobotStyle, type SharedGift } from '@/lib/robots';
import { pageHead } from '@/lib/meta';
import { exchangeAction, exchangeStateQuery, robotStylesQuery, signedPhoto } from '@/services/surprises';
import { useSurpriseLive } from '@/hooks/use-surprise-live';
export const Route = createFileRoute('/_authenticated/surpresas/$id')({ head: () => pageHead('Sala da troca', 'Revelem os presentes juntos, rodada por rodada.'), component: Room });
function GiftReveal({ gift, style, featured }: { gift: SharedGift; style?: RobotStyle | undefined; featured?: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { void signedPhoto(gift.photo_path).then(setUrl); }, [gift.photo_path]);
  const r = robotBySlot(gift.slot);
  const look = r ? resolveStyle(r, style) : null;
  const reaction = resolveReaction(gift.reaction);
  const emoji = REACTIONS.find(x => x.key === reaction)?.emoji;
  return <div className={`gift-card${featured ? ' gift-reveal' : ''}`}>
    <div className="flex items-center gap-3">{r && look && <div className={`robot-${r.key} reaction-stage reaction-${reaction}`}><Robot slot={r.slot} skin={look.skin} accessory={look.accessory} reaction={reaction} className={featured ? 'h-24 w-20' : 'h-12 w-10'} happy />{featured && <span className="reaction-float" aria-hidden="true">{emoji}</span>}</div>}
      <div className="min-w-0">{featured && <small className="text-xs font-semibold uppercase tracking-wider text-primary">Presente revelado</small>}<h3 className={featured ? 'text-xl font-bold' : 'font-semibold'}>{gift.name}</h3>{look && <small className="text-muted-foreground">de {look.name}</small>}</div></div>
    {url && <img src={url} alt={`Presente: ${gift.name}`} className="gift-photo" />}
    {gift.message && <figure className="gift-note"><figcaption>💌 Mensagem para você</figcaption><blockquote>“{gift.message}”</blockquote></figure>}
  </div>;
}
function Room() {
  const { id } = Route.useParams();
  const data = useRelationship();
  const qc = useQueryClient();
  const live = useSurpriseLive(id);
  const q = useQuery(exchangeStateQuery(id));
  const rel = data.relationship?.id ?? '';
  const styles = useQuery({ ...robotStylesQuery(rel), enabled: !!rel });
  const partnerId = data.members.find(m => m.user_id !== data.profile.id)?.user_id;
  const styleOf = (owner: string | undefined, slot: number) => styles.data?.find(x => x.owner_id === owner && x.slot === slot);
  const look = (slot: number) => { const d = robotBySlot(slot); return d ? resolveStyle(d, styleOf(data.profile.id, slot)) : { skin: 'classic' as const, accessory: 'none' as const, name: '' }; };
  const [busy, setBusy] = useState(false);
  const partner = data.members.find(m => m.user_id !== data.profile.id)?.profiles?.name?.split(' ')[0] ?? 'Seu par';
  if (q.isPending) return <Loading />;
  if (q.isError) return <div className="analytics-section text-center"><p>{q.error.message}</p><Button asChild variant="ghost"><Link to="/surpresas">Voltar</Link></Button></div>;
  const s = q.data; const can = exchangePermissions(s); const robot = robotBySlot(s.slot);
  async function act(op: string, slot?: number) {
    setBusy(true);
    try { await exchangeAction(id, op, slot); await qc.invalidateQueries({ queryKey: ['surprise-exchange', id] }); void qc.invalidateQueries({ queryKey: ['surprise-exchanges'] }); }
    catch (e) { toast.error((e as Error).message); void qc.invalidateQueries({ queryKey: ['surprise-exchange', id] }); } finally { setBusy(false); }
  }
  const remaining = ROBOTS.filter(r => s.colors.includes(r.slot) && !s.completed.includes(r.slot));
  const wait = (t: string) => <p className="form-note text-center" aria-live="polite">{t}</p>;
  return <div className="mx-auto max-w-3xl space-y-6">
    <div className="flex items-center justify-between gap-3"><Button asChild variant="ghost"><Link to="/surpresas"><ArrowLeft />Troca a Dois</Link></Button><span className="text-xs text-muted-foreground" role="status">{live ? 'Ao vivo com ' + partner : 'Atualizando a cada 10 s'}</span></div>
    <section className="analytics-section text-center space-y-4">
      <p className="text-xs uppercase tracking-widest text-primary">Robôs da Surpresa</p>
      <h1 className="text-2xl font-semibold">Nossa troca de presentes</h1>
      {s.colors.length > 0 && <p className="text-sm">{s.completed.length} de {s.colors.length} cores reveladas</p>}

      {s.phase === 'waiting' && (s.isHost ? wait(`Aguardando ${partner} entrar na sala e preparar presentes nas mesmas cores.`)
        : <div className="space-y-3"><p>{partner} criou uma troca para vocês. Preparou seus presentes nas mesmas cores?</p><div className="flex justify-center gap-2"><Button disabled={busy} onClick={() => void act('accept')}><HeartHandshake />Entrar na troca</Button><Button asChild variant="outline"><Link to="/surpresas">Preparar presentes</Link></Button></div></div>)}

      {s.phase === 'selecting' && <div className="space-y-3"><p>Escolha a cor da próxima rodada. {partner} precisará confirmar.</p><div className="color-picker">{ROBOTS.map(r => { const ok = remaining.some(x => x.slot === r.slot); return <button key={r.slot} type="button" className={`color-option robot-${r.key}`} disabled={!ok || busy} onClick={() => void act('choose', r.slot)} aria-label={`Escolher ${r.label}`}><Robot slot={r.slot} skin={look(r.slot).skin} accessory={look(r.slot).accessory} className="h-14 w-12" />{look(r.slot).name}<small className="text-muted-foreground">{s.completed.includes(r.slot) ? 'Revelado' : ok ? r.label : 'Indisponível'}</small></button>; })}</div></div>}

      {s.phase === 'confirming' && robot && <div className="space-y-3"><div className={`robot-${robot.key} robot-bob mx-auto w-fit`}><Robot slot={robot.slot} skin={look(robot.slot).skin} accessory={look(robot.slot).accessory} className="h-28 w-24" /></div>
        {s.proposedByMe ? wait(`Você escolheu ${look(robot.slot).name} (${robot.label}). Aguardando ${partner} confirmar…`) : <><p>{partner} escolheu {look(robot.slot).name} ({robot.label}). Confirma?</p><div className="flex justify-center gap-2"><Button disabled={busy} onClick={() => void act('confirm')}><Check />Confirmar cor</Button><Button variant="outline" disabled={busy} onClick={() => void act('decline_color')}><X />Outra cor</Button></div></>}</div>}

      {s.phase === 'exchanging' && robot && <div className="space-y-4"><div className={`robot-${robot.key} robot-bob mx-auto w-fit`}><Robot slot={robot.slot} skin={look(robot.slot).skin} accessory={look(robot.slot).accessory} className="h-28 w-24" happy={s.myOpened} /></div><p className="font-semibold">Rodada {look(robot.slot).name} · {robot.label}</p>
        {can.send && <Button disabled={busy} onClick={() => void act('send')}><Send />Enviar meu presente</Button>}
        {s.mySent && !s.otherSent && wait(`Presente enviado! Aguardando ${partner} enviar…`)}
        {can.open && <Button disabled={busy} onClick={() => void act('open')}><Gift />Abrir presente</Button>}
        {s.myOpened && s.gift && <div className="text-left"><GiftReveal featured gift={s.gift} style={styleOf(partnerId, s.gift.slot)} /></div>}
        {s.myOpened && !s.otherOpened && wait(`Aguardando ${partner} abrir o presente dele(a)…`)}
        {can.ready && <Button disabled={busy} onClick={() => void act('ready')}><Check />Pronto para a próxima</Button>}
        {s.myReady && !s.otherReady && wait(`Aguardando ${partner} para seguir…`)}</div>}

      {s.phase === 'complete' && <div className="space-y-2"><PartyPopper className="mx-auto text-primary" size={40} /><p className="font-semibold">Todas as cores foram reveladas!</p></div>}
      {s.phase === 'cancelled' && wait('Esta troca foi encerrada.')}
      {!['complete', 'cancelled'].includes(s.phase) && <Button variant="ghost" size="sm" disabled={busy} onClick={() => { if (window.confirm('Encerrar esta troca?')) void act('cancel'); }}>Encerrar troca</Button>}
    </section>
    {s.received.length > 0 && <section className="analytics-section"><div className="section-top"><h2>Presentes que você recebeu</h2></div><div className="gift-grid">{s.received.map(g => <GiftReveal key={g.slot} gift={g} style={styleOf(partnerId, g.slot)} />)}</div></section>}
  </div>;
}
