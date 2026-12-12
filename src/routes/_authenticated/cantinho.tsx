import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ClientOnly } from '@tanstack/react-router';
import { supportsWebGL } from '@/lib/room3d';
import { toast } from 'sonner';
import { useRelationship } from '@/components/relationship-context';
import { CoupleRoom } from '@/components/couple-room';
import { RoomInteractions } from '@/components/room-interactions';
import { useRoomLive } from '@/hooks/use-room-live';
import { FridgeBoard } from '@/components/fridge-board';
import { CoupleEconomy } from '@/components/couple-economy';
import { AvatarCustomizer } from '@/components/avatar-customizer';
import { isVip, vipMonths } from '@/lib/vip';
import { Empty, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { resolveLook } from '@/lib/avatars';
import { getRoomSpot, INVITE_TEXT, isSpooning, latestBubble, movieBody, movieSession, pendingInvite, resolveRoomSpot, touchInfo, type RoomSpot } from '@/lib/room';
import { pageHead } from '@/lib/meta';
import { ownedPet, owns } from '@/lib/economy';
import { economyQuery, upgradeFurniture, proposeResale, answerResale, frameQuery, decorLayoutQuery, layout3dQuery, saveLayout3D, finishesQuery, saveFinishes, saveDecorPosition, uploadFramePhoto, coupleAvatarsQuery, coupleRoomQuery, robotStylesQuery, respondRoomInvite, roomEventsQuery, saveRoomSpot, sendRoomEvent } from '@/services/surprises';

const Cantinho3D = lazy(() => import('@/components/cantinho-3d'));

export const Route = createFileRoute('/_authenticated/cantinho')({
  head: () => pageHead('Nosso Cantinho', 'O quartinho virtual do casal, com mini-avatares e atividades compartilhadas.'),
  component: Cantinho,
});

function Cantinho() {
  const data = useRelationship();
  const qc = useQueryClient();
  const rel = data.relationship?.id;
  const uid = data.profile.id;
  const avatars = useQuery({ ...coupleAvatarsQuery(rel ?? ''), enabled: !!rel });
  const room = useQuery({ ...coupleRoomQuery(rel ?? ''), enabled: !!rel });
  const styles = useQuery({ ...robotStylesQuery(rel ?? ''), enabled: !!rel });
  const events = useQuery({ ...roomEventsQuery(rel ?? ''), enabled: !!rel });
  const economy = useQuery({ ...economyQuery(rel ?? ''), enabled: !!rel });
  const frame = useQuery({ ...frameQuery(rel ?? ''), enabled: !!rel });
  const decor = useQuery({ ...decorLayoutQuery(rel ?? ''), enabled: !!rel });
  const finishes3d = useQuery({ ...finishesQuery(rel ?? ''), enabled: !!rel });
  const layout3d = useQuery({ ...layout3dQuery(rel ?? ''), enabled: !!rel });
  const [busy, setBusy] = useState<RoomSpot | null>(null);
  const [burst, setBurst] = useState<{ key: number; emoji: string; target: 'me' | 'partner' }>();
  const [mode3d, setMode3d] = useState(false);
  const fail3d = useCallback(() => { setMode3d(false); toast.error('Seu aparelho não conseguiu abrir o modo 3D. Voltamos ao clássico.'); }, []);
  useEffect(() => { if (supportsWebGL()) setMode3d(true); }, []);
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick(n => n + 1), 60_000); return () => clearInterval(t); }, []);
  useRoomLive(rel, row => {
    if (row.sender_id === uid) return;
    if (row.kind === 'touch' && touchInfo(row.body).key === 'movie') { toast('🍿 Seu par começou a Sessão Cinema — abram o filme e preparem o play!'); return; }
    if (row.kind === 'touch') { const t = touchInfo(row.body); setBurst({ key: Date.now(), emoji: t.emoji, target: 'me' }); toast(row.body === 'spoon' ? '💤 Seu par te abraçou de conchinha' : `${t.emoji} Seu par te mandou: ${t.label}`); }
    if (row.kind === 'fridge') toast('🧲 Seu par colou um recado na geladeira!');
    if (row.kind === 'invite') toast('💌 Seu par te chamou para ficar juntinho!');
    if (row.kind === 'purchase') toast('🛍️ Seu par quer comprar algo na lojinha — confirme lá embaixo!');
  });

  const mineRow = avatars.data?.find(a => a.owner_id === uid);
  const otherRow = avatars.data?.find(a => a.owner_id !== uid);
  const look3d = useMemo(() => ({ me: resolveLook(mineRow), partner: resolveLook(otherRow) }), [mineRow, otherRow]);

  if (!rel || data.members.length < 2) return <Empty title="Conectem-se primeiro" description="O Nosso Cantinho fica disponível quando vocês dois estão no mesmo relacionamento."><Button asChild><Link to="/meu-relacionamento">Meu relacionamento</Link></Button></Empty>;
  if (avatars.isPending || room.isPending || styles.isPending || events.isPending || economy.isPending) return <Loading />;

  const mine = avatars.data?.find(a => a.owner_id === uid);
  const partnerMember = data.members.find(m => m.user_id !== uid);
  const partnerRow = avatars.data?.find(a => a.owner_id === partnerMember?.user_id);
  const partnerName = partnerMember?.profiles?.name?.split(' ')[0] ?? 'Seu par';
  const myName = data.profile.name.split(' ')[0] ?? 'Você';

  const list = events.data ?? [];
  const purchases = economy.data?.purchases ?? [];
  const pet = ownedPet(purchases);
  const mySpot = resolveRoomSpot(room.data?.find(p => p.owner_id === uid)?.spot);
  const partnerSpot = room.data?.find(p => p.owner_id !== uid)?.spot;
  const spooning = isSpooning(list, room.data ?? []);
  const movie = movieSession(list, room.data ?? []);
  const bothOnSofa = (room.data ?? []).length >= 2 && (room.data ?? []).every(p => p.spot === 'sofa');
  const bothOnBed = (room.data ?? []).length >= 2 && (room.data ?? []).every(p => p.spot === 'bed');
  const invite = pendingInvite(list, uid);
  const sentInvite = list.find(e => e.kind === 'invite' && e.sender_id === uid && !e.response && Date.now() - Date.parse(e.created_at) < 2 * 3600_000);
  const refreshEvents = () => qc.invalidateQueries({ queryKey: ['couple-room-events', rel] });
  async function act(fn: () => Promise<void>, ok?: string) {
    try { await fn(); await refreshEvents(); if (ok) toast.success(ok); } catch (error) { toast.error((error as Error).message); }
  }

  async function move(spot: RoomSpot) {
    setBusy(spot);
    try {
      await saveRoomSpot(rel!, uid, spot);
      await qc.invalidateQueries({ queryKey: ['couple-room', rel] });
      toast.success(`Seu status agora é “${getRoomSpot(spot).status}”.`);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return <div className="space-y-6">
    <section className="analytics-section">
      {!mode3d && <div className="section-top">
        <div><p className="eyebrow">NOSSO CANTINHO</p><h1>O quartinho de vocês</h1><p>Escolha um móvel para contar ao seu par o que está fazendo. Os avatares e as posições ficam salvos neste espaço privado.</p></div>
      </div>}
      {!mode3d && <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button type="button" variant={mode3d ? 'outline' : 'default'} size="sm" onClick={() => { if (mode3d) setMode3d(false); else if (supportsWebGL()) setMode3d(true); else toast.error('Seu navegador não suporta 3D. O modo clássico continua disponível.'); }}>
          {mode3d ? '↩ Voltar ao modo clássico' : '🎮 Experimentar Cantinho 3D'}
        </Button>
        {mode3d && <span className="text-xs text-muted-foreground">Toque no chão para andar · arraste para girar · pinça para zoom · no PC, WASD e Shift. Suas posições e compras continuam no modo clássico.</span>}
      </div>}
      {mode3d && <div data-testid="cantinho-immersive" className="cantinho-immersive fixed inset-0 z-50 h-dvh overflow-y-auto overscroll-none bg-background">
        <div className="pointer-events-none sticky top-0 z-10 flex items-center justify-between gap-2 p-2">
          <span className="pointer-events-auto rounded-full bg-background/85 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur">🏡 Nosso Cantinho</span>
          <Button type="button" size="sm" variant="secondary" className="pointer-events-auto rounded-full shadow-sm" onClick={() => setMode3d(false)}>✕ Sair do jogo</Button>
        </div>
        <ClientOnly fallback={<Loading />}><Suspense fallback={<Loading />}><Cantinho3D sharedFinishes={finishes3d.data ?? {}} onSaveFinishes={async (scene, choices) => { await saveFinishes(rel ?? '', scene, choices, uid ?? ''); }} shared={layout3d.data ?? {}} onSaveShared={async (scene, positions, expected) => { const v = await saveLayout3D(rel ?? '', scene, positions, expected); await qc.invalidateQueries({ queryKey: ['couple-layout-3d', rel] }); return v; }} onSharedChanged={() => { void qc.invalidateQueries({ queryKey: ['couple-layout-3d', rel] }); void qc.invalidateQueries({ queryKey: ['couple-finishes', rel] }); }} framePhoto={frame.data ?? null} vip={isVip(data.relationship)} myLook={look3d.me} partnerLook={look3d.partner} showPartner={!!partnerMember} owned={purchases.filter(p => p.status === 'owned').map(p => p.item_key)} onFail={fail3d} rel={rel} meId={uid} partnerName={partnerName} levels={economy.data?.levels ?? {}} balance={economy.data?.balance ?? 0} onUpgrade={async (id, level) => { await upgradeFurniture(rel ?? '', id, level); await qc.invalidateQueries({ queryKey: ['couple-economy', rel] }); }} resales={economy.data?.resales ?? []} paidCosts={Object.fromEntries(purchases.filter(p => p.status === 'owned').map(p => [p.item_key, p.cost]))} onSell={async item => { await proposeResale(rel ?? '', item); await qc.invalidateQueries({ queryKey: ['couple-economy', rel] }); }} onAnswerSale={async (id, ok) => { await answerResale(id, ok); await qc.invalidateQueries({ queryKey: ['couple-economy', rel] }); }} /></Suspense></ClientOnly>
      </div>}
      {!mode3d && <CoupleRoom
        uid={uid}
        myLook={resolveLook(mine)}
        partnerLook={resolveLook(partnerRow)}
        myName={myName}
        partnerName={partnerName}
        partnerCustomized={!!partnerRow}
        positions={room.data ?? []}
        styles={styles.data ?? []}
        busy={busy}
        onMove={spot => void move(spot)}
        bubbles={{ me: latestBubble(list, uid)?.body, partner: partnerMember ? latestBubble(list, partnerMember.user_id)?.body : undefined }}
        {...(burst ? { burst } : {})}
        togetherLabel={spooning ? 'Dormindo de conchinha 💤' : movie ? 'Sessão cinema a dois 🍿' : partnerSpot === mySpot ? INVITE_TEXT[mySpot].together : undefined}
        spooning={spooning}
        movie={!!movie}
        unlocked={purchases.filter(p => p.status === 'owned').map(p => p.item_key)}
        pet={pet}
        framePhoto={frame.data}
        decorLayout={decor.data ?? {}}
        onDecorMove={(item, x, y) => void saveDecorPosition(rel, item, x, y).then(() => qc.invalidateQueries({ queryKey: ['couple-decor', rel] }), err => toast.error((err as Error).message))}
      >
        <RoomInteractions
          mySpot={mySpot}
          myName={myName}
          partnerName={partnerName}
          {...(invite ? { invite } : {})}
          {...(sentInvite ? { sentInvite } : {})}
          canSpoon={bothOnBed}
          spooning={spooning}
          canMovie={bothOnSofa}
          {...(movie ? { movie } : {})}
          onMovie={title => act(() => sendRoomEvent(rel, uid, { kind: 'touch', body: movieBody(title) }), 'Sessão Cinema iniciada 🍿')}
          onSay={text => act(() => sendRoomEvent(rel, uid, { kind: 'say', body: text }))}
          onInvite={() => act(() => sendRoomEvent(rel, uid, { kind: 'invite', spot: mySpot }), `Convite enviado para ${partnerName}.`)}
          onTouch={key => act(async () => { await sendRoomEvent(rel, uid, { kind: 'touch', body: key }); const t = touchInfo(key); setBurst({ key: Date.now(), emoji: t.emoji, target: 'partner' }); }, key === 'spoon' ? 'Conchinha 💤' : `${touchInfo(key).label} enviado 💗`)}
          onRespond={(id, accept) => act(async () => { await respondRoomInvite(id, accept); await qc.invalidateQueries({ queryKey: ['couple-room', rel] }); }, accept ? 'Vocês estão juntinhos agora 💞' : undefined)}
        />
      </CoupleRoom>}
    </section>
    <section className="analytics-section" id="missoes">
      <div className="section-top"><div><p className="eyebrow">MISSÕES DO CASAL</p><h2>Moedinhas para ampliar a casa</h2><p>Cada missão feita junto rende moedinhas para liberar o Quintal e adotar um pet.</p></div></div>
      {owns(purchases, 'decor_frame') && <label className="economy-pending mb-4 block cursor-pointer" role="status">
        <strong>🖼️ Quadro do casal:</strong> {frame.data ? 'Trocar a foto do quadro' : 'Escolher a foto de vocês para o quadro'} — só vocês dois veem.
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void uploadFramePhoto(rel, f).then(() => qc.invalidateQueries({ queryKey: ['couple-frame', rel] })).then(() => toast.success('Foto colocada no quadro 🖼️'), err => toast.error((err as Error).message)); }} />
      </label>}
      <CoupleEconomy rel={rel} uid={uid} partnerName={partnerName} balance={economy.data?.balance ?? 0} claims={economy.data?.claims ?? []} purchases={purchases} />
    </section>
    <section className="analytics-section" id="geladeira">
      <div className="section-top"><div><p className="eyebrow">GELADEIRA DE RECADOS</p><h2>Bilhetinhos do casal</h2><p>Recados que ficam presos com ímã até vocês retirarem. Só vocês dois veem.</p></div></div>
      <FridgeBoard rel={rel} uid={uid} myName={myName} partnerName={partnerName} />
    </section>
    <section className="analytics-section">
      <div className="section-top"><div><h2>Personalizar meu avatar</h2><p>As escolhas de cabelo, roupa e acessório aparecem no quartinho.</p></div></div>
      <AvatarCustomizer key={mine ? 'saved' : 'new'} initial={resolveLook(mine)} rel={rel} uid={uid} name={myName} vipMonths={vipMonths(data.relationship)} />
    </section>
  </div>;
}
