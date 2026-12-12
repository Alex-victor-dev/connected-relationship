export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
export function receiptError(file: { size: number; type: string }) {
  if (!RECEIPT_TYPES.includes(file.type)) return 'Envie uma imagem JPG, PNG ou um PDF.';
  if (file.size <= 0 || file.size > RECEIPT_MAX_BYTES) return 'O comprovante deve ter até 5 MB e não pode estar vazio.';
  return null;
}
export function reais(cents: number) { return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
export function exactPaymentAmount(amount: number, expectedCents: number, currency: string) {
  return currency === 'BRL' && Number.isFinite(amount) && Math.abs(amount * 100 - expectedCents) < 0.000001;
}
export function validCardUrl(value: string) {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && ['www.mercadopago.com.br', 'mercadopago.com.br'].includes(url.hostname) && !url.username && !url.password && !url.port; } catch { return false; }
}
export const PAYMENT_LABELS: Record<string, string> = { draft: 'Aguardando comprovante', submitted: 'Em análise', approved: 'Aprovado', rejected: 'Não confirmado', cancelled: 'Cancelado' };
