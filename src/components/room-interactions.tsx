import { useEffect, useState } from 'react';
import { Heart, LoaderCircle, MessageCircle, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getRoomSpot, INVITE_TEXT, QUICK_PHRASES, SPOON, TOUCHES, type RoomEvent, type RoomSpot } from '@/lib/room';

/** Talk, invite and affection controls; every action is persisted as a couple room event. */
export function RoomInteractions({ mySpot, partnerName, myName, invite, sentInvite, canSpoon = false, spooning = false, canMovie = false, movie, onMovie, onSay, onInvite, onTouch, onRespond }: {
  mySpot: RoomSpot;
  partnerName: string;
  myName: string;
  invite?: RoomEvent;
  sentInvite?: RoomEvent;
  canSpoon?: boolean;
  spooning?: boolean;
  canMovie?: boolean;
  movie?: { title: string; playAt: number };
  onMovie: (title: string) => Promise<void>;
  onSay: (text: string) => Promise<void>;
  onInvite: () => Promise<void>;
  onTouch: (key: string) => Promise<void>;
  onRespond: (id: string, accept: boolean) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try { await fn(); } finally { setBusy(null); }
  }
  const [title, setTitle] = useState('');
  const [now, setNow] = useState(Date.now());
  const counting = !!movie && now < movie.playAt + 8000;
  useEffect(() => {
    if (!movie) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [movie?.playAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = movie ? Math.ceil((movie.playAt - now) / 1000) : 0;
  const inviteSpot = invite?.spot ? getRoomSpot(invite.spot) : null;
  void myName;

  return <>
    {invite && inviteSpot && <section className="room-panel room-invite" aria-live="polite">
      <p className="eyebrow">CONVITE CARINHOSO 💌</p>
      <p><strong>{partnerName}</strong> está em <strong>{inviteSpot.label.toLowerCase()}</strong> e te chamou: {INVITE_TEXT[inviteSpot.key].ask.replace('Chamar para', 'vem')}!</p>
      <div className="room-invite-actions">
        <Button disabled={busy !== null} onClick={() => void run('accept', () => onRespond(invite.id, true))}>{busy === 'accept' ? <LoaderCircle className="animate-spin" /> : <Heart />}Ir juntinho</Button>
        <Button variant="outline" disabled={busy !== null} onClick={() => void run('decline', () => onRespond(invite.id, false))}>Agora não</Button>
      </div>
    </section>}

    {(canMovie || movie) && <section className="room-panel room-movie" aria-live="polite">
      <p className="eyebrow">🎬 SESSÃO CINEMA</p>
      {movie ? <>
        <p>{movie.title ? <>Filme: <strong>{movie.title}</strong></> : 'Filme a dois no sofá'}</p>
        {counting && left > 0 ? <p className="room-countdown">{left}</p> : counting ? <p className="room-countdown play">DÊ O PLAY! ▶️</p> : <p className="form-note">Bom filme! Para outra contagem, toquem de novo.</p>}
        <p className="form-note">Deixem o filme aberto na Netflix (ou outro app) pausado no início e apertem play juntos quando aparecer “Dê o play”.</p>
        {!counting && <Button className="w-full mt-2" variant="outline" disabled={busy !== null} onClick={() => void run('movie', () => onMovie(movie.title))}>🍿 Nova contagem</Button>}
      </> : <>
        <p className="form-note">Vocês dois estão no sofá. Escolham o filme, abram no app de vocês e comecem uma contagem juntos.</p>
        <Input aria-label="Nome do filme" maxLength={120} placeholder="Qual filme ou série? (opcional)" value={title} onChange={e => setTitle(e.target.value)} />
        <Button className="w-full mt-2" disabled={busy !== null} onClick={() => void run('movie', () => onMovie(title))}>{busy === 'movie' ? <LoaderCircle className="animate-spin" /> : <span aria-hidden="true">🍿</span>}Começar contagem 3, 2, 1…</Button>
      </>}
    </section>}

    <section className="room-panel">
      <h2>Conversar no quartinho</h2>
      <p className="form-note">Sua frase aparece num balão sobre o seu boneco por 1 minuto.</p>
      <form className="room-say" onSubmit={e => { e.preventDefault(); const t = text.trim(); if (t) void run('say', async () => { await onSay(t); setText(''); }); }}>
        <Input aria-label="Mensagem do balão" maxLength={140} placeholder="Dizer algo…" value={text} onChange={e => setText(e.target.value)} />
        <Button type="submit" size="icon" aria-label="Enviar fala" disabled={busy !== null || !text.trim()}>{busy === 'say' ? <LoaderCircle className="animate-spin" /> : <Send />}</Button>
      </form>
      <div className="room-chips">
        {QUICK_PHRASES.map(p => <button type="button" key={p} disabled={busy !== null} onClick={() => void run('say', () => onSay(p))}><MessageCircle size={12} />{p}</button>)}
      </div>
    </section>

    <section className="room-panel">
      <h2>Chamar {partnerName}</h2>
      <p className="form-note">O convite usa o lugar onde seu boneco está agora.</p>
      <Button className="w-full" disabled={busy !== null || (!!sentInvite && sentInvite.spot === mySpot)} onClick={() => void run('invite', onInvite)}>
        {busy === 'invite' ? <LoaderCircle className="animate-spin" /> : <Heart />}{INVITE_TEXT[mySpot].ask}
      </Button>
      {sentInvite && <p className="form-note mt-2">Convite enviado — aguardando {partnerName} responder.</p>}
      {canSpoon && <Button className="w-full mt-2" variant={spooning ? 'outline' : 'default'} disabled={busy !== null || spooning} onClick={() => void run(SPOON.key, () => onTouch(SPOON.key))}>
        {busy === SPOON.key ? <LoaderCircle className="animate-spin" /> : <span aria-hidden="true">🥄</span>}{spooning ? 'Dormindo de conchinha 💤' : 'Dormir de conchinha'}
      </Button>}
      <div className="room-touches">
        {TOUCHES.map(t => <Button key={t.key} variant="outline" disabled={busy !== null} onClick={() => void run(t.key, () => onTouch(t.key))}><span aria-hidden="true">{t.emoji}</span>{t.label}</Button>)}
      </div>
    </section>
  </>;
}
