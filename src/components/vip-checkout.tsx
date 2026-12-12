import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, CreditCard, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useRelationship } from '@/components/relationship-context';
import { supabase } from '@/integrations/supabase/client';
import { sendVipReceipt, type VipOrder } from '@/services/vip-payments';
import { reais, PAYMENT_LABELS } from '@/lib/vip-payments';
export function VipCheckout({ order }: { order: VipOrder }) {
  const { user } = useRelationship();
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const mine = order.requested_by === user.id;
  async function run(action: () => Promise<void>, message: string) {
    setBusy(true);
    try { await action(); await qc.invalidateQueries({ queryKey: ['vip-orders'] }); toast.success(message); }
    catch { toast.error('Não foi possível concluir. Verifique o comprovante e tente novamente.'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-4" data-testid="vip-checkout">
    <div className="flex flex-wrap items-center justify-between gap-2"><strong>{reais(order.price_cents)} · {order.days} dias para os dois</strong><span className="status-badge">{PAYMENT_LABELS[order.status]}</span></div>
    {order.status === 'draft' && <>
      <p className="text-sm text-muted-foreground">Faça o Pix no seu banco, confira o destinatário e envie o comprovante. O VIP começa após a confirmação do pagamento.</p>
      <div className="rounded-md border border-border p-3 space-y-2"><p className="text-xs text-muted-foreground">Chave Pix</p><p className="break-all text-sm">{order.pix_key}</p><Button variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(order.pix_key); toast.success('Chave Pix copiada.'); } catch { toast.error('Não foi possível copiar. Selecione a chave acima.'); } }}><Copy size={16} />Copiar chave Pix</Button></div>
      {mine ? <>
        <label className="field"><span>Comprovante · JPG, PNG ou PDF, até 5 MB</span><input type="file" accept="image/jpeg,image/png,application/pdf" disabled={busy} onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
        <div className="flex flex-wrap gap-2"><Button disabled={!file || busy} onClick={() => { if (file) void run(() => sendVipReceipt(order, file), 'Comprovante enviado. Aguarde a análise.'); }}><Upload size={16} />{busy ? 'Enviando…' : 'Enviar comprovante'}</Button>
        <Button variant="outline" disabled={busy} onClick={() => void run(async () => { const r = await supabase.rpc('cancel_vip_payment', { _id: order.id }); if (r.error) throw r.error; }, 'Pedido cancelado.')}><X size={16} />Cancelar pedido</Button></div>
      </> : <p className="form-note">Seu par iniciou este pedido e pode enviar o comprovante na própria conta.</p>}
    </>}
    {order.status === 'submitted' && <p className="form-note" role="status">Comprovante recebido. A assinatura só será ativada quando o pagamento for conferido.</p>}
    {order.status === 'rejected' && <p className="form-note">{order.review_note}</p>}
    {order.status === 'approved' && <p className="form-note">VIP confirmado até {order.granted_until ? new Date(order.granted_until).toLocaleDateString('pt-BR') : 'a validade exibida no seu plano'}.</p>}
    <Button variant="outline" disabled title="A Kiwify ainda não foi conectada"><CreditCard size={16} />Cartão em preparação</Button>
    <p className="text-xs text-muted-foreground">Pix sem renovação automática. Ao vencer, o casal volta ao plano grátis sem perder seus registros.</p>
  </div>;
}
