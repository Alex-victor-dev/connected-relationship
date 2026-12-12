import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Row } from '@/services/relationship';
import { receiptError } from '@/lib/vip-payments';
export type VipPlan = Row<'vip_payment_plans'>;
export type VipOrder = Row<'vip_payment_orders'>;
export const vipCatalogQuery = queryOptions({ queryKey: ['vip-catalog'], queryFn: async () => {
  const [plans, availability] = await Promise.all([supabase.from('vip_payment_plans').select('*').order('days'), supabase.rpc('is_pix_available')]);
  if (plans.error) throw plans.error; if (availability.error) throw availability.error;
  return { plans: plans.data, pixAvailable: availability.data };
} });
export const adminVipSettingsQuery = queryOptions({ queryKey: ['admin-vip-settings'], queryFn: async () => {
  const result = await supabase.from('vip_payment_settings').select('pix_key').eq('id', true).single();
  if (result.error) throw result.error; return result.data;
} });
export function vipOrdersQuery(relationshipId: string) { return queryOptions({ queryKey: ['vip-orders', relationshipId], queryFn: async () => {
  const result = await supabase.from('vip_payment_orders').select('*').eq('relationship_id', relationshipId).order('created_at', { ascending: false }).limit(30);
  if (result.error) throw result.error; return result.data;
} }); }
export const adminVipOrdersQuery = queryOptions({ queryKey: ['admin-vip-orders'], queryFn: async () => {
  const result = await supabase.from('vip_payment_orders').select('*, relationships(name), profiles!vip_payment_orders_requested_by_fkey(name)').eq('status', 'submitted').order('created_at').limit(50);
  if (result.error) throw result.error; return result.data;
} });
export async function startVipOrder(relationshipId: string, planKey: string) {
  const result = await supabase.rpc('create_vip_payment', { _rel: relationshipId, _plan: planKey });
  if (result.error) throw result.error; return result.data;
}
export async function sendVipReceipt(order: VipOrder, file: File) {
  const validation = receiptError(file); if (validation) throw new Error(validation);
  const extension = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
  const path = `${order.requested_by}/${order.id}/${crypto.randomUUID()}.${extension}`;
  const uploaded = await supabase.storage.from('vip-receipts').upload(path, file, { contentType: file.type, upsert: false });
  if (uploaded.error) throw uploaded.error;
  const result = await supabase.rpc('submit_vip_receipt', { _id: order.id, _path: path });
  if (result.error) throw result.error;
}
export async function receiptUrl(path: string) {
  const result = await supabase.storage.from('vip-receipts').createSignedUrl(path, 120);
  if (result.error) throw result.error; return result.data.signedUrl;
}
