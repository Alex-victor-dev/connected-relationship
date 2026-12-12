import { useQuery } from '@tanstack/react-query';
import { useRelationship } from '@/components/relationship-context';
import { AvatarCustomizer } from '@/components/avatar-customizer';
import { coupleAvatarsQuery } from '@/services/surprises';
import { resolveLook } from '@/lib/avatars';
import { vipMonths } from '@/lib/vip';

export function Wardrobe() {
  const data = useRelationship();
  const rel = data.relationship?.id;
  const uid = data.profile.id;
  const avatars = useQuery({ ...coupleAvatarsQuery(rel ?? ''), enabled: !!rel });
  if (!rel) return <p className="p-6">Conecte-se ao seu par para usar o Guarda-Roupa.</p>;
  const mine = avatars.data?.find(a => a.owner_id === uid);
  return <div className="mx-auto max-w-3xl space-y-4 p-4" data-testid="wardrobe">
    <header className="rounded-2xl bg-linear-to-br from-pink-500 to-purple-600 p-5 text-white">
      <p className="text-xs tracking-widest opacity-80">GUARDA-ROUPA</p>
      <h1 className="text-2xl font-bold">👗 Meu visual</h1>
      <p className="text-sm opacity-90">Cabelo, roupas, acessórios e coleções VIP. Seu visual aparece no Cantinho.</p>
    </header>
    {avatars.isLoading ? <p>Carregando…</p> : <AvatarCustomizer key={mine ? 'saved' : 'new'} initial={resolveLook(mine)} rel={rel} uid={uid} name={data.profile.name.split(' ')[0] ?? 'Você'} vipMonths={vipMonths(data.relationship)} />}
  </div>;
}
