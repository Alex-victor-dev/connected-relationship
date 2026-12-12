import { describe, expect, it } from 'vitest';
import { receiptError, validCardUrl, reais } from '@/lib/vip-payments';
describe('Pagamento VIP', () => {
  it('exibe R$ 29,99 sem multiplicar pelo número de parceiros', () => { expect(reais(2999).replace(/\s/g, '')).toBe('R$29,99'); });
  it('aceita comprovante até 5 MB e rejeita acima disso', () => { expect(receiptError({ size: 5242880, type: 'application/pdf' })).toBeNull(); expect(receiptError({ size: 5242881, type: 'application/pdf' })).not.toBeNull(); });
  it('rejeita arquivos executáveis e vazios', () => { expect(receiptError({ size: 12, type: 'application/javascript' })).not.toBeNull(); expect(receiptError({ size: 0, type: 'image/png' })).not.toBeNull(); });
  it('aceita somente checkout HTTPS da Kiwify', () => { expect(validCardUrl('https://pay.kiwify.com.br/abc')).toBe(true); expect(validCardUrl('https://pay.kiwify.com.br.evil.test/abc')).toBe(false); expect(validCardUrl('javascript:alert(1)')).toBe(false); expect(validCardUrl('https://evil@pay.kiwify.com.br/abc')).toBe(false); });
});
