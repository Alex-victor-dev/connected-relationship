import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Bell, Coins, Sparkles } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { MiniAvatar } from '@/components/mini-avatar';
import { resolveLook } from '@/lib/avatars';
import { isVip } from '@/lib/vip';
import { coupleAvatarsQuery, economyQuery } from '@/services/surprises';

type Mod = { to: '/dashboard' | '/cantinho' | '/vip' | '/sugestoes-misteriosas' | '/surpresas' | '/shopping' | '/diversao' | '/jornada-misteriosa' | '/nossa-jornada' | '/nossa-historia' | '/nosso-casamento'; emoji: string; title: string; text: string; tone: string; vip?: true };
const MODULES: Mod[] = [
  { to: '/dashboard', emoji: '💞', title: 'Nosso Relacionamento', text: 'Avaliações, mapa do casal, combinados e evolução.', tone: 'from-rose-900 to-rose-600' },
  { to: '/cantinho', emoji: '🏡', title: 'Nosso Cantinho', text: 'A casa 3D de vocês: jogar, decorar e construir.', tone: 'from-indigo-900 to-violet-600' },
  { to: '/jornada-misteriosa', emoji: '🗺️', title: 'Jornada Misteriosa', text: 'Experiências secretas com missões e caixas-surpresa.', tone: 'from-purple-950 to-rose-600', vip: true },
  { to: '/nossa-jornada', emoji: '💑', title: 'Nossa Jornada', text: 'Os capítulos de vocês: namorados, noivos, casados.', tone: 'from-teal-900 to-emerald-600' },
  { to: '/nossa-historia', emoji: '📖', title: 'Nossa História', text: 'Linha do tempo e álbum de memórias.', tone: 'from-slate-900 to-blue-600' },
  { to: '/nosso-casamento', emoji: '💒', title: 'Nosso Casamento', text: 'Abre quando vocês registrarem o noivado.', tone: 'from-zinc-800 to-pink-400' },
  { to: '/diversao', emoji: '🎲', title: 'Diversão a Dois', text: 'Jogos, perguntas e desafios do casal.', tone: 'from-fuchsia-800 to-pink-500' },
  { to: '/surpresas', emoji: '🤖', title: 'Troca a Dois', text: 'Robôs da Surpresa: revelem presentes juntos.', tone: 'from-sky-900 to-cyan-600' },
  { to: '/shopping', emoji: '🛍️', title: 'Shopping do Amor', text: 'Casa & Decor, Pet Shop e Imobiliária.', tone: 'from-orange-800 to-amber-500' },
  { to: '/vip', emoji: '👑', title: 'Central VIP', text: 'Brasões, coleções exclusivas e prestígio.', tone: 'from-stone-950 to-amber-600' },
];
const SOON: string[] = [];

export function Universe() {
  const data = useRelationship();
  const rel = data.relationship?.id ?? '';
  const avatars = useQuery({ ...coupleAvatarsQuery(rel), enabled: !!rel });
  const economy = useQuery({ ...economyQuery(rel), enabled: !!rel });
  const unread = data.notifications.filter(n => !n.read_at).length;
  const vip = isVip(data.relationship);
  const people = data.members.map(m => ({ id: m.user_id, name: (m as { profiles?: { name?: string } | null }).profiles?.name?.split(' ')[0] ?? 'Amor', look: resolveLook(avatars.data?.find(a => a.owner_id === m.user_id)) }));
  return <div className="space-y-6" data-testid="universe">
    <section className="rounded-3xl bg-linear-to-br from-[#2a1033] via-[#4a1942] to-[#8a2f55] p-6 text-white shadow-lg">
      <p className="text-xs tracking-[0.25em] text-white/70">NOSSO UNIVERSO</p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold">{data.relationship?.name || 'Nossa história'}</h1>
          <p className="text-sm text-white/75">{data.members.length === 2 ? 'Conectados · um app, vários universos' : 'Aguardando a conexão do seu amor'}</p>
        </div>
        <div className="flex shrink-0 -space-x-3">{people.map(p => <div key={p.id} className="h-16 w-16 rounded-full bg-white/15 p-1 ring-2 ring-white/40"><MiniAvatar look={p.look} title={p.name} /></div>)}</div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2 text-sm">
        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1" data-testid="universe-coins"><Coins size={14} />{economy.data?.balance ?? 0} moedas</span>
        {vip ? <span className="rounded-full bg-amber-400/90 px-3 py-1 text-stone-900">👑 Casal VIP</span> : <Link to="/vip" className="rounded-full bg-white/15 px-3 py-1">⭐ Virar Casal VIP</Link>}
        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1"><Bell size={14} />{unread} {unread === 1 ? 'notificação' : 'notificações'}</span>
      </div>
    </section>
    <section aria-label="Experiências">
      <h2 className="mb-3 text-lg font-semibold">Escolham uma experiência</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{MODULES.map(m => <Link key={m.to} to={m.to} className={`group rounded-2xl bg-linear-to-br ${m.tone} p-5 text-white shadow-md transition-transform active:scale-[0.98] sm:hover:-translate-y-1`}>
        <span className="flex items-start justify-between gap-2"><span className="text-4xl" aria-hidden>{m.emoji}</span>{m.vip && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-stone-900" data-testid="card-vip-seal">👑 VIP</span>}</span>
        <h3 className="mt-3 text-lg font-semibold">{m.title}</h3>
        <p className="text-sm text-white/80">{m.text}</p>
        <span className="mt-3 inline-block text-sm font-medium">Entrar →</span>
      </Link>)}</div>
    </section>
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Sparkles size={16} />Novidades do ecossistema</h2>
      <p className="mt-1 text-sm text-muted-foreground">Chegando em breve, conectados ao mesmo saldo e ao mesmo casal:</p>
      <div className="mt-3 flex flex-wrap gap-2"><Link to="/inventario" className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">🎒 Nosso Inventário</Link><Link to="/missoes" className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">🏆 Missões</Link><Link to="/carteira" className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">🪙 Carteira</Link><Link to="/guarda-roupa" className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">👗 Guarda-Roupa</Link>{SOON.map(s => <span key={s} className="rounded-full bg-muted px-3 py-1 text-sm">{s}</span>)}</div>
    </section>
  </div>;
}
