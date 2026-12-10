import { useEffect, useRef, useState } from 'react';
import { PackageCheck, Send, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { canSendBoxes, shuffleBoxes } from '@/lib/mystery';
const COLORS = ['rose', 'violet', 'sky', 'amber', 'emerald', 'fuchsia'] as const;
type Item = { id: string; name: string };
/** Oficina: pack each suggestion into its own box, shuffle, then send. Only the organizer sees this. */
export function GiftWorkshop({ items, busy, onSend }: { items: Item[]; busy: boolean; onSend: (order: string[]) => void }) {
  const [order, setOrder] = useState(() => items.map(i => i.id));
  const [packed, setPacked] = useState<Set<string>>(new Set());
  const [shuffling, setShuffling] = useState(false);
  const [peek, setPeek] = useState(true);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const name = (id: string) => items.find(i => i.id === id)?.name ?? '';
  const pack = (id: string) => setPacked(p => new Set(p).add(id));
  function packAll() { order.forEach((id, i) => timers.current.push(window.setTimeout(() => pack(id), reduced ? 0 : i * 180))); }
  function shuffle() {
    setShuffling(true); setPeek(false);
    const rounds = reduced ? 1 : 5;
    for (let r = 0; r < rounds; r++) timers.current.push(window.setTimeout(() => setOrder(o => shuffleBoxes(o)), r * 380));
    timers.current.push(window.setTimeout(() => setShuffling(false), rounds * 380 + 200));
  }
  const all = packed.size === items.length;
  const cols = 3; const rows = Math.ceil(items.length / cols);
  return <section className="analytics-section space-y-4" data-testid="gift-workshop">
    <div><h2 className="font-semibold">Oficina de Presentes 🎀</h2>
      <p className="form-note">{all ? 'Tudo embrulhado! Embaralhe quantas vezes quiser antes de enviar.' : `Toque numa caixa para embrulhar a sugestão. ${packed.size} de ${items.length} prontas.`}</p></div>
    <div className="workshop-stage" style={{ height: `${rows * 9.5}rem` }}>
      {items.map((it, k) => {
        const pos = order.indexOf(it.id); const done = packed.has(it.id);
        return <button key={it.id} type="button" disabled={done || shuffling} onClick={() => pack(it.id)}
          aria-label={done ? `Caixa ${pos + 1} embrulhada` : `Embrulhar ${it.name}`}
          className={`gift-box gift-${COLORS[k % COLORS.length]} ${done ? 'is-packed' : ''} ${shuffling ? 'is-shuffling' : ''}`}
          style={{ transform: `translate(${(pos % cols) * 100}%, ${Math.floor(pos / cols) * 9.5}rem)` }}>
          <span className="gift-note">{it.name}</span>
          <span className="gift-body" /><span className="gift-lid" /><span className="gift-bow">🎀</span>
          <span className="gift-num">{pos + 1}</span>
          {done && peek && <span className="gift-peek">{name(it.id)}</span>}
        </button>;
      })}
    </div>
    <div className="flex flex-wrap gap-2">
      {!all && <Button variant="outline" disabled={shuffling} onClick={packAll}><PackageCheck />Empacotar tudo</Button>}
      {all && <Button variant="outline" disabled={shuffling || busy} onClick={shuffle}><Shuffle />Embaralhar presentes</Button>}
      {all && !shuffling && <Button variant="ghost" size="sm" aria-pressed={peek} onClick={() => setPeek(p => !p)}>{peek ? 'Esconder conteúdo' : 'Ver conteúdo (só você)'}</Button>}
      {all && <Button disabled={shuffling || busy || !canSendBoxes(order, packed, items.length)} onClick={() => onSend(order)}><Send />Enviar presentes para meu amor</Button>}
    </div>
  </section>;
}
