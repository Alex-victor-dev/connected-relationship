import { z } from 'zod';
import { exactPaymentAmount } from '@/lib/vip-payments';
const paymentSchema = z.object({ id: z.union([z.number(), z.string()]), external_reference: z.string().uuid().nullable(), status: z.string(), transaction_amount: z.number(), currency_id: z.string() });
export class MercadoRequestError extends Error { constructor(public status: number) { super(`Mercado Pago recusou a solicitação (${status}). Tente novamente mais tarde.`); } }
export async function mercadoRequest(path: string, body?: unknown, key?: string) {
  const token = process.env['LOVABLE_API_KEY'];
  const connection = process.env['MERCADOPAGO_CONNECTION_KEY'];
  if (!token || !connection) throw new Error('Mercado Pago não está configurado.');
  const response = await fetch(`https://connector-gateway.lovable.dev/mercadopago/${path}`, {
    method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, 'X-Connection-Api-Key': connection, 'Content-Type': 'application/json', ...(key ? { 'X-Idempotency-Key': key } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 404) return null;
  if (!response.ok) { const detail = await response.text(); console.error('Mercado Pago request failed', response.status, detail.slice(0, 500)); throw new MercadoRequestError(response.status); }
  return response.json() as Promise<unknown>;
}
export async function confirmMercadoPayment(id: string, expectedOrder?: string) {
  if (!/^\d{1,30}$/.test(id)) return false;
  const raw = await mercadoRequest(`v1/payments/${id}`);
  if (!raw) return false;
  const parsed = paymentSchema.safeParse(raw);
  if (!parsed.success) return false;
  const payment = parsed.data;
  if (!payment.external_reference || (expectedOrder && expectedOrder !== payment.external_reference)) return false;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const stored = await supabaseAdmin.from('vip_payment_orders').select('price_cents').eq('id', payment.external_reference).maybeSingle();
  if (stored.error) throw new Error('Não foi possível consultar a assinatura.');
  if (!stored.data || !exactPaymentAmount(payment.transaction_amount, stored.data.price_cents, payment.currency_id)) return false;
  const result = await supabaseAdmin.rpc('confirm_card_vip_payment', { _id: payment.external_reference, _payment: String(payment.id), _cents: Math.round(payment.transaction_amount * 100), _currency: payment.currency_id, _status: payment.status });
  if (result.error) throw new Error('Não foi possível confirmar a assinatura.');
  return result.data;
}
