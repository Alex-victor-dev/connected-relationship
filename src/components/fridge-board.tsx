import { useState } from 'react';
import { LoaderCircle, Pin, X } from 'lucide-react';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MAGNETS, NOTE_COLORS, NOTE_MAX, magnet, noteColor, noteTilt, validNote } from '@/lib/fridge';
import { fridgeNotesQuery, postFridgeNote, removeFridgeNote } from '@/services/surprises';

/** Couple fridge: sticky notes held by magnets, shared only between the two members. */
export function FridgeBoard({ rel, uid, myName, partnerName }: { rel: string; uid: string; myName: string; partnerName: string }) {
  const qc = useQueryClient();
  const notes = useQuery(fridgeNotesQuery(rel));
  const [body, setBody] = useState('');
  const [color, setColor] = useState<string>('yellow');
  const [mag, setMag] = useState<string>('heart');
  const [busy, setBusy] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['couple-fridge', rel] });

  async function post() {
    if (!validNote(body)) return;
    setBusy('post');
    try { await postFridgeNote(rel, uid, { body, color, magnet: mag }); setBody(''); await refresh(); toast.success('Recado colado na geladeira 🧲'); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  }
  async function remove(id: string) {
    setBusy(id);
    try { await removeFridgeNote(id); await refresh(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  }

  const list = notes.data ?? [];
  return <div className="fridge-layout">
    <div className="fridge-door" aria-label="Porta da geladeira">
      <div className="fridge-handle" aria-hidden />
      {notes.isPending ? <p className="fridge-empty"><LoaderCircle className="animate-spin" /></p>
        : list.length === 0 ? <p className="fridge-empty">A geladeira ainda está vazia. Cole o primeiro recado para {partnerName} 💌</p>
        : <ul className="fridge-notes">
          {list.map(n => { const c = noteColor(n.color); const m = magnet(n.magnet); const mine = n.author_id === uid; return (
            <li key={n.id} className="fridge-note" style={{ background: c.bg, color: c.ink, transform: `rotate(${noteTilt(n.id)}deg)` }}>
              <span className="fridge-magnet" aria-label={`Ímã ${m.label}`}>{m.emoji}</span>
              <p>{n.body}</p>
              <footer><span>— {mine ? myName : partnerName} · {new Date(n.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
                <button type="button" aria-label="Retirar recado" disabled={busy !== null} onClick={() => void remove(n.id)}>{busy === n.id ? <LoaderCircle size={12} className="animate-spin" /> : <X size={12} />}</button>
              </footer>
            </li>); })}
        </ul>}
    </div>
    <form className="room-panel fridge-form" onSubmit={e => { e.preventDefault(); void post(); }}>
      <h2>Novo recado</h2>
      <p className="form-note">Fica preso na geladeira até um de vocês retirar.</p>
      <Textarea aria-label="Texto do recado" maxLength={NOTE_MAX} rows={3} placeholder="Comprei aquele chocolate pra você 💕" value={body} onChange={e => setBody(e.target.value)} />
      <p className="form-note text-right">{body.trim().length}/{NOTE_MAX}</p>
      <div className="fridge-pick" role="radiogroup" aria-label="Cor do post-it">
        {NOTE_COLORS.map(c => <button key={c.key} type="button" role="radio" aria-checked={color === c.key} aria-label={c.label} className="fridge-swatch" style={{ background: c.bg }} onClick={() => setColor(c.key)} />)}
      </div>
      <div className="fridge-pick" role="radiogroup" aria-label="Ímã">
        {MAGNETS.map(m => <button key={m.key} type="button" role="radio" aria-checked={mag === m.key} aria-label={m.label} className="fridge-mag" onClick={() => setMag(m.key)}>{m.emoji}</button>)}
      </div>
      <Button type="submit" className="w-full" disabled={busy !== null || !validNote(body)}>{busy === 'post' ? <LoaderCircle className="animate-spin" /> : <Pin />}Colar na geladeira</Button>
    </form>
  </div>;
}
