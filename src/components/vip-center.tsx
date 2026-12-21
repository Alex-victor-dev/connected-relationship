import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Check, Crown, Gift, LockKeyhole, ShieldCheck, Sofa, Sparkles } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/common';
import { MiniAvatar } from '@/components/mini-avatar';
import { DEFAULT_LOOK } from '@/lib/avatars';
import { isVip, vipDaysLeft, vipMonths, VIP_COLLECTIONS } from '@/lib/vip';
import { vipCatalogQuery, vipOrdersQuery, startVipOrder, type VipPlan } from '@/services/vip-payments';
import { VipCheckout } from '@/components/vip-checkout';
import { reais, PAYMENT_LABELS } from '@/lib/vip-payments';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export function VipCenter() {
  const { relationship } = useRelationship();
  const [selected, setSelected] = useState<VipPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const catalog = useQuery(vipCatalogQuery);
  const orders = useQuery({ ...vipOrdersQuery(relationship?.id ?? ''), enabled: !!relationship });
  const openOrder = orders.data?.find(o => o.status === 'draft' || o.status === 'submitted');
  async function begin(method: 'pix' | 'card') {
    if (!relationship || !selected) return;
    setBusy(true);
    try {
      if (method === 'pix') await startVipOrder(relationship.id, selected.key);
      else { const r = await supabase.rpc('create_card_vip_payment', { _rel: relationship.id, _plan: selected.key }); if (r.error) throw r.error; }
      await qc.invalidateQueries({ queryKey: ['vip-orders'] }); setSelected(null);
    } catch { toast.error('Não foi possível iniciar este pedido. Tente novamente.'); } finally { setBusy(false); }
  }
  const active = isVip(relationship);
  const months = vipMonths(relationship);
  const current = VIP_COLLECTIONS.find(c => c.tier === Math.min(months, 6));
  const next = VIP_COLLECTIONS.find(c => c.tier === months + 1);
  const validUntil = relationship?.subscription_valid_until;

  return <div className="vip-center">
    <section className="vip-intro">
      <p className="eyebrow"><Crown size={16} /> UM PLANO. VOCÊS DOIS.</p>
      <h1>Casal VIP</h1>
      <p className="page-description">Uma história de amor. Novas conquistas para viver juntos.</p>
      <div className="vip-status" data-testid="vip-status">
        <Crown className="warning-text" size={26} />
        <div><h2>{active ? `${relationship?.name || 'Vocês'} · Casal VIP` : 'Vocês estão no plano grátis'}</h2>
          <p className="form-note">{active && validUntil ? `VIP até ${new Date(validUntil).toLocaleDateString('pt-BR')} · ${vipDaysLeft(relationship)} dias restantes` : 'Continuem aproveitando o app e explorem o próximo capítulo.'}</p>
        </div>
      </div>
      {!relationship && <p className="form-note">Conecte seu relacionamento antes de contratar: uma assinatura vale para os dois.</p>}
    </section>

    <section className="vip-section" aria-labelledby="vip-plans-heading">
      <div className="section-top"><div><h2 id="vip-plans-heading">{active ? 'Planos para continuar a história' : 'Escolham o ritmo de vocês'}</h2><p>O mesmo Casal VIP, com três períodos de assinatura.</p></div></div>
      <div className="grid gap-4 md:grid-cols-3">
        {catalog.data?.plans.filter(p => p.enabled).map(plan => <article key={plan.key} className={`vip-plan ${plan.key === 'yearly' ? 'vip-plan-featured' : ''}`}>
          <div className="flex min-h-6 items-center justify-between gap-2"><h3>{plan.name}</h3>{plan.name === 'Anual' && <span className="status-badge warning-text">Melhor custo-benefício</span>}</div>
          <p className="vip-price">{reais(plan.price_cents)}</p><p className="form-note">{plan.days} dias de VIP</p>
          <p className="flex items-center gap-2 text-sm"><Check size={16} className="text-primary" /> Uma assinatura para os dois</p>
          <Button variant={plan.name === 'Anual' ? 'default' : 'outline'} disabled={!relationship || !!openOrder || orders.isLoading} onClick={() => setSelected(plan)}>Ver plano {plan.name.toLowerCase()}<ArrowRight size={16} /></Button>
        </article>)}
      </div>
      {catalog.isLoading && <p className="form-note">Carregando planos…</p>}
      {(catalog.error || orders.error) && <p role="alert">Não foi possível carregar os planos ou pedidos. <Button variant="link" onClick={() => { void catalog.refetch(); void orders.refetch(); }}>Tentar novamente</Button></p>}
      <p className="form-note mt-4">Pagamento por período, sem renovação automática. O acesso é ativado somente após confirmação.</p>
    </section>
    {openOrder && <section className="vip-section" aria-labelledby="vip-order-heading"><h2 id="vip-order-heading" className="mb-4">Seu pedido VIP</h2><VipCheckout key={openOrder.id} order={openOrder} /></section>}
    {!!orders.data?.some(o => o.status !== 'draft' && o.status !== 'submitted') && <section className="vip-section"><h2>Histórico de pagamentos</h2><div className="mt-4 space-y-3">{orders.data.filter(o => o.status !== 'draft' && o.status !== 'submitted').map(o => <div key={o.id} className="flex flex-wrap justify-between gap-2 border-b border-border pb-3"><div><strong>{reais(o.price_cents)} · {o.days} dias</strong><p className="form-note">{new Date(o.created_at).toLocaleDateString('pt-BR')}{o.review_note ? ` · ${o.review_note}` : ''}</p></div><span className="form-note">{o.revoked_at ? 'Estornado' : PAYMENT_LABELS[o.status]}</span></div>)}</div></section>}

    <section className="vip-section" aria-labelledby="vip-loyalty-heading">
      <div className="section-top"><div><p className="eyebrow">EVOLUÇÃO VIP</p><h2 id="vip-loyalty-heading">Cada mês, uma nova identidade</h2><p>Conheçam as peças e acompanhem os meses seguidos de VIP.</p></div></div>
      <div className="vip-loyalty">
        <div className="flex flex-wrap items-center justify-between gap-3"><strong>{current ? `${current.emoji} ${current.name}` : 'Sua jornada VIP começa no Bronze'}</strong><span className="form-note">{months} {months === 1 ? 'mês' : 'meses'} de VIP ativo</span></div>
        <progress className="vip-progress" value={Math.min(months, 6)} max={6} aria-label="Evolução nas seis coleções VIP" />
        <p className="form-note">{next ? `Próxima etapa: ${next.name}, no ${next.tier}º mês seguido de VIP.` : months >= 6 ? 'Vocês alcançaram a coleção Celestial.' : 'Ao ativar o VIP, vocês iniciam o primeiro mês da jornada.'}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {VIP_COLLECTIONS.map(c => <article className="vip-collection" key={c.key}>
          <span className="form-note">{c.tier}º mês · {c.name}</span>
          <MiniAvatar look={{ ...DEFAULT_LOOK, accessory: c.key }} className="vip-avatar" title={c.item} />
          <h3>{c.item}</h3>
          <p className={`flex items-center justify-center gap-1 text-xs ${months >= c.tier ? 'text-primary' : 'text-muted-foreground'}`}>{months >= c.tier ? <><Check size={14} /> Elegível</> : <><LockKeyhole size={14} /> Requer {c.tier} {c.tier === 1 ? 'mês' : 'meses'} VIP</>}</p>
        </article>)}
      </div>
      <Button asChild variant="outline" className="mt-4"><Link to="/cantinho"><Sparkles size={16} />Experimentar no meu avatar<ArrowRight size={16} /></Link></Button>
      <p className="form-note mt-3">O provador está no Cantinho, em “Personalizar meu avatar”. A assinatura e as moedas são separadas; esta tela não entrega itens automaticamente.</p>
    </section>

    <section className="vip-section" aria-labelledby="vip-universe-heading">
      <div className="section-top"><div><h2 id="vip-universe-heading">O universo de vocês</h2><p>As experiências já estão no app. A diferenciação entre grátis e VIP será ativada em uma próxima etapa.</p></div></div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="space-y-3"><Sofa className="text-primary" /><h3>Nosso Cantinho</h3><p className="form-note">Decoração, móveis e um espaço para compartilhar. No VIP, a foto do Quadro do casal fica nítida, iluminada e com moldura dourada no 3D.</p><Button asChild variant="link" className="px-0"><Link to="/cantinho">Visitar Cantinho<ArrowRight size={14} /></Link></Button></div>
        <div className="space-y-3"><Gift className="warning-text" /><h3>Presentes Misteriosos</h3><p className="form-note">Perguntas, caixas secretas e surpresas para o seu amor.</p><Button asChild variant="link" className="px-0"><Link to="/sugestoes-misteriosas">Abrir brincadeiras<ArrowRight size={14} /></Link></Button></div>
        <div className="space-y-3"><Gift className="text-primary" /><h3>Jornada Misteriosa</h3><p className="form-note">Exclusiva do VIP: experiências secretas com missões, caixas misteriosas, contagem regressiva e a Grande Revelação.</p><Button asChild variant="link" className="px-0"><Link to="/jornada-misteriosa">Conhecer a Jornada<ArrowRight size={14} /></Link></Button></div>
        <div className="space-y-3"><Sparkles className="text-primary" /><h3>Desafios com IA</h3><p className="form-note">No VIP, a Diversão a Dois cria desafios inéditos pensados para a área do relacionamento que mais pede carinho.</p><Button asChild variant="link" className="px-0"><Link to="/diversao">Ver Diversão a Dois<ArrowRight size={14} /></Link></Button></div>
        <div className="space-y-3"><ShieldCheck className="text-primary" /><h3>Um espaço privado</h3><p className="form-note">A história e os registros de vocês continuam privados. O plano não muda essa proteção.</p></div>
      </div>
    </section>
    <Modal open={selected !== null} onOpenChange={open => { if (!open) setSelected(null); }} title={`Casal VIP · ${selected?.name || ''}`} description="Uma assinatura para os dois parceiros.">
      <p className="vip-price">{reais(selected?.price_cents ?? 0)}</p><p className="form-note">{selected?.days} dias de VIP para o casal</p>
      <p className="text-sm text-muted-foreground">Escolham como pagar. Pix é conferido pelo administrador; o cartão é confirmado pelo Mercado Pago.</p>
      <div className="flex flex-wrap gap-3"><Button disabled={busy || !catalog.data?.pixAvailable} onClick={() => void begin('pix')}>Pagar com Pix</Button><Button variant="outline" disabled={busy} onClick={() => void begin('card')}>Cartão · Mercado Pago</Button></div>
    </Modal>
  </div>;
}