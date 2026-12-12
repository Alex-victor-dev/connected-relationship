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

import { canWearVip, vipMonths } from '@/lib/vip';
describe('Coleções VIP', () => {
  const rel = { subscription_plan: 'vip', subscription_valid_until: '2027-06-01T00:00:00Z', subscription_started_at: '2026-10-12T00:00:00Z' };
  it('cada mês seguido de VIP libera uma coleção', () => {
    expect(vipMonths(rel, now)).toBe(3);
    expect(canWearVip('vip_crown', 3)).toBe(true);
    expect(canWearVip('vip_crystal', 3)).toBe(false);
  });
  it('sem VIP nenhuma coleção é liberada, itens comuns sempre', () => {
    expect(vipMonths({ ...rel, subscription_valid_until: '2026-12-01T00:00:00Z' }, now)).toBe(0);
    expect(canWearVip('vip_laurel', 0)).toBe(false);
    expect(canWearVip('tiara', 0)).toBe(true);
  });
});
