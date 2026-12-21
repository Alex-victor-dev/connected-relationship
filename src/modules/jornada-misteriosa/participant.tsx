import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useRelationship } from '@/components/relationship-context';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FilePick, MediaGrid } from './media';
import { countdown } from './rules';
import { participantAction, participantQuery, stageQuery, uploadSubmission, type PJourney, type PStep } from './services';

const HEARTS = Array.from({ length: 14 }, (_, i) => i);
/** What the invited partner sees: only closed boxes, opened missions and, when authorised, the Grande Revelação. */
export function ParticipantJourneys({ focus, reveal }: { focus: string | null; reveal: boolean }) {
  const data = useRelationship();
  const rel = data.relationship?.id ?? ''; const uid = data.profile.id;
  const qc = useQueryClient();
  const q = useQuery({ ...participantQuery(rel), enabled: !!rel });
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['journey-view'] });
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); await refresh(); } };
  const list = q.data ?? [];
  // A WhatsApp link only points at a box; what can be seen is still decided by the server view.
  const missing = q.isSuccess && ((!!focus && !list.some(j => j.steps.some(s => s.id === focus))) || (reveal && !list.some(j => j.revelation)));
  const note = missing ? <p className="rounded-xl bg-muted p-3 text-sm" role="status" data-testid="journey-link-missing">🤫 Essa caixa não está disponível para você agora.</p> : null;
  if (!list.length) return note;
  return <section className="space-y-6" data-testid="journey-participant">
    <div className="rounded-3xl bg-linear-to-br from-[#2a1033] via-[#4a1942] to-[#8a2f55] p-5 text-white">
      <p className="text-xs tracking-[0.25em] text-white/70">UMA EXPERIÊNCIA PREPARADA PARA VOCÊ</p>
      <h2 className="mt-1 text-xl font-semibold">Jornada Misteriosa 🎁</h2>
      <p className="text-sm text-white/80">Confie, abra uma caixa por vez e viva cada momento.</p>
    </div>
    {note}
    {list.map(j => <JourneyView key={j.id} j={j} rel={rel} uid={uid} busy={busy} run={run} refresh={refresh} focus={focus} reveal={reveal} />)}</section>;
}

/** Scrolls to and outlines the box a WhatsApp link points at; it never opens anything by itself. */
function Spot({ on, children }: { on: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (on) ref.current?.scrollIntoView({ block: 'center' }); }, [on]);
  return <div ref={ref} className={on ? 'rounded-3xl ring-3 ring-primary' : undefined} data-focused={on || undefined}>{children}</div>;
}

function JourneyView({ j, rel, uid, busy, run, refresh, focus, reveal }: { j: PJourney; rel: string; uid: string; busy: boolean; run: (fn: () => Promise<unknown>) => Promise<void>; refresh: () => Promise<void>; focus: string | null; reveal: boolean }) {
  const open = j.steps.filter(s => ['AVAILABLE', 'REVEALED', 'IN_PROGRESS', 'PENDING_APPROVAL'].includes(s.status));
  const next = j.steps.filter(s => s.status === 'SCHEDULED');
  const past = j.steps.filter(s => s.status === 'COMPLETED' || s.status === 'DECLINED');
  return <div className="space-y-4">
    {j.status === 'paused' && <p className="rounded-xl bg-muted p-3 text-sm" role="status">⏸️ A experiência está em pausa. Aguarde o próximo sinal do seu amor.</p>}
    {j.revelation && <Spot on={reveal}><Revelation r={j.revelation} rel={rel} uid={uid} /></Spot>}
    {open.map(s => <Spot key={s.id} on={s.id === focus}>{s.status === 'AVAILABLE' ? <ClosedBox busy={busy} paused={j.status !== 'active'} onOpen={() => run(() => participantAction(s.id, 'reveal'))} />
      : <Mission s={s} j={j} rel={rel} uid={uid} busy={busy} run={run} />}</Spot>)}
    {next.map(s => <div key={s.id} className="rounded-2xl border bg-card p-4 text-center" data-testid="journey-countdown">
      <p className="text-3xl" aria-hidden>🔒</p><p className="text-sm text-muted-foreground">Próxima caixa em</p>
      <Countdown to={s.scheduled_for ?? ''} onDone={refresh} /></div>)}
    {past.length > 0 && <details className="rounded-2xl border bg-card p-4" open={past.some(s => s.id === focus)}><summary className="cursor-pointer font-medium">Missões vividas ({past.length})</summary>
      <div className="mt-3 space-y-3">{past.map(s => <Spot key={s.id} on={s.id === focus}><Mission s={s} j={j} rel={rel} uid={uid} busy={busy} run={run} /></Spot>)}</div></details>}
  </div>;
}

function ClosedBox({ busy, paused, onOpen }: { busy: boolean; paused: boolean; onOpen: () => void }) {
  const [opening, setOpening] = useState(false);
  return <div className="rounded-2xl border bg-card p-5 text-center" data-testid="journey-box">
    <div className={`pick-box gift-rose mx-auto w-36 ${opening ? 'is-opened' : ''}`} aria-hidden>
      <span className="gift-body" /><span className="gift-lid" /><span className="gift-bow">🎀</span>
      {opening && HEARTS.map(h => <span key={h} className="pick-heart" style={{ ['--a' as string]: `${h * 26}deg`, ['--d' as string]: `${(h % 4) * 60}ms` }}>{h % 3 ? '❤' : '✨'}</span>)}
    </div>
    <p className="mt-2 text-sm text-muted-foreground">Uma caixa misteriosa chegou para você.</p>
    <Button className="mt-3" disabled={busy || paused} onClick={() => { setOpening(true); onOpen(); }}>🎁 Revelar minha missão</Button>
  </div>;
}

function Mission({ s, j, rel, uid, busy, run }: { s: PStep; j: PJourney; rel: string; uid: string; busy: boolean; run: (fn: () => Promise<unknown>) => Promise<void> }) {
  const [text, setText] = useState(''); const [files, setFiles] = useState<File[]>([]);
  const doing = s.status === 'REVEALED' || s.status === 'IN_PROGRESS';
  const complete = () => run(async () => {
    if (s.completion_type === 'photo' && !files.length) throw new Error('Envie pelo menos uma foto para concluir.');
    const paths: string[] = [];
    for (const f of files) paths.push((await uploadSubmission(rel, j.id, uid, f)).path);
    await participantAction(s.id, 'complete', { body: text, paths });
    setText(''); setFiles([]);
  });
  const photos = (s.submissions ?? []).filter(b => b.path).map(b => ({ path: b.path as string, type: b.type }));
  return <article className="space-y-3 rounded-2xl border bg-card p-4" data-testid="journey-mission">
    <div><p className="text-xs uppercase tracking-widest text-primary">{s.status === 'COMPLETED' ? 'Missão concluída ✓' : s.status === 'DECLINED' ? 'Missão recusada' : s.status === 'PENDING_APPROVAL' ? 'Aguardando aprovação' : 'Sua missão'}</p>
      <h3 className="text-lg font-semibold">{s.title}</h3><p className="whitespace-pre-line text-sm">{s.instruction}</p></div>
    <MediaGrid items={s.attachments ?? []} />
    {(s.hints ?? []).map((h, i) => h.revealed ? <p key={h.id} className="rounded-lg bg-muted p-2 text-sm" data-testid="journey-hint">💡 {h.body}</p>
      : <Button key={h.id} size="sm" variant="outline" disabled={busy || j.status !== 'active'} onClick={() => run(() => participantAction(s.id, 'hint', { hint: h.id }))}>💡 Revelar dica {i + 1}</Button>)}
    {(s.submissions ?? []).filter(b => b.body).map(b => <p key={b.id} className="rounded-lg bg-muted p-2 text-sm">💬 {b.body}</p>)}
    <MediaGrid items={photos} />
    {s.status === 'PENDING_APPROVAL' && <p className="text-sm" role="status">⏳ Enviado! Aguardando a aprovação do seu amor.</p>}
    {s.status === 'COMPLETED' && s.completion_message && <p className="text-sm font-medium">{s.completion_message}</p>}
    {doing && j.status === 'active' && <div className="space-y-2">
      {s.completion_type === 'text' && <Textarea aria-label="Sua resposta" value={text} maxLength={2000} rows={2} placeholder="Escreva sua resposta" onChange={e => setText(e.target.value)} />}
      {s.completion_type !== 'text' && <FilePick label={s.completion_type === 'photo' ? 'Envie uma ou mais fotos' : 'Quer mandar uma foto? (opcional)'} files={files} onChange={setFiles} />}
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || (s.completion_type === 'text' && !text.trim())} onClick={complete}>Missão cumprida ✓</Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => run(() => participantAction(s.id, 'decline'))}>Prefiro não fazer</Button>
      </div>
    </div>}
  </article>;
}

function Countdown({ to, onDone }: { to: string; onDone: () => void }) {
  const [now, setNow] = useState<number | null>(null);
  const fired = useRef(false);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const c = now === null ? null : countdown(to, now);
  const done = c?.done ?? false;
  useEffect(() => { if (done && !fired.current) { fired.current = true; onDone(); } }, [done, onDone]);
  return <p role="timer" className="text-2xl font-semibold tabular-nums">{c ? (c.done ? 'Chegando…' : c.text) : '…'}</p>;
}

function Revelation({ r, rel, uid }: { r: NonNullable<PJourney['revelation']>; rel: string; uid: string }) {
  const stage = useQuery({ ...stageQuery(rel), enabled: !!rel });
  const p = stage.data?.pending;
  return <div className="mj-reveal rounded-3xl bg-linear-to-br from-amber-500 via-rose-500 to-fuchsia-700 p-6 text-center text-white" data-testid="journey-revelation">
    {HEARTS.map(h => <span key={h} className="pick-heart" aria-hidden style={{ ['--a' as string]: `${h * 26}deg`, ['--d' as string]: `${(h % 4) * 120}ms` }}>{h % 3 ? '❤' : '✨'}</span>)}
    <p className="text-xs tracking-[0.25em] text-white/80">A GRANDE REVELAÇÃO</p>
    <h2 className="mt-2 text-2xl font-bold">{r.title}</h2>
    {r.message && <p className="mt-2 whitespace-pre-line text-sm text-white/90">{r.message}</p>}
    {r.media.length > 0 && <div className="mt-4"><MediaGrid items={r.media} /></div>}
    {p && p.requested_by !== uid && <Link to="/nossa-jornada" className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-rose-700">💍 Confirmar o novo capítulo</Link>}
  </div>;
}
