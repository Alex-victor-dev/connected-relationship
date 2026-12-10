import { useState } from 'react';
import { Button } from '@/components/ui/button';
const COLORS = ['rose', 'violet', 'sky', 'amber', 'emerald', 'fuchsia'] as const;
const HEARTS = Array.from({ length: 14 }, (_, i) => i);
/** Partner side: pick exactly one box. The content is never sent to this screen. */
export function MysteryPick({ count, chosen, busy, onChoose }: { count: number; chosen: number | null; busy: boolean; onChoose: (box: number) => void }) {
  const [sel, setSel] = useState<number | null>(null);
  const done = chosen !== null;
  return <section className="analytics-section space-y-4" data-testid="mystery-pick">
    <div><h2 className="font-semibold">{done ? 'Seu destino foi escolhido! ✨' : 'Escolha um presente 🎁'}</h2>
      <p className="form-note">{done ? 'Seu amor já sabe qual será sua surpresa. ❤️' : 'Você só pode escolher uma caixa, e a escolha é definitiva.'}</p></div>
    <div className="pick-grid">
      {Array.from({ length: count }, (_, i) => i + 1).map(b => {
        const opened = chosen === b; const locked = done && !opened;
        return <button key={b} type="button" disabled={done || busy} aria-pressed={sel === b} aria-label={`Caixa ${b}`}
          onClick={() => setSel(b)} className={`pick-box gift-${COLORS[(b - 1) % COLORS.length]} ${sel === b && !done ? 'is-selected' : ''} ${opened ? 'is-opened' : ''} ${locked ? 'is-locked' : ''}`}
          style={{ animationDelay: `${(b % 5) * .2}s` }}>
          <span className="gift-body" /><span className="gift-lid" /><span className="gift-bow">🎀</span>
          {opened && <><span className="pick-glow" aria-hidden>❤</span><span className="pick-q" aria-hidden>?</span>
            {HEARTS.map(h => <span key={h} className="pick-heart" aria-hidden style={{ ['--a' as string]: `${h * 26}deg`, ['--d' as string]: `${(h % 4) * 60}ms` }}>{h % 3 ? '❤' : '✨'}</span>)}</>}
          <span className="gift-num">{b}</span>
        </button>;
      })}
    </div>
    {!done && <Button disabled={sel === null || busy} onClick={() => sel !== null && onChoose(sel)}>{sel === null ? 'Toque numa caixa' : `Abrir a caixa ${sel}`}</Button>}
  </section>;
}
