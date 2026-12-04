import { useState } from 'react';
import { Heart, LoaderCircle, MessageCircle, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getRoomSpot, INVITE_TEXT, QUICK_PHRASES, SPOON, TOUCHES, type RoomEvent, type RoomSpot } from '@/lib/room';

/** Talk, invite and affection controls; every action is persisted as a couple room event. */
export function RoomInteractions({ mySpot, partnerName, myName, invite, sentInvite, canSpoon = false, spooning = false, onSay, onInvite, onTouch, onRespond }: {
  mySpot: RoomSpot;
  partnerName: string;
  myName: string;
  invite?: RoomEvent;
  sentInvite?: RoomEvent;
  canSpoon?: boolean;
  spooning?: boolean;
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

    <section className="room-panel">
      <h2>Conversar no quartinho</h2>
      <p className="form-note">Sua frase aparece num balão sobre o seu boneco por 30 minutos.</p>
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
