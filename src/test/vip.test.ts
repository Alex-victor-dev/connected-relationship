import { describe, expect, it } from 'vitest';
import { isVip, vipDaysLeft } from '@/lib/vip';
const now = new Date('2026-12-12T00:00:00Z');
describe('Casal VIP', () => {
  it('é VIP enquanto a validade estiver no futuro', () => {
    expect(isVip({ subscription_plan: 'vip', subscription_valid_until: '2027-01-11T00:00:00Z' }, now)).toBe(true);
    expect(vipDaysLeft({ subscription_plan: 'vip', subscription_valid_until: '2027-01-11T00:00:00Z' }, now)).toBe(30);
  });
  it('volta ao grátis quando a validade vence', () => {
    expect(isVip({ subscription_plan: 'vip', subscription_valid_until: '2026-12-11T00:00:00Z' }, now)).toBe(false);
  });
  it('plano grátis nunca é VIP', () => {
    expect(isVip({ subscription_plan: 'free', subscription_valid_until: '2027-12-01T00:00:00Z' }, now)).toBe(false);
  });
});
