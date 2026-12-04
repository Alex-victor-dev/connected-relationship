import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRelationship } from '@/components/relationship-context';
import { CoupleRoom } from '@/components/couple-room';
import { AvatarCustomizer } from '@/components/avatar-customizer';
import { Empty, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { resolveLook } from '@/lib/avatars';
import { getRoomSpot, type RoomSpot } from '@/lib/room';
import { pageHead } from '@/lib/meta';
import { coupleAvatarsQuery, coupleRoomQuery, robotStylesQuery, saveRoomSpot } from '@/services/surprises';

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
  const [busy, setBusy] = useState<RoomSpot | null>(null);

  if (!rel || data.members.length < 2) return <Empty title="Conectem-se primeiro" description="O Nosso Cantinho fica disponível quando vocês dois estão no mesmo relacionamento."><Button asChild><Link to="/meu-relacionamento">Meu relacionamento</Link></Button></Empty>;
  if (avatars.isPending || room.isPending || styles.isPending) return <Loading />;

  const mine = avatars.data?.find(a => a.owner_id === uid);
  const partnerMember = data.members.find(m => m.user_id !== uid);
  const partnerRow = avatars.data?.find(a => a.owner_id === partnerMember?.user_id);
  const partnerName = partnerMember?.profiles?.name?.split(' ')[0] ?? 'Seu par';
  const myName = data.profile.name.split(' ')[0] ?? 'Você';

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
      <div className="section-top">
        <div><p className="eyebrow">NOSSO CANTINHO</p><h1>O quartinho de vocês</h1><p>Escolha um móvel para contar ao seu par o que está fazendo. Os avatares e as posições ficam salvos neste espaço privado.</p></div>
      </div>
      <CoupleRoom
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
      />
    </section>
    <section className="analytics-section">
      <div className="section-top"><div><h2>Personalizar meu avatar</h2><p>As escolhas de cabelo, roupa e acessório aparecem no quartinho.</p></div></div>
      <AvatarCustomizer key={mine ? 'saved' : 'new'} initial={resolveLook(mine)} rel={rel} uid={uid} name={myName} />
    </section>
  </div>;
}
