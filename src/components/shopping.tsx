import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useRelationship } from '@/components/relationship-context';
import { SHOP, type ShopItem } from '@/lib/economy';
import { answerPurchase, economyQuery, proposePurchase } from '@/services/surprises';

const STORES: { key: string; label: string; tone: string; match: (i: ShopItem) => boolean }[] = [
  { key: 'decor', label: '🛋️ Casa & Decor', tone: 'from-rose-700 to-orange-500', match: i => i.kind === 'decor' },
  { key: 'pet', label: '🐾 Pet Shop', tone: 'from-emerald-700 to-lime-500', match: i => i.kind === 'pet' },
  { key: 'area', label: '🏡 Imobiliária', tone: 'from-indigo-800 to-sky-500', match: i => i.kind === 'area' },
];

/** Shopping do Amor: same propose/confirm purchase flow as the Lojinha, shown as themed storefronts. */
export function Shopping() {
  const data = useRelationship();
  const rel = data.relationship?.id ?? '';
  const uid = data.profile.id;
  const partner = data.members.find(m => m.user_id !== uid) as { profiles?: { name?: string } | null } | undefined;
  const partnerName = partner?.profiles?.name?.split(' ')[0] ?? 'seu amor';
  const qc = useQueryClient();
  const economy = useQuery({ ...economyQuery(rel), enabled: !!rel });
  const [store, setStore] = useState('decor');
  const [busy, setBusy] = useState<string | null>(null);
  const balance = economy.data?.balance ?? 0;
  const purchases = economy.data?.purchases ?? [];
  const hasPet = purchases.some(p => p.item_key.startsWith('pet_') && (p.status === 'owned' || p.status === 'proposed'));
  const current = STORES.find(s => s.key === store) ?? STORES[0]!;
  async function run(key: string, fn: () => Promise<unknown>, ok: string) {
    setBusy(key);
    try { await fn(); await qc.invalidateQueries({ queryKey: ['couple-economy', rel] }); toast.success(ok); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(null); }
  }
  return <div className="space-y-5" data-testid="shopping">
    <section className="rounded-3xl bg-linear-to-br from-[#3b0d2e] to-[#c2410c] p-5 text-white shadow-lg">
      <p className="text-xs tracking-[0.25em] text-white/70">SHOPPING DO AMOR</p>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate text-2xl font-semibold">Escolham juntos 🛍️</h1>
        <span className="shrink-0 rounded-full bg-amber-300 px-3 py-1 font-semibold text-stone-900">🪙 {balance}</span>
      </div>
      <p className="mt-1 text-sm text-white/75">Um pede, o outro confirma. Tudo comprado vai para o Cantinho.</p>
    </section>
    {purchases.filter(p => p.status === 'proposed').map(p => {
      const item = SHOP.find(s => s.key === p.item_key);
      const mine = p.proposed_by === uid;
      return <div key={p.id} className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm" role="status">
        <p><strong>{item?.emoji} {item?.title}</strong> · 🪙 {p.cost} — {mine ? `esperando ${partnerName} confirmar.` : `${partnerName} quer comprar. Confirmam?`}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {!mine && <Button size="sm" disabled={busy !== null} onClick={() => void run(p.id, () => answerPurchase(p.id, true), `${item?.title ?? 'Item'} é de vocês! 🎉`)}>Confirmar</Button>}
          <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => void run(`${p.id}-no`, () => answerPurchase(p.id, false), mine ? 'Pedido cancelado.' : 'Compra recusada.')}>{mine ? 'Cancelar' : 'Agora não'}</Button>
        </div>
      </div>;
    })}
    <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
      {STORES.map(s => <button key={s.key} role="tab" aria-selected={s.key === store} onClick={() => setStore(s.key)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${s.key === store ? `bg-linear-to-r ${s.tone} text-white shadow` : 'bg-muted'}`}>{s.label}</button>)}
    </div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {SHOP.filter(current.match).map(item => {
        const mine = purchases.filter(p => p.item_key === item.key && (p.status === 'owned' || p.status === 'proposed'));
        const count = mine.filter(p => p.status === 'owned').length;
        const multi = item.kind === 'decor';
        const state = multi ? (mine.some(p => p.status === 'proposed') ? 'proposed' : undefined) : mine[0]?.status;
        const blocked = item.kind === 'pet' && hasPet && !state;
        return <article key={item.key} className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className={`grid h-24 place-items-center bg-linear-to-br ${current.tone} text-5xl`} aria-hidden="true">{item.emoji}</div>
          <div className="flex flex-1 flex-col gap-1 p-3">
            <h2 className="text-sm font-semibold leading-tight">{item.title}</h2>
            <p className="text-xs text-muted-foreground">{blocked ? 'Vocês já escolheram um pet.' : item.description}</p>
            {multi && count > 0 && <p className="text-xs">Vocês têm {count}</p>}
            <p className="mt-auto font-semibold">🪙 {item.cost}</p>
            <Button size="sm" variant={state ? 'outline' : 'default'} disabled={!!state || blocked || balance < item.cost || busy !== null} onClick={() => void run(item.key, () => proposePurchase(rel, item.key), `Pedido enviado — ${partnerName} precisa confirmar.`)}>
              {busy === item.key ? <LoaderCircle className="animate-spin" /> : null}{state === 'owned' ? 'É de vocês ✓' : state === 'proposed' ? 'Aguardando' : balance < item.cost ? 'Faltam moedas' : multi && count ? 'Comprar mais' : 'Comprar'}
            </Button>
          </div>
        </article>;
      })}
    </div>
    <Link to="/cantinho" className="block text-center text-sm underline">Ir para o Cantinho posicionar</Link>
  </div>;
}
