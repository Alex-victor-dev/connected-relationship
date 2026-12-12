import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { validCardUrl } from '@/lib/vip-payments';
export const cardCheckout = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ orderId: z.string().uuid() })).handler(async ({ data, context }) => {
  const result = await context.supabase.from('vip_payment_orders').select('*').eq('id', data.orderId).single();
  const order = result.data;
  if (result.error || !order || order.requested_by !== context.userId || order.method !== 'card' || order.status !== 'draft') throw new Error('Pedido indisponível.');
  if (order.mp_checkout_url && validCardUrl(order.mp_checkout_url)) return order.mp_checkout_url;
  const reserved = await context.supabase.rpc('reserve_vip_card_checkout', { _id: order.id });
  if (reserved.error) throw new Error('Pedido indisponível.');
  const { mercadoRequest, MercadoRequestError } = await import('@/lib/mercadopago.server');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const origin = 'https://connected-relationship.lovable.app';
  let raw: unknown;
  try { raw = await mercadoRequest('checkout/preferences', {
    items: [{ id: order.id, title: `Nosso Relacionamento · Casal VIP · ${order.days} dias`, quantity: 1, unit_price: order.price_cents / 100, currency_id: 'BRL' }],
    external_reference: order.id, notification_url: `${origin}/api/public/mercadopago-webhook`,
    back_urls: { success: `${origin}/vip`, pending: `${origin}/vip`, failure: `${origin}/vip` }, auto_return: 'approved',
    payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'bank_transfer' }], installments: 1 },
  }, `vip-${order.id}-${reserved.data}`); } catch (error) {
    if (error instanceof MercadoRequestError && error.status >= 400 && error.status < 500 && error.status !== 429) {
      await supabaseAdmin.from('vip_payment_orders').update({ mp_attempt: reserved.data + 1 }).eq('id', order.id).eq('mp_attempt', reserved.data);
    }
    throw error;
  }
  const preference = z.object({ id: z.string(), init_point: z.string().url() }).parse(raw);
  if (!validCardUrl(preference.init_point)) throw new Error('Checkout inválido.');
  const saved = await supabaseAdmin.from('vip_payment_orders').update({ mp_preference_id: preference.id, mp_checkout_url: preference.init_point }).eq('id', order.id).eq('status', 'draft');
  if (saved.error) throw new Error('Não foi possível preparar o pagamento.');
  return preference.init_point;
});
export const checkCardPayment = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ orderId: z.string().uuid() })).handler(async ({ data, context }) => {
  const result = await context.supabase.from('vip_payment_orders').select('id, method').eq('id', data.orderId).single();
  if (result.error || !result.data || result.data.method !== 'card') throw new Error('Pedido indisponível.');
  const { mercadoRequest, confirmMercadoPayment } = await import('@/lib/mercadopago.server');
  const found = z.object({ results: z.array(z.object({ id: z.union([z.string(), z.number()]) })) }).parse(await mercadoRequest(`v1/payments/search?external_reference=${encodeURIComponent(data.orderId)}&sort=date_created&criteria=desc&limit=10`));
  let confirmed = false;
  for (const payment of found.results) if (await confirmMercadoPayment(String(payment.id), data.orderId)) confirmed = true;
  return confirmed;
});
