import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useRelationship } from '@/components/relationship-context';
import { MiniAvatar } from '@/components/mini-avatar';
import { AvatarCustomizer } from '@/components/avatar-customizer';
import { Empty, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { resolveLook } from '@/lib/avatars';
import { pageHead } from '@/lib/meta';
import { coupleAvatarsQuery } from '@/services/surprises';
export const Route = createFileRoute('/_authenticated/cantinho')({ head: () => pageHead('Nosso Cantinho', 'Os mini-avatares do casal.'), component: Cantinho });
function Cantinho() {
  const data = useRelationship();
  const rel = data.relationship?.id; const uid = data.profile.id;
  const avatars = useQuery({ ...coupleAvatarsQuery(rel ?? ''), enabled: !!rel });
  if (!rel || data.members.length < 2) return <Empty title="Conectem-se primeiro" description="O Nosso Cantinho fica disponível quando vocês dois estão no mesmo relacionamento."><Button asChild><Link to="/meu-relacionamento">Meu relacionamento</Link></Button></Empty>;
  if (avatars.isPending) return <Loading />;
  const mine = avatars.data?.find(a => a.owner_id === uid);
  const partnerMember = data.members.find(m => m.user_id !== uid);
  const partnerRow = avatars.data?.find(a => a.owner_id === partnerMember?.user_id);
  const partnerName = partnerMember?.profiles?.name?.split(' ')[0] ?? 'Seu par';
  const myName = data.profile.name.split(' ')[0] ?? 'Você';
  return <div className="space-y-6">
    <section className="analytics-section">
      <p className="text-xs uppercase tracking-widest text-primary">Etapa 1 · Mini-avatares</p>
      <h1 className="text-2xl font-semibold">Nosso Cantinho</h1>
      <p className="text-sm text-muted-foreground">Monte o seu bonequinho. Seu par vê ele assim, e em breve vocês vão dividir um quartinho virtual.</p>
      <div className="mt-6 flex items-end justify-center gap-6 sm:gap-12">
        <figure className="text-center"><MiniAvatar look={resolveLook(mine)} title={`Avatar de ${myName}`} className="h-44 w-28 sm:h-56 sm:w-36" /><figcaption className="text-sm">{myName}</figcaption></figure>
        <span className="pb-24 text-3xl text-rose-400" aria-hidden>♥</span>
        <figure className="text-center"><MiniAvatar look={resolveLook(partnerRow)} title={`Avatar de ${partnerName}`} className={`h-44 w-28 sm:h-56 sm:w-36 ${partnerRow ? '' : 'opacity-50'}`} /><figcaption className="text-sm">{partnerName}{!partnerRow && <span className="block text-xs text-muted-foreground">Ainda não personalizou</span>}</figcaption></figure>
      </div>
    </section>
    <section className="analytics-section"><h2 className="mb-4 text-lg font-semibold">Personalizar meu avatar</h2>
      <AvatarCustomizer key={mine ? 'saved' : 'new'} initial={resolveLook(mine)} rel={rel} uid={uid} name={myName} /></section>
  </div>;
}
