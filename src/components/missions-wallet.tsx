import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useRelationship } from '@/components/relationship-context';
import { Button } from '@/components/ui/button';
import { economyQuery, claimMission } from '@/services/surprises';
import { MISSIONS, SHOP, weekStart } from '@/lib/economy';

function useEconomy() {
  const data = useRelationship();
  const rel = data.relationship?.id ?? '';
  const economy = useQuery({ ...economyQuery(rel), enabled: !!rel });
  return { rel, economy };
}
const Head = ({ tag, title, text, cls }: { tag: string; title: string; text: string; cls: string }) =>
  <header className={`rounded-2xl bg-linear-to-br ${cls} p-5 text-white`}><p className="text-xs tracking-widest opacity-80">{tag}</p><h1 className="text-2xl font-bold">{title}</h1><p className="text-sm opacity-90">{text}</p></header>;

export function Missions() {
  const { rel, economy } = useEconomy();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const week = weekStart();
  const claims = economy.data?.claims ?? [];
  if (!rel) return <p className="p-6">Conecte-se ao seu par para ver as missões.</p>;
  async function claim(key: string, coins: number) {
    setBusy(key);
    try { await claimMission(rel, key); await qc.invalidateQueries({ queryKey: ['couple-economy', rel] }); toast.success(`+${coins} moedinhas 🪙`); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  }
  const done = MISSIONS.filter(m => claims.some(c => c.mission_key === m.key && c.period === week)).length;
  return <div className="mx-auto max-w-3xl space-y-4 p-4" data-testid="missions">
    <Head tag="CENTRAL DE MISSÕES" title="🏆 Missões da semana" text={`${done} de ${MISSIONS.length} concluídas · renovam toda segunda-feira`} cls="from-emerald-500 to-teal-600" />
    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-emerald-500" style={{ width: `${(done / MISSIONS.length) * 100}%` }} /></div>
    {MISSIONS.map(m => { const ok = claims.some(c => c.mission_key === m.key && c.period === week); return <div key={m.key} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4">
      <span className="text-3xl">{m.emoji}</span>
      <div className="min-w-0"><p className="font-medium">{m.title} · 🪙 {m.coins}</p><p className="text-sm text-muted-foreground">{m.how}</p></div>
      <Button size="sm" variant={ok ? 'outline' : 'default'} disabled={ok || busy !== null} onClick={() => void claim(m.key, m.coins)}>{ok ? 'Resgatada ✓' : 'Resgatar'}</Button>
    </div>; })}
  </div>;
}

export function Wallet() {
  const { rel, economy } = useEconomy();
  if (!rel) return <p className="p-6">Conecte-se ao seu par para ver a carteira.</p>;
  const claims = economy.data?.claims ?? [];
  const bought = (economy.data?.purchases ?? []).filter(p => p.status === 'owned');
  const earned = claims.reduce((s, c) => s + c.coins, 0);
  const spent = bought.reduce((s, p) => s + p.cost, 0);
  return <div className="mx-auto max-w-3xl space-y-4 p-4" data-testid="wallet">
    <Head tag="CARTEIRA DO CASAL" title={`🪙 ${economy.data?.balance ?? 0} moedas`} text="Um saldo só, dos dois." cls="from-yellow-500 to-amber-600" />
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">Ganhas em missões</p><p className="text-xl font-bold text-emerald-600">+{earned}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">Gastas no Shopping</p><p className="text-xl font-bold text-rose-600">−{spent}</p></div>
    </div>
    <section className="rounded-2xl border bg-card p-4"><h2 className="mb-2 font-semibold">Compras</h2>
      {bought.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma compra ainda.</p> : bought.map(p => { const s = SHOP.find(i => i.key === p.item_key); return <p key={p.id} className="flex justify-between border-b py-2 text-sm last:border-0"><span>{s?.emoji} {s?.title ?? p.item_key}</span><span className="text-rose-600">−{p.cost}</span></p>; })}
    </section>
    <p className="text-xs text-muted-foreground">O saldo mostrado vem do servidor e inclui aprimoramentos e revendas.</p>
  </div>;
}
