import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useRelationship } from '@/components/relationship-context';
import { economyQuery } from '@/services/surprises';
import { SHOP } from '@/lib/economy';

const GROUPS = [
  { kind: 'decor', title: '🛋️ Móveis & Enfeites' },
  { kind: 'pet', title: '🐾 Pets' },
  { kind: 'area', title: '🏡 Imóveis & Cômodos' },
] as const;

export function Inventory() {
  const data = useRelationship();
  const rel = data.relationship?.id;
  const economy = useQuery({ ...economyQuery(rel ?? ''), enabled: !!rel });
  if (!rel) return <p className="p-6">Conecte-se ao seu par para ver o inventário.</p>;
  const purchases = economy.data?.purchases ?? [];
  const items = purchases.flatMap(p => { const s = SHOP.find(i => i.key === p.item_key); return s && (p.status === 'owned' || p.status === 'proposed') ? [{ ...s, id: p.id, status: p.status }] : []; });
  return <div className="mx-auto max-w-3xl space-y-4 p-4" data-testid="inventory">
    <header className="rounded-2xl bg-linear-to-br from-amber-500 to-orange-600 p-5 text-white">
      <p className="text-xs tracking-widest opacity-80">NOSSO INVENTÁRIO</p>
      <h1 className="text-2xl font-bold">🎒 Tudo que é de vocês</h1>
      <p className="text-sm opacity-90">🪙 {economy.data?.balance ?? 0} moedas · itens comprados no Shopping do Amor.</p>
    </header>
    {economy.isLoading && <p>Carregando…</p>}
    {!economy.isLoading && items.length === 0 && <p className="rounded-2xl border bg-card p-5">Ainda não há itens. <Link to="/shopping" className="underline">Visitar o Shopping do Amor</Link></p>}
    {GROUPS.map(g => { const list = items.filter(i => i.kind === g.kind); if (!list.length) return null; return <section key={g.kind} className="rounded-2xl border bg-card p-4">
      <h2 className="mb-3 font-semibold">{g.title}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{list.map(i => <div key={i.id} className="rounded-xl bg-muted p-3 text-center">
        <div className="text-3xl">{i.emoji}</div>
        <p className="mt-1 text-sm font-medium">{i.title}</p>
        <p className="text-xs text-muted-foreground">{i.status === 'owned' ? '✓ Na casa de vocês' : '⏳ Aguardando confirmação'}</p>
      </div>)}</div>
    </section>; })}
    <Link to="/cantinho" className="block rounded-xl bg-primary p-3 text-center font-medium text-primary-foreground">Posicionar no Cantinho →</Link>
  </div>;
}
