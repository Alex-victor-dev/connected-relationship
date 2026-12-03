import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Gift, Sparkles, ArrowRight, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { useRelationship } from '@/components/relationship-context';
import { Robot } from '@/components/robot';
import { GiftEditor } from '@/components/gift-editor';
import { LegacyImport } from '@/components/legacy-import';
import { Empty, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { ROBOTS, resolveStyle } from '@/lib/robots';
import { pageHead } from '@/lib/meta';
import { formatDate } from '@/lib/scores';
import { exchangeAction, exchangesQuery, myGiftsQuery, robotStylesQuery } from '@/services/surprises';
export const Route = createFileRoute('/_authenticated/surpresas/')({ head: () => pageHead('Troca a Dois', 'Robôs da Surpresa: preparem presentes e revelem juntos, cor por cor.'), component: Surprises });
const PHASE: Record<string, string> = { waiting: 'Aguardando entrar', selecting: 'Escolhendo cor', confirming: 'Confirmando cor', exchanging: 'Trocando presentes', complete: 'Concluída', cancelled: 'Encerrada' };
function Surprises() {
  const data = useRelationship();
  const navigate = useNavigate();
  const rel = data.relationship?.id; const uid = data.profile.id;
  const gifts = useQuery({ ...myGiftsQuery(rel ?? '', uid), enabled: !!rel });
  const exchanges = useQuery({ ...exchangesQuery(rel ?? ''), enabled: !!rel });
  const styles = useQuery({ ...robotStylesQuery(rel ?? ''), enabled: !!rel });
  const myStyle = (slot: number) => styles.data?.find(x => x.owner_id === uid && x.slot === slot);
  const [busy, setBusy] = useState(false);
  if (!rel || data.members.length < 2) return <Empty title="Conectem-se primeiro" description="A Troca a Dois fica disponível quando vocês dois estão no mesmo relacionamento."><Button asChild><Link to="/meu-relacionamento">Meu relacionamento</Link></Button></Empty>;
  if (gifts.isPending || exchanges.isPending) return <Loading />;
  const active = exchanges.data?.find(e => !['complete', 'cancelled'].includes(e.phase));
  const ready = (gifts.data ?? []).filter(g => g.name && g.photo_path).length;
  async function create() {
    setBusy(true);
    try { const id = await exchangeAction(null, 'create'); await navigate({ to: '/surpresas/$id', params: { id } }); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  return <div className="space-y-6">
    <section className="analytics-section">
      <div className="flex flex-wrap items-center gap-5">
        <div className="flex gap-1">{ROBOTS.slice(0, 4).map(r => <div key={r.slot} className={`robot-${r.key} robot-bob`} style={{ animationDelay: `${r.slot * .3}s` }}><Robot slot={r.slot} {...resolveStyle(r, myStyle(r.slot))} className="h-16 w-12" /></div>)}</div>
        <div className="min-w-0 flex-1"><p className="text-xs uppercase tracking-widest text-primary">Robôs da Surpresa</p><h1 className="text-2xl font-semibold">Troca a Dois</h1><p className="text-sm text-muted-foreground">Cada um prepara presentes nas cores dos robôs. Na troca, vocês escolhem uma cor juntos e só abrem quando os dois enviarem.</p></div>
        {active ? <Button asChild><Link to="/surpresas/$id" params={{ id: active.id }}><Sparkles />{active.guest_id === uid && active.phase === 'waiting' ? 'Entrar na troca' : 'Abrir troca em andamento'}<ArrowRight /></Link></Button>
          : <Button disabled={busy || ready === 0} onClick={() => void create()}><Gift />Criar troca com meu par</Button>}
      </div>
      {!active && ready === 0 && <p className="form-note mt-3">Prepare pelo menos um presente com nome e foto para criar a troca.</p>}
      {active && <p className="form-note mt-3 flex items-center gap-2"><Lock size={14} />Seus presentes ficam travados até a troca terminar.</p>}
    </section>
    <LegacyImport rel={rel} uid={uid} locked={!!active} />
    <section className="analytics-section">
      <div className="section-top"><h2>Meus presentes secretos</h2><span className="form-note">{ready} de {ROBOTS.length} prontos · só você vê</span></div>
      <div className="gift-grid">{ROBOTS.map(r => <GiftEditor key={`${r.slot}-${gifts.dataUpdatedAt}`} robot={r} gift={gifts.data?.find(g => g.slot === r.slot)} rel={rel} uid={uid} locked={!!active} style={myStyle(r.slot)} />)}</div>
    </section>
    {!!exchanges.data?.length && <section className="analytics-section"><div className="section-top"><h2>Trocas anteriores</h2></div>
      {exchanges.data.map(e => <Link key={e.id} to="/surpresas/$id" params={{ id: e.id }} className="analytics-row"><Gift size={18} className="positive" /><div><strong>{PHASE[e.phase]}</strong><small>{formatDate(e.created_at)} · {e.completed.length} cores abertas</small></div><ArrowRight size={16} /></Link>)}
    </section>}
  </div>;
}
