import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, FileText, RefreshCw, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Modal } from '@/components/common';
import { adminVipOrdersQuery, adminVipSettingsQuery, receiptUrl, vipCatalogQuery, type VipPlan } from '@/services/vip-payments';
import { supabase } from '@/integrations/supabase/client';
import { reais } from '@/lib/vip-payments';
function PlanSettings({ plan }: { plan: VipPlan }) {
  const qc = useQueryClient(); const [price, setPrice] = useState((plan.price_cents / 100).toFixed(2)); const [enabled, setEnabled] = useState(plan.enabled); const [busy, setBusy] = useState(false);
  return <form className="flex flex-wrap items-end gap-3" onSubmit={async e => { e.preventDefault(); setBusy(true); try { const cents = Math.round(Number(price.replace(',', '.')) * 100); if (!Number.isFinite(cents) || cents < 100) throw new Error(); const r = await supabase.from('vip_payment_plans').update({ price_cents: cents, enabled }).eq('key', plan.key); if (r.error) throw r.error; await qc.invalidateQueries({ queryKey: ['vip-catalog'] }); toast.success('Plano atualizado. Pedidos já criados mantêm o preço original.'); } catch { toast.error('Não foi possível atualizar o plano.'); } finally { setBusy(false); } }}>
    <Field label={`${plan.name} · ${plan.days} dias · valor em R$`}><input aria-label={`Preço ${plan.name}`} inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} required /></Field><label className="flex gap-2 items-center pb-2"><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />Disponível</label><Button type="submit" variant="outline" disabled={busy}><Save size={16} />Salvar plano</Button>
  </form>;
}
export function AdminVipPayments() {
  const qc = useQueryClient(); const catalog = useQuery(vipCatalogQuery); const settings = useQuery(adminVipSettingsQuery); const orders = useQuery(adminVipOrdersQuery);
  const [key, setKey] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [selected, setSelected] = useState<string | null>(null); const [note, setNote] = useState('');
  async function review(id: string, approve: boolean) { setBusy(true); try { const result = await supabase.rpc('review_vip_payment', { _id: id, _approve: approve, _note: note.trim() }); if (result.error) throw result.error; await Promise.all([qc.invalidateQueries({ queryKey: ['admin-vip-orders'] }), qc.invalidateQueries({ queryKey: ['relationship'] }), qc.invalidateQueries({ queryKey: ['vip-orders'] })]); setSelected(null); toast.success(approve ? 'Pagamento confirmado. VIP ativado para os dois.' : 'Pedido não confirmado.'); } catch { toast.error('Não foi possível revisar este pagamento.'); } finally { setBusy(false); } }
  return <section className="space-y-5 border-t border-border pt-6" aria-labelledby="admin-payments-title">
    <div className="flex flex-wrap justify-between gap-3"><div><h2 id="admin-payments-title">Pagamentos Casal VIP</h2><p className="form-note">Confira o crédito na sua conta antes de aprovar. Comprovante não é confirmação de pagamento.</p></div><Button variant="outline" onClick={() => void qc.invalidateQueries({ queryKey: ['admin-vip-orders'] })}><RefreshCw size={16} />Atualizar pedidos</Button></div>
    {orders.error && <p role="alert">Não foi possível consultar os pagamentos.</p>}
    {!orders.isLoading && !orders.error && orders.data?.length === 0 && <p className="form-note">Nenhum comprovante aguardando análise.</p>}
    {orders.data?.map(o => <article key={o.id} className="border border-border rounded-md p-4 space-y-3">
      <div className="flex flex-wrap justify-between gap-2"><div><strong>{o.relationships?.name || 'Casal'} · {o.profiles?.name || 'Solicitante'}</strong><p className="form-note">{reais(o.price_cents)} · {o.days} dias · {new Date(o.created_at).toLocaleDateString('pt-BR')}</p><p className="text-xs text-muted-foreground break-all">Pedido {o.id}</p></div>
      {o.receipt_path && <Button variant="outline" onClick={async () => { const tab = window.open('about:blank', '_blank'); if (tab) tab.opener = null; try { const url = await receiptUrl(o.receipt_path || ''); if (tab) tab.location.href = url; } catch { tab?.close(); toast.error('Não foi possível abrir o comprovante.'); } }}><FileText size={16} />Ver comprovante</Button>}</div>
      <Button disabled={busy} onClick={() => { setSelected(o.id); setNote(''); }}><Check size={16} />Revisar pagamento</Button>
    </article>)}
    <Modal open={selected !== null} onOpenChange={open => { if (!open && !busy) setSelected(null); }} title="Conferir pagamento" description="Aprove somente depois de confirmar o valor recebido na sua conta bancária.">
      <Field label="Observação (obrigatória para recusar)"><textarea maxLength={500} value={note} onChange={e => setNote(e.target.value)} /></Field>
      <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => { if (selected) void review(selected, true); }}><Check size={16} />Confirmar recebimento e ativar VIP</Button><Button disabled={busy || !note.trim()} variant="outline" onClick={() => { if (selected) void review(selected, false); }}><X size={16} />Não confirmar</Button></div>
    </Modal>
    {settings.error && <p role="alert">Não foi possível consultar a configuração Pix.</p>}
    {catalog.data && settings.data && <div className="space-y-4"><h3>Recebimento e planos</h3><form className="space-y-3" onSubmit={async e => { e.preventDefault(); setBusy(true); try { const r = await supabase.from('vip_payment_settings').update({ pix_key: (key ?? settings.data.pix_key).trim() }).eq('id', true); if (r.error) throw r.error; await Promise.all([qc.invalidateQueries({ queryKey: ['vip-catalog'] }), qc.invalidateQueries({ queryKey: ['admin-vip-settings'] })]); toast.success('Chave Pix atualizada.'); } catch { toast.error('Não foi possível salvar a chave.'); } finally { setBusy(false); } }}><Field label="Chave Pix para recebimento"><input value={key ?? settings.data.pix_key} maxLength={140} onChange={e => setKey(e.target.value)} required /></Field><Button variant="outline" disabled={busy}><Save size={16} />Salvar chave Pix</Button></form>
    {catalog.data.plans.map(p => <PlanSettings key={p.key} plan={p} />)}</div>}
  </section>;
}
