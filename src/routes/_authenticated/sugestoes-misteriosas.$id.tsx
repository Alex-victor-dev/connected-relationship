import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, Check, Pencil, Plus, Send, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useRelationship } from '@/components/relationship-context';
import { Empty, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { pageHead } from '@/lib/meta';
import { MysteryPick } from '@/components/mystery-pick';
import { GiftWorkshop } from '@/components/gift-workshop';
import { MYSTERY_STATUS, canAddSuggestion, canSubmitSuggestions, sameSuggestion } from '@/lib/mystery';
import { addSuggestion, deleteSuggestion, editSuggestion, mysteryAction, chooseMysteryBox, mysteryBoxesQuery, mysteryResult, mysteryGameQuery, mysterySuggestionsQuery, sendMysteryBoxes } from '@/services/mystery';
export const Route = createFileRoute('/_authenticated/sugestoes-misteriosas/$id')({ head: () => pageHead('Presente Misterioso', 'Sugestões e caixas-surpresa do casal.'), component: MysteryGame });
function MysteryGame() {
  const { id } = Route.useParams();
  const uid = useRelationship().profile.id;
  const qc = useQueryClient();
  const game = useQuery(mysteryGameQuery(id));
  const g = game.data;
  const partner = g?.partner_id === uid;
  const list = useQuery({ ...mysterySuggestionsQuery(id), enabled: !!g && (partner || g.status !== 'awaiting_suggestions') });
  const boxes = useQuery({ ...mysteryBoxesQuery(id), enabled: !!g && !partner && !['awaiting_suggestions', 'preparing'].includes(g.status) });
  const [name, setName] = useState(''); const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  if (game.isPending) return <Loading />;
  if (!g) return <Empty title="Brincadeira não encontrada" description="Ela pode ter sido removida."><Button asChild><Link to="/sugestoes-misteriosas">Voltar</Link></Button></Empty>;
  const items = list.data ?? [];
  const writing = partner && g.status === 'awaiting_suggestions';
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['mystery-suggestions', id] }), qc.invalidateQueries({ queryKey: ['mystery-game', id] }), qc.invalidateQueries({ queryKey: ['mystery-games'] })]);
  async function run(fn: () => Promise<void>) { setBusy(true); try { await fn(); await refresh(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } }
  const names = items.map(s => s.name); const dup = !!name.trim() && names.some(n => sameSuggestion(n, name));
  const add = () => canAddSuggestion(items.length, g.target, name, names) && run(async () => { await addSuggestion(id, uid, name); setName(''); });
  const pct = Math.round((items.length / g.target) * 100);
  return <div className="space-y-6">
    <Link to="/sugestoes-misteriosas" className="form-note inline-flex items-center gap-1"><ArrowLeft size={14} />Presentes Misteriosos</Link>
    <section className="analytics-section mystery-hero">
      <p className="text-xs uppercase tracking-widest text-primary">{MYSTERY_STATUS[g.status]}</p>
      <h1 className="text-2xl font-semibold">{g.emoji} {g.question}</h1>
      <p className="text-sm text-muted-foreground">{partner ? `Seu amor pediu ${g.target} sugestões. Uma de cada vez!` : `Você pediu ${g.target} sugestões ao seu amor.`}</p>
    </section>
    {writing && <section className="analytics-section space-y-4">
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); void add(); }}>
        <Input aria-label="Nova sugestão" autoFocus maxLength={80} placeholder="Ex.: Pizza" value={name} disabled={items.length >= g.target} onChange={e => setName(e.target.value)} />
        <Button type="submit" disabled={busy || !canAddSuggestion(items.length, g.target, name, names)}><Plus />Adicionar</Button>
      </form>
      {dup && <p className="form-note text-destructive">Essa sugestão já foi adicionada.</p>}
      <div><div className="mystery-progress" role="progressbar" aria-valuenow={items.length} aria-valuemin={0} aria-valuemax={g.target}><span style={{ width: `${pct}%` }} /></div>
        <p className="form-note mt-1" data-testid="mystery-count">{items.length} de {g.target} sugestões adicionadas.</p></div>
      <ul className="space-y-2">{items.map((s, i) => <li key={s.id} className="mystery-item">
        <span className="mystery-num">{i + 1}</span>
        {editing?.id === s.id
          ? <><Input aria-label="Editar sugestão" maxLength={80} value={editing.name} onChange={e => setEditing({ id: s.id, name: e.target.value })} />
            <Button size="icon" variant="ghost" aria-label="Salvar sugestão" disabled={busy || !editing.name.trim()} onClick={() => void run(async () => { await editSuggestion(s.id, editing.name); setEditing(null); })}><Check /></Button>
            <Button size="icon" variant="ghost" aria-label="Cancelar edição" onClick={() => setEditing(null)}><X /></Button></>
          : <><strong className="min-w-0 flex-1 truncate">{s.name}</strong>
            <Button size="icon" variant="ghost" aria-label={`Editar ${s.name}`} onClick={() => setEditing({ id: s.id, name: s.name })}><Pencil /></Button>
            <Button size="icon" variant="ghost" aria-label={`Excluir ${s.name}`} disabled={busy} onClick={() => void run(() => deleteSuggestion(s.id))}><Trash2 /></Button></>}
      </li>)}</ul>
      <Button disabled={busy || !canSubmitSuggestions(items.length, g.target)} onClick={() => void run(() => mysteryAction(id, 'submit'))}><Send />Enviar sugestões</Button>
    </section>}
    {!partner && g.status === 'awaiting_suggestions' && <section className="analytics-section"><p className="text-sm">⏳ Esperando seu amor mandar as sugestões. Você vai receber um aviso.</p></section>}
    {g.status === 'preparing' && <section className="analytics-section space-y-2">
      {partner ? <p className="text-sm">🎁 Sugestões enviadas! Seu amor está preparando os presentes.</p>
        : <><p className="text-sm">🎉 Chegaram {items.length} sugestões! Embrulhe cada uma numa caixa.</p>
          {items.length === g.target && <GiftWorkshop items={items} busy={busy} onSend={order => void run(() => sendMysteryBoxes(id, order))} />}</>}
    </section>}
    {g.status === 'awaiting_choice' && <section className="analytics-section space-y-2">
      {partner ? <MysteryPick count={g.target} chosen={g.chosen_box} busy={busy} onChoose={b => void run(() => chooseMysteryBox(id, b))} />
        : <><p className="text-sm">💌 Presentes enviados! Agora é com seu amor escolher uma caixa.</p>
          <ul className="space-y-1">{(boxes.data ?? []).map(b => <li key={b.box} className="form-note">Caixa {b.box}: {items.find(s => s.id === b.suggestion_id)?.name}</li>)}</ul></>}
    </section>}
    {['chosen', 'done'].includes(g.status) && (partner
      ? (g.revealed_name
        ? <section className="analytics-section mystery-reveal"><p className="form-note">Sua caixa {g.chosen_box} tinha…</p><p className="text-2xl font-semibold">🎉 {g.revealed_name}</p></section>
        : <MysteryPick count={g.target} chosen={g.chosen_box} busy onChoose={() => undefined} />)
      : <section className="analytics-section space-y-3"><p className="text-sm">💘 Seu amor escolheu a caixa número {g.chosen_box}.</p>
        <p className="text-lg font-semibold">Resultado secreto: {items.find(s => s.id === boxes.data?.find(b => b.box === g.chosen_box)?.suggestion_id)?.name ?? '...'}</p>
        <p className="form-note">{g.revealed_name ? 'Você já revelou a surpresa para seu amor.' : 'Só você sabe. Guarde o segredo até a surpresa acontecer, ou revele pelo app.'}</p>
        <div className="flex flex-wrap gap-2">
          {!g.revealed_name && <Button variant="outline" disabled={busy} onClick={() => void run(() => mysteryResult(id, 'reveal'))}>🎉 Revelar surpresa</Button>}
          {g.status === 'chosen' && <Button disabled={busy} onClick={() => void run(() => mysteryResult(id, 'done'))}>❤️ Marcar como realizada</Button>}
        </div></section>)}
    {g.status === 'done' && <p className="form-note">✅ Surpresa realizada. Que memória boa!</p>}
    {g.status === 'cancelled' && <p className="form-note">Esta brincadeira foi cancelada.</p>}
    {!['done', 'cancelled'].includes(g.status) && <Button variant="ghost" disabled={busy} onClick={() => void run(() => mysteryAction(id, 'cancel'))}>Cancelar brincadeira</Button>}
  </div>;
}
