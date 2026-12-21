import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Pause, Play, Send } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Row } from '@/services/relationship';
import { Chip, FilePick, MediaGrid } from './media';
import { delayToIso, OBJECTIVES, organizerOps, STATUS_LABEL, type DelayUnit, type JourneyStatus, type StepStatus } from './rules';
import { VipLock } from './vip-showcase';
import { WhatsAppShare } from './whatsapp-share';
import { addHint, attachSecret, createJourney, journeyAction, organizerQuery, requestStage, saveStep, stageQuery, stepAction, type StepInput } from './services';

type Step = Row<'mystery_journey_steps'>;
const when = (iso: string | null) => iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const RELEASES = [['immediate', '⚡ Agora'], ['manual', '✋ Eu libero'], ['scheduled', '⏰ Programar'], ['after_previous', '🔗 Após a anterior']] as const;
const COMPLETIONS = [['confirm', '✓ Confirmar'], ['photo', '📷 Foto'], ['text', '✍️ Resposta']] as const;

/** Private control room of whoever organizes the experience. Nothing here is ever sent to the participant. */
export function CommandCenter({ canCreate }: { canCreate: boolean }) {
  const data = useRelationship();
  const rel = data.relationship?.id ?? ''; const uid = data.profile.id;
  const qc = useQueryClient();
  const q = useQuery({ ...organizerQuery(rel, uid), enabled: !!rel });
  const [busy, setBusy] = useState(false);
  const [composing, setComposing] = useState<Step | 'new' | null>(null);
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try { await fn(); if (ok) toast.success(ok); return true; } catch (e) { toast.error((e as Error).message); return false; }
    finally { setBusy(false); await qc.invalidateQueries({ queryKey: ['journey-org'] }); }
  };
  if (q.isPending) return <Loading />;
  const d = q.data; const j = d?.journey ?? null;
  const live = j && (j.status === 'active' || j.status === 'paused');
  const overdue = !!d && j?.status === 'paused' && d.steps.some(s => s.status === 'SCHEDULED' && s.scheduled_for && new Date(s.scheduled_for).getTime() <= Date.now());
  return <section className="space-y-4" data-testid="journey-command">
    <div><h2 className="text-lg font-semibold">🎛️ Central de Comando</h2><p className="form-note">Só você vê esta área. Seu amor recebe apenas as caixas que você liberar.</p></div>
    {!live && (canCreate ? <CreateJourney busy={busy} onCreate={(t, o) => run(() => createJourney(rel, t, o), 'Experiência criada. Agora crie a primeira missão.')} /> : <VipLock />)}
    {j && d && <>
      <div className="rounded-2xl border bg-card p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0"><p className="text-xs uppercase tracking-widest text-muted-foreground">Objetivo secreto</p>
            <h3 className="truncate text-lg font-semibold">🤫 {j.title_secret}</h3>
            <p className="form-note">{OBJECTIVES.find(o => o.key === j.objective_type)?.label}</p></div>
          <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs" data-testid="journey-status">{{ active: 'Ativa', paused: 'Pausada', completed: 'Concluída', cancelled: 'Cancelada' }[j.status as JourneyStatus]}</span>
        </div>
        {live && <div className="mt-3 flex flex-wrap gap-2">
          {j.status === 'active' && <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => journeyAction(j.id, 'pause'))}><Pause />Pausar</Button>}
          {j.status === 'paused' && !overdue && <Button size="sm" disabled={busy} onClick={() => run(() => journeyAction(j.id, 'resume'))}><Play />Retomar</Button>}
          {j.status === 'paused' && overdue && <>
            <Button size="sm" disabled={busy} onClick={() => run(() => journeyAction(j.id, 'resume', { releaseOverdue: true }))}><Play />Retomar e liberar as atrasadas</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => journeyAction(j.id, 'resume'))}>Retomar e segurar as atrasadas</Button></>}
          <Confirm label="Finalizar" question="Finalizar a experiência? Missões ainda fechadas serão canceladas." disabled={busy} onYes={() => run(() => journeyAction(j.id, 'finish'), 'Experiência finalizada.')} />
          {!j.revealed_at && <Confirm label="Cancelar tudo" question="Cancelar a experiência? Ela some para o seu amor." disabled={busy} onYes={() => run(() => journeyAction(j.id, 'cancel'), 'Experiência cancelada.')} />}
        </div>}
        {j.status === 'paused' && <p className="form-note mt-2">Pausada: nenhuma missão é liberada, nem as programadas.</p>}
      </div>
      {live && (composing
        ? <StepComposer key={composing === 'new' ? 'new' : composing.id} initial={composing === 'new' ? null : composing} hints={composing === 'new' ? [] : d.hints.filter(h => h.step_id === composing.id).map(h => h.body)} busy={busy}
            onCancel={() => setComposing(null)}
            onSave={async (input, files) => { const ok = await run(async () => { const id = await saveStep(j.id, composing === 'new' ? null : composing.id, input); if (files.length) await attachSecret(rel, j.id, id, files); }, input.send ? 'Missão salva.' : 'Rascunho salvo.'); if (ok) setComposing(null); }} />
        : <Button onClick={() => setComposing('new')} data-testid="journey-new-step"><Send />Nova missão</Button>)}
      <ol className="space-y-3" aria-label="Missões">
        {d.steps.map((s, i) => <StepCard key={s.id} n={i + 1} step={s} journey={j.status as JourneyStatus} busy={busy}
          hints={d.hints.filter(h => h.step_id === s.id)} files={d.attachments.filter(a => a.step_id === s.id)} subs={d.submissions.filter(b => b.step_id === s.id)}
          onOp={(op, at) => run(() => stepAction(s.id, op, at))} onHint={b => run(() => addHint(s.id, b), 'Dica adicionada.')} onEdit={() => setComposing(s)} />)}
        {d.steps.length === 0 && <li className="form-note">Nenhuma missão ainda. Crie a primeira e envie quando quiser.</li>}
      </ol>
      <RevealPanel key={j.id} journey={j} files={d.attachments.filter(a => !a.step_id)} rel={rel} busy={busy} run={run} />
    </>}
  </section>;
}

function Confirm({ label, question, disabled, onYes }: { label: string; question: string; disabled: boolean; onYes: () => void }) {
  const [open, setOpen] = useState(false);
  if (!open) return <Button size="sm" variant="outline" disabled={disabled} onClick={() => setOpen(true)}>{label}</Button>;
  return <span className="flex w-full flex-wrap items-center gap-2 rounded-lg bg-muted p-2 text-sm">{question}
    <Button size="sm" variant="destructive" disabled={disabled} onClick={() => { setOpen(false); onYes(); }}>Sim</Button>
    <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Não</Button></span>;
}

function CreateJourney({ busy, onCreate }: { busy: boolean; onCreate: (title: string, objective: string) => void }) {
  const [title, setTitle] = useState(''); const [obj, setObj] = useState<string>('custom');
  return <form className="space-y-3 rounded-2xl border bg-card p-4" data-testid="journey-create" onSubmit={e => { e.preventDefault(); onCreate(title, obj); }}>
    <h3 className="font-semibold">Criar experiência secreta</h3>
    <label className="block text-sm"><span className="mb-1 block font-medium">Nome secreto (só você vê)</span>
      <Input value={title} maxLength={120} placeholder="Ex.: O grande pedido" onChange={e => setTitle(e.target.value)} /></label>
    <div><p className="mb-1 text-sm font-medium">Objetivo (fica em segredo)</p>
      <div className="flex flex-wrap gap-2">{OBJECTIVES.map(o => <Chip key={o.key} active={obj === o.key} onClick={() => setObj(o.key)}>{o.label}</Chip>)}</div></div>
    <p className="form-note">Não precisa de data nem de roteiro: comece com uma missão e crie as outras quando quiser.</p>
    <Button type="submit" disabled={busy || title.trim().length < 2}>Criar experiência</Button>
  </form>;
}

function StepComposer({ initial, hints, busy, onSave, onCancel }: { initial: Step | null; hints: string[]; busy: boolean; onSave: (i: StepInput, files: File[]) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? ''); const [instruction, setInstruction] = useState(initial?.instruction ?? '');
  const [hintText, setHintText] = useState(hints.join('\n'));
  const [ctype, setCtype] = useState<StepInput['completion_type']>((initial?.completion_type as StepInput['completion_type']) ?? 'confirm');
  const [approval, setApproval] = useState(initial?.requires_approval ?? false);
  const [rtype, setRtype] = useState<StepInput['release_type']>((initial?.release_type as StepInput['release_type']) ?? 'immediate');
  const [mode, setMode] = useState<'in' | 'at'>('in'); const [amount, setAmount] = useState('2'); const [unit, setUnit] = useState<DelayUnit>('d'); const [at, setAt] = useState('');
  const [count, setCount] = useState(initial?.show_countdown ?? true); const [done, setDone] = useState(initial?.completion_message ?? ''); const [files, setFiles] = useState<File[]>([]);
  const submit = (send: boolean) => {
    const scheduled = rtype !== 'scheduled' ? null : mode === 'in' ? delayToIso(Number(amount), unit, Date.now()) : at ? new Date(at).toISOString() : null;
    if (rtype === 'scheduled' && !scheduled) { toast.error('Escolha quando a missão será liberada.'); return; }
    onSave({ title, instruction, completion_type: ctype, requires_approval: approval, release_type: rtype, scheduled_for: scheduled, show_countdown: count, completion_message: done, hints: hintText.split('\n'), send }, files);
  };
  return <form className="space-y-3 rounded-2xl border bg-card p-4" data-testid="journey-composer" onSubmit={e => { e.preventDefault(); submit(true); }}>
    <h3 className="font-semibold">{initial ? 'Editar missão' : 'Nova missão'}</h3>
    <label className="block text-sm"><span className="mb-1 block font-medium">Título</span><Input value={title} maxLength={120} onChange={e => setTitle(e.target.value)} placeholder="Ex.: Suas malas" /></label>
    <label className="block text-sm"><span className="mb-1 block font-medium">Instrução</span><Textarea value={instruction} maxLength={2000} rows={3} onChange={e => setInstruction(e.target.value)} placeholder="O que seu amor deve fazer" /></label>
    <label className="block text-sm"><span className="mb-1 block font-medium">Dicas (opcional, uma por linha)</span><Textarea value={hintText} rows={2} onChange={e => setHintText(e.target.value)} placeholder="Cada dica é revelada separadamente" /></label>
    <div><p className="mb-1 text-sm font-medium">Como concluir</p><div className="flex flex-wrap gap-2">{COMPLETIONS.map(([k, l]) => <Chip key={k} active={ctype === k} onClick={() => setCtype(k)}>{l}</Chip>)}</div>
      <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={approval} onChange={e => setApproval(e.target.checked)} />Só conclui depois que eu aprovar</label></div>
    <div><p className="mb-1 text-sm font-medium">Quando liberar</p><div className="flex flex-wrap gap-2">{RELEASES.map(([k, l]) => <Chip key={k} active={rtype === k} onClick={() => setRtype(k)}>{l}</Chip>)}</div></div>
    {rtype === 'scheduled' && <div className="space-y-2 rounded-lg bg-muted p-3">
      <div className="flex gap-2"><Chip active={mode === 'in'} onClick={() => setMode('in')}>Daqui a…</Chip><Chip active={mode === 'at'} onClick={() => setMode('at')}>Data e hora</Chip></div>
      {mode === 'in' ? <div className="flex gap-2"><Input aria-label="Quantidade" type="number" min={1} value={amount} onChange={e => setAmount(e.target.value)} className="w-24" />
        {(['min', 'h', 'd'] as const).map(u => <Chip key={u} active={unit === u} onClick={() => setUnit(u)}>{{ min: 'minutos', h: 'horas', d: 'dias' }[u]}</Chip>)}</div>
        : <Input aria-label="Data e hora" type="datetime-local" value={at} onChange={e => setAt(e.target.value)} />}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={count} onChange={e => setCount(e.target.checked)} />Mostrar contagem regressiva para o meu amor</label>
    </div>}
    <label className="block text-sm"><span className="mb-1 block font-medium">Mensagem ao concluir (opcional)</span><Input value={done} maxLength={1000} onChange={e => setDone(e.target.value)} /></label>
    <FilePick label="Fotos ou vídeos da missão (opcional)" files={files} onChange={setFiles} />
    <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy || !title.trim() || !instruction.trim()}><Send />{rtype === 'immediate' ? 'Enviar agora' : 'Salvar missão'}</Button>
      <Button type="button" variant="outline" disabled={busy || !title.trim() || !instruction.trim()} onClick={() => submit(false)}>Salvar rascunho</Button>
      <Button type="button" variant="ghost" onClick={onCancel}>Fechar</Button></div>
  </form>;
}

function StepCard({ n, step: s, journey, busy, hints, files, subs, onOp, onHint, onEdit }: { n: number; step: Step; journey: JourneyStatus; busy: boolean; hints: Row<'mystery_journey_step_hints'>[]; files: Row<'mystery_journey_step_attachments'>[]; subs: Row<'mystery_journey_step_submissions'>[]; onOp: (op: string, at?: string) => void; onHint: (body: string) => void; onEdit: () => void }) {
  const ops = organizerOps(s.status as StepStatus, journey);
  const [hint, setHint] = useState(''); const [at, setAt] = useState('');
  const photos = subs.filter(b => b.path).map(b => ({ path: b.path as string, type: b.media_type as 'photo' | 'video' }));
  return <li className="rounded-2xl border bg-card p-4" data-testid="journey-step">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
      <div className="min-w-0"><h4 className="truncate font-semibold">{n}. {s.title}</h4><p className="text-sm text-muted-foreground">{s.instruction}</p></div>
      <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs">{STATUS_LABEL[s.status as StepStatus]}</span>
    </div>
    <p className="form-note mt-1">
      {s.status === 'SCHEDULED' && `Programada para ${when(s.scheduled_for)}${s.show_countdown ? ' · com contagem regressiva' : ' · sem aviso'}`}
      {s.released_at && ` Liberada ${when(s.released_at)}.`}{s.revealed_at && ` Aberta ${when(s.revealed_at)}.`}{s.completed_at && ` Concluída ${when(s.completed_at)}.`}
      {s.status === 'DECLINED' && s.decline_note && ` Motivo: ${s.decline_note}`}
    </p>
    {hints.length > 0 && <ul className="mt-2 space-y-1 text-sm">{hints.map(h => <li key={h.id}>💡 {h.body} <span className="form-note">{h.revealed_at ? `· revelada ${when(h.revealed_at)}` : '· fechada'}</span></li>)}</ul>}
    {files.length > 0 && <div className="mt-2"><MediaGrid items={files.map(f => ({ path: f.path, type: f.media_type as 'photo' | 'video' }))} /></div>}
    {subs.filter(b => b.body).map(b => <p key={b.id} className="mt-2 rounded-lg bg-muted p-2 text-sm">💬 {b.body}</p>)}
    {photos.length > 0 && <div className="mt-2"><MediaGrid items={photos} /></div>}
    {ops.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
      {ops.includes('release') && <Button size="sm" disabled={busy} onClick={() => onOp('release')}>⚡ Liberar agora</Button>}
      {ops.includes('approve') && <Button size="sm" disabled={busy} onClick={() => onOp('approve')}>✓ Aprovar</Button>}
      {ops.includes('reject') && <Button size="sm" variant="outline" disabled={busy} onClick={() => onOp('reject')}>Pedir de novo</Button>}
      {ops.includes('reopen') && <Button size="sm" variant="outline" disabled={busy} onClick={() => onOp('reopen')}>Reabrir</Button>}
      {ops.includes('edit') && <Button size="sm" variant="outline" disabled={busy} onClick={onEdit}>Editar</Button>}
      {ops.includes('defer') && <Button size="sm" variant="outline" disabled={busy} onClick={() => onOp('defer')}>Adiar</Button>}
      {ops.includes('up') && <Button size="icon" variant="ghost" aria-label="Subir missão" disabled={busy} onClick={() => onOp('up')}><ArrowUp /></Button>}
      {ops.includes('down') && <Button size="icon" variant="ghost" aria-label="Descer missão" disabled={busy} onClick={() => onOp('down')}><ArrowDown /></Button>}
      {ops.includes('cancel') && <Button size="sm" variant="ghost" disabled={busy} onClick={() => onOp('cancel')}>Cancelar missão</Button>}
    </div>}
    {(journey === 'active' || journey === 'paused') && ['AVAILABLE', 'REVEALED', 'IN_PROGRESS'].includes(s.status) && <div className="mt-3"><WhatsAppShare kind="step" id={s.id} /></div>}
    {ops.includes('schedule') && <div className="mt-2 flex gap-2"><Input aria-label="Nova data e hora" type="datetime-local" value={at} onChange={e => setAt(e.target.value)} />
      <Button size="sm" variant="outline" disabled={busy || !at} onClick={() => { onOp('schedule', new Date(at).toISOString()); setAt(''); }}>Programar</Button></div>}
    {ops.includes('hint') && <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); if (hint.trim()) { onHint(hint); setHint(''); } }}>
      <Input aria-label="Nova dica" value={hint} maxLength={500} placeholder="Enviar mais uma dica" onChange={e => setHint(e.target.value)} />
      <Button size="sm" type="submit" variant="outline" disabled={busy || !hint.trim()}>💡 Dica</Button></form>}
  </li>;
}

function RevealPanel({ journey: j, files, rel, busy, run }: { journey: Row<'mystery_journeys'>; files: Row<'mystery_journey_step_attachments'>[]; rel: string; busy: boolean; run: (fn: () => Promise<unknown>, ok?: string) => Promise<boolean> }) {
  const [title, setTitle] = useState(j.celebration_title); const [msg, setMsg] = useState(j.celebration_message); const [picked, setPicked] = useState<File[]>([]);
  const [date, setDate] = useState('');
  const stage = useQuery({ ...stageQuery(rel), enabled: !!j.revealed_at });
  const upload = () => run(async () => { await attachSecret(rel, j.id, null, picked); setPicked([]); }, 'Arquivos guardados para a revelação.');
  return <div className="space-y-3 rounded-2xl border border-amber-500/50 bg-card p-4" data-testid="journey-reveal-panel">
    <h3 className="font-semibold">✨ Grande Revelação</h3>
    {j.revealed_at ? <>
      <p className="text-sm">Liberada em {when(j.revealed_at)}: <strong>{j.celebration_title}</strong></p>
      <WhatsAppShare kind="reveal" id={j.id} />
      {j.objective_type === 'engagement' && stage.data?.stage === 'namorados' && (stage.data.pending
        ? <p className="form-note">Pedido de registro do noivado enviado. Falta a confirmação do seu amor em <Link to="/nossa-jornada" className="underline">Nossa Jornada</Link>.</p>
        : <form className="space-y-2 rounded-lg bg-muted p-3" onSubmit={e => { e.preventDefault(); void run(() => requestStage(rel, 'noivos', date, j.id), 'Pedido enviado. Falta a confirmação do seu amor.'); }}>
            <p className="text-sm font-medium">💍 Registrar o noivado em Nossa Jornada</p>
            <Input aria-label="Data do pedido" type="date" value={date} onChange={e => setDate(e.target.value)} />
            <Button type="submit" size="sm" disabled={busy || !date}>Pedir confirmação do meu amor</Button></form>)}
      {stage.data?.stage === 'noivos' && j.objective_type === 'engagement' && <p className="form-note">Vocês já estão registrados como noivos. 💍</p>}
    </> : <>
      <p className="form-note">O objetivo só aparece para o seu amor quando você tocar em liberar. Nada é revelado sozinho.</p>
      <label className="block text-sm"><span className="mb-1 block font-medium">Título da revelação</span><Input value={title} maxLength={140} placeholder="Ex.: Agora somos noivos!" onChange={e => setTitle(e.target.value)} /></label>
      <label className="block text-sm"><span className="mb-1 block font-medium">Mensagem</span><Textarea value={msg} maxLength={4000} rows={3} onChange={e => setMsg(e.target.value)} /></label>
      {files.length > 0 && <MediaGrid items={files.map(f => ({ path: f.path, type: f.media_type as 'photo' | 'video' }))} />}
      <FilePick label="Fotos e vídeos da revelação (opcional)" files={picked} onChange={setPicked} />
      <div className="flex flex-wrap gap-2">
        {picked.length > 0 && <Button size="sm" variant="outline" disabled={busy} onClick={upload}>Guardar arquivos</Button>}
        <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => journeyAction(j.id, 'save_reveal', { title, message: msg }), 'Revelação guardada em segredo.')}>Guardar texto</Button>
        <Confirm label="💍 Liberar a Grande Revelação" question="Liberar agora? Seu amor verá a revelação na hora e isso não pode ser desfeito." disabled={busy || !title.trim()}
          onYes={() => run(() => journeyAction(j.id, 'reveal', { title, message: msg }), 'Grande Revelação liberada! ✨')} />
      </div>
    </>}
  </div>;
}
