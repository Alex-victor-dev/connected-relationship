import { lazy, Suspense, useState } from 'react';
import { ClientOnly } from '@tanstack/react-router';
import { Box } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SHOP_TO_FURNITURE } from '@/lib/furniture/catalog';
import { useQueryClient } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { MISSIONS, SHOP, weekStart, type Purchase } from '@/lib/economy';
const FurniturePreview = lazy(() => import('@/components/cantinho3d/furniture-preview'));
import { answerPurchase, claimMission, proposePurchase } from '@/services/surprises';

/** Weekly missions pay coins; buying needs one partner to propose and the other to confirm. */
export function CoupleEconomy({ rel, uid, partnerName, balance, claims, purchases }: {
  rel: string; uid: string; partnerName: string; balance: number;
  claims: { mission_key: string; period: string }[]; purchases: Purchase[];
}) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const previewItem = SHOP.find(s => s.key === preview);
  const week = weekStart();
  async function run(key: string, fn: () => Promise<unknown>, ok: string) {
    setBusy(key);
    try { await fn(); await qc.invalidateQueries({ queryKey: ['couple-economy', rel] }); toast.success(ok); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(null); }
  }
  const pending = purchases.filter(p => p.status === 'proposed');
  const hasPet = purchases.some(p => p.item_key.startsWith('pet_') && (p.status === 'owned' || p.status === 'proposed'));

  return <div className="space-y-4">
    <div className="economy-balance" aria-label={`Saldo do casal: ${balance} moedinhas`}>🪙 {balance} moedinhas</div>
    {pending.map(p => {
      const item = SHOP.find(s => s.key === p.item_key);
      const mine = p.proposed_by === uid;
      return <div key={p.id} className="economy-pending" role="status">
        <p><strong>{item?.emoji} {item?.title}</strong> por 🪙 {p.cost} — {mine ? `esperando ${partnerName} confirmar.` : `${partnerName} quer comprar. Vocês confirmam?`}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {!mine && <Button size="sm" disabled={busy !== null} onClick={() => void run(p.id, () => answerPurchase(p.id, true), `${item?.title ?? 'Item'} é de vocês agora! 🎉`)}>{busy === p.id ? <LoaderCircle className="animate-spin" /> : null}Confirmar</Button>}
          <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => void run(`${p.id}-no`, () => answerPurchase(p.id, false), mine ? 'Pedido cancelado.' : 'Compra recusada.')}>{mine ? 'Cancelar pedido' : 'Agora não'}</Button>
        </div>
      </div>;
    })}
    <div className="economy-grid">
      <section className="room-panel">
        <h2>Missões da semana</h2>
        <p className="form-note">Façam juntos e resgatem as moedinhas. Renovam toda segunda-feira.</p>
        {MISSIONS.map(m => {
          const done = claims.some(c => c.mission_key === m.key && c.period === week);
          return <div key={m.key} className={`economy-item ${done ? 'done' : ''}`}>
            <span className="emoji" aria-hidden="true">{m.emoji}</span>
            <div className="min-w-0"><p><strong>{m.title}</strong> · 🪙 {m.coins}</p><small>{m.how}</small></div>
            <Button size="sm" variant={done ? 'outline' : 'default'} disabled={done || busy !== null} onClick={() => void run(m.key, () => claimMission(rel, m.key), `+${m.coins} moedinhas 🪙`)}>
              {busy === m.key ? <LoaderCircle className="animate-spin" /> : null}{done ? 'Resgatada ✓' : 'Resgatar'}
            </Button>
          </div>;
        })}
      </section>
      <section className="room-panel">
        <h2>Lojinha do casal</h2>
        <p className="form-note">Um pede, o outro confirma. As moedinhas só saem quando os dois concordam.</p>
        {SHOP.map(item => {
          const mine = purchases.filter(p => p.item_key === item.key && (p.status === 'owned' || p.status === 'proposed'));
          const count = mine.filter(p => p.status === 'owned').length;
          const multi = item.kind === 'decor';
          const state = multi ? (mine.some(p => p.status === 'proposed') ? 'proposed' : undefined) : mine[0]?.status;
          const blocked = item.kind === 'pet' && hasPet && !state;
          return <div key={item.key} className={`economy-item ${state === 'owned' || count ? 'done' : ''}`}>
            <span className="emoji" aria-hidden="true">{item.emoji}</span>
            <div className="min-w-0"><p><strong>{item.title}</strong> · 🪙 {item.cost}{multi && count ? ` · ${count} ${count === 1 ? 'unidade' : 'unidades'}` : ''}</p><small>{blocked ? 'Vocês já escolheram um pet.' : item.description}</small></div>
            {SHOP_TO_FURNITURE[item.key] && <Button size="icon" variant="ghost" className="shrink-0" aria-label={`Ver ${item.title} em 3D`} onClick={() => setPreview(item.key)}><Box /></Button>}
            <Button size="sm" variant={state ? 'outline' : 'default'} disabled={!!state || blocked || balance < item.cost || busy !== null} onClick={() => void run(item.key, () => proposePurchase(rel, item.key), `Pedido enviado — ${partnerName} precisa confirmar.`)}>
              {busy === item.key ? <LoaderCircle className="animate-spin" /> : null}{state === 'owned' ? 'É de vocês ✓' : state === 'proposed' ? 'Aguardando' : multi && count ? 'Pedir mais' : 'Pedir'}
            </Button>
          </div>;
        })}
      </section>
    </div>
    <Dialog open={!!previewItem} onOpenChange={o => { if (!o) setPreview(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{previewItem?.emoji} {previewItem?.title}</DialogTitle><DialogDescription>Assim fica no Cantinho 3D · 🪙 {previewItem?.cost}</DialogDescription></DialogHeader>
        {preview && SHOP_TO_FURNITURE[preview] && <ClientOnly fallback={null}><Suspense fallback={<div className="h-56" />}><FurniturePreview defKey={SHOP_TO_FURNITURE[preview] ?? ''} /></Suspense></ClientOnly>}
      </DialogContent>
    </Dialog>
  </div>;
}
