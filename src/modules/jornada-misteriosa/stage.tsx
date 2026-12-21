import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Empty, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { nextStage, STAGES, type Stage } from './rules';
import { answerStage, requestStage, stageQuery } from './services';

/** Nossa Jornada: the official chapter of the couple. It only changes when both confirm and never depends on VIP. */
export function StagePage() {
  const data = useRelationship();
  const rel = data.relationship?.id ?? ''; const uid = data.profile.id;
  const qc = useQueryClient();
  const q = useQuery({ ...stageQuery(rel), enabled: !!rel });
  const [date, setDate] = useState(''); const [busy, setBusy] = useState(false);
  if (!rel) return <Empty title="Nossa Jornada" description="Conecte seu par para acompanhar os capítulos de vocês." />;
  if (q.isPending) return <Loading />;
  const stage = (q.data?.stage ?? 'namorados') as Stage; const next = nextStage(stage); const p = q.data?.pending ?? null;
  const run = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast.success(ok); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); await Promise.all([qc.invalidateQueries({ queryKey: ['stage-requests'] }), qc.invalidateQueries({ queryKey: ['memories'] })]); } };
  const name = (k: string) => STAGES.find(s => s.key === k)?.title ?? k;
  return <div className="space-y-6" data-testid="stage-page">
    <Link to="/universo" className="form-note inline-flex items-center gap-1"><ArrowLeft size={14} />Nosso Universo</Link>
    <div><p className="text-xs uppercase tracking-widest text-primary">Nossa Jornada</p><h1 className="text-2xl font-semibold">Os capítulos de vocês</h1>
      <p className="form-note">Cada capítulo só muda quando os dois confirmam. Não depende de moedas nem do VIP.</p></div>
    <ol className="space-y-3">{STAGES.map((s, i) => { const cur = s.key === stage; const done = STAGES.findIndex(x => x.key === stage) > i;
      return <li key={s.key} aria-current={cur ? 'step' : undefined} className={`rounded-2xl border p-4 ${cur ? 'border-primary bg-primary/10' : 'bg-card'} ${!cur && !done ? 'opacity-60' : ''}`}>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Capítulo {i + 1}{cur ? ' · atual' : done ? ' · vivido' : ''}</p>
        <h2 className="text-lg font-semibold">{s.emoji} {s.title}</h2><p className="text-sm text-muted-foreground">{s.text}</p>
        {s.key === 'noivos' && (cur || done) && <Link to="/nosso-casamento" className="mt-2 inline-block text-sm underline">Abrir Nosso Casamento</Link>}
      </li>; })}</ol>
    {p && <div className="space-y-2 rounded-2xl border border-amber-500/50 bg-card p-4" data-testid="stage-pending">
      <h2 className="font-semibold">💌 Pedido para registrar: {name(p.target_stage)}</h2>
      <p className="text-sm">Data: {new Date(`${p.event_date}T12:00:00`).toLocaleDateString('pt-BR')}</p>
      {p.requested_by === uid ? <><p className="form-note">Aguardando a confirmação do seu amor.</p>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => answerStage(p.id, false), 'Pedido cancelado.')}>Cancelar pedido</Button></>
        : <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => run(() => answerStage(p.id, true), 'Novo capítulo confirmado! ✨')}>Confirmar</Button>
          <Button variant="outline" disabled={busy} onClick={() => run(() => answerStage(p.id, false), 'Pedido recusado.')}>Ainda não</Button></div>}
    </div>}
    {!p && next && <form className="space-y-2 rounded-2xl border bg-card p-4" onSubmit={e => { e.preventDefault(); void run(() => requestStage(rel, next, date), 'Pedido enviado. Falta a confirmação do seu amor.'); }}>
      <h2 className="font-semibold">Registrar o próximo capítulo: {name(next)}</h2>
      <p className="form-note">{next === 'casados' ? 'No futuro, o casamento civil poderá ser verificado com documento.' : 'Informe a data do pedido. Seu amor precisa confirmar.'}</p>
      <Input aria-label="Data do acontecimento" type="date" value={date} onChange={e => setDate(e.target.value)} />
      <Button type="submit" disabled={busy || !date}>Pedir confirmação</Button>
    </form>}
  </div>;
}

/** Nosso Casamento opens with the engagement; its planning tools come in a later phase. */
export function WeddingPage() {
  const data = useRelationship();
  const rel = data.relationship?.id ?? '';
  const q = useQuery({ ...stageQuery(rel), enabled: !!rel });
  const open = q.data?.stage === 'noivos' || q.data?.stage === 'casados';
  return <div className="space-y-4" data-testid="wedding-page">
    <Link to="/universo" className="form-note inline-flex items-center gap-1"><ArrowLeft size={14} />Nosso Universo</Link>
    <Empty title={open ? 'Nosso Casamento 💒' : 'Nosso Casamento está trancado 🔒'} description={open ? 'Vocês desbloquearam este espaço. As ferramentas de planejamento do casamento chegam na próxima fase.' : 'Ele abre quando vocês dois registrarem o noivado em Nossa Jornada.'}>
      <Button asChild><Link to="/nossa-jornada">Ver Nossa Jornada</Link></Button></Empty>
  </div>;
}
