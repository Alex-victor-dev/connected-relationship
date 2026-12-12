import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { CARD_DECKS, CHALLENGES, focusArea, pickOther, type Deck } from '@/lib/fun';
import { useRelationship } from '@/components/relationship-context';
import { areaInsight } from '@/lib/body-map';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { aiChallenge } from '@/lib/fun-ai.functions';
import { isVip } from '@/lib/vip';

const DECKS = Object.keys(CARD_DECKS) as Deck[];

export function FunHub() {
  const [deck, setDeck] = useState<Deck>('Romance');
  const [card, setCard] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<string | null>(null);
  const data = useRelationship();
  const focus = focusArea(data.areas.map(a => { const i = areaInsight(data, a.id); return { name: a.name, score: i.average ?? i.mine, regressed: i.regressed }; }));
  const [special, setSpecial] = useState<string | null>(null);
  const vip = isVip(data.relationship);
  const ask = useServerFn(aiChallenge);
  const ai = useMutation({ mutationFn: ask, onSuccess: r => { if (r.text) setSpecial(r.text); } });
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4" data-testid="fun-hub">
      <header className="rounded-3xl bg-linear-to-br from-fuchsia-800 to-pink-500 p-6 text-primary-foreground">
        <p className="text-xs tracking-widest opacity-80">DIVERSÃO A DOIS</p>
        <h1 className="text-2xl font-bold">Sala de jogos do casal 🎲</h1>
        <p className="mt-1 text-sm opacity-90">Brincadeiras, perguntas e desafios para viverem juntos.</p>
      </header>
      <section className="rounded-2xl border-2 border-fuchsia-300 bg-fuchsia-50 p-4 text-foreground" data-testid="fun-focus">
        <h2 className="font-semibold">💖 Missão especial para vocês</h2>
        {focus ? <>
          <p className="mt-1 text-sm text-muted-foreground">Escolhida para nutrir <strong>{focus.name}</strong>, a área que mais pede carinho agora.</p>
          <p className="mt-2 min-h-12 text-lg" data-testid="fun-focus-challenge">{special ?? focus.challenges[0]}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => setSpecial(c => pickOther(focus.challenges, c ?? focus.challenges[0]))} className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">🔄 Outra ideia</button>
            {vip ? <button disabled={ai.isPending} onClick={() => data.relationship && ai.mutate({ data: { relationshipId: data.relationship.id, area: focus.name } })} className="rounded-full bg-fuchsia-700 px-4 py-2 text-sm text-primary-foreground disabled:opacity-60">{ai.isPending ? '✨ Criando…' : '✨ Criar desafio com IA'}</button>
              : <Link to="/vip" className="rounded-full bg-muted px-4 py-2 text-sm">👑 Desafios com IA no Casal VIP</Link>}
            <button onClick={() => { setDeck(focus.deck); setCard(pickOther(CARD_DECKS[focus.deck])); }} className="rounded-full bg-muted px-4 py-2 text-sm">🃏 Carta sobre isso</button>
          </div>
          {(ai.isError || ai.data?.error) && <p className="mt-2 text-sm text-destructive">Não deu para criar o desafio agora. Tentem de novo em instantes.</p>}
        </> : <p className="mt-1 text-sm text-muted-foreground">Avaliem as áreas em <Link to="/avaliacoes" search={{}} className="underline">Nosso Relacionamento</Link> para receber missões feitas sob medida para vocês.</p>}
      </section>
      <section className="grid gap-3 sm:grid-cols-2">
        <Link to="/sugestoes-misteriosas" className="rounded-2xl border bg-card p-4 hover:shadow-md"><div className="text-3xl">🎁</div><h2 className="font-semibold">Presentes Misteriosos</h2><p className="text-sm text-muted-foreground">Escolha uma das caixas e descubra a surpresa.</p></Link>
        <Link to="/surpresas" className="rounded-2xl border bg-card p-4 hover:shadow-md"><div className="text-3xl">🤖</div><h2 className="font-semibold">Robôs da Surpresa</h2><p className="text-sm text-muted-foreground">Troquem presentes e revelem juntos.</p></Link>
      </section>
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">🃏 Cartas de Conexão</h2>
        <div className="mt-2 flex flex-wrap gap-2">{DECKS.map(d => <button key={d} onClick={() => { setDeck(d); setCard(null); }} className={`rounded-full px-3 py-1 text-sm ${d === deck ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>{d}</button>)}</div>
        <button data-testid="fun-card" onClick={() => setCard(c => pickOther(CARD_DECKS[deck], c ?? undefined))} className="mt-3 flex min-h-32 w-full items-center justify-center rounded-2xl bg-linear-to-br from-rose-100 to-fuchsia-100 p-5 text-center text-lg font-medium text-foreground transition-transform active:scale-95">
          {card ?? 'Toque para virar uma carta 💞'}
        </button>
      </section>
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">🎯 Desafio do dia</h2>
        <p className="mt-2 min-h-12 text-lg" data-testid="fun-challenge">{challenge ?? 'Sorteiem um momento a dois para hoje.'}</p>
        <button onClick={() => setChallenge(c => pickOther(CHALLENGES, c ?? undefined))} className="mt-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">🎡 Sortear desafio</button>
      </section>
      <p className="text-center text-sm text-muted-foreground">🚀 Em breve: Destino Secreto e jogos cooperativos.</p>
    </div>
  );
}
