import { describe, expect, it } from 'vitest';
import { receiptError, validCardUrl, reais, exactPaymentAmount } from '@/lib/vip-payments';
describe('Pagamento VIP', () => {
  it('exibe R$ 29,99 sem multiplicar pelo número de parceiros', () => { expect(reais(2999).replace(/\s/g, '')).toBe('R$29,99'); });
  it('confirma apenas o valor exato em reais', () => { expect(exactPaymentAmount(29.99, 2999, 'BRL')).toBe(true); expect(exactPaymentAmount(29.9901, 2999, 'BRL')).toBe(false); expect(exactPaymentAmount(29.98, 2999, 'BRL')).toBe(false); expect(exactPaymentAmount(29.99, 2999, 'USD')).toBe(false); });
  it('aceita comprovante até 5 MB e rejeita acima disso', () => { expect(receiptError({ size: 5242880, type: 'application/pdf' })).toBeNull(); expect(receiptError({ size: 5242881, type: 'application/pdf' })).not.toBeNull(); });
  it('rejeita arquivos executáveis e vazios', () => { expect(receiptError({ size: 12, type: 'application/javascript' })).not.toBeNull(); expect(receiptError({ size: 0, type: 'image/png' })).not.toBeNull(); });
  it('aceita somente checkout HTTPS do Mercado Pago', () => { expect(validCardUrl('https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=abc')).toBe(true); expect(validCardUrl('https://mercadopago.com.br.evil.test/abc')).toBe(false); expect(validCardUrl('javascript:alert(1)')).toBe(false); expect(validCardUrl('https://evil@mercadopago.com.br/abc')).toBe(false); });
});
