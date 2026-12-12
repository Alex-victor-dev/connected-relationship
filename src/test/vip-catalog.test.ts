import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: mocks }));
import { adminVipSettingsQuery, vipCatalogQuery } from '@/services/vip-payments';

describe('Privacidade da configuração Pix', () => {
  beforeEach(() => vi.clearAllMocks());
  it('catálogo comum consulta só disponibilidade, sem ler a configuração', async () => {
    const plans = [{ key: 'monthly', price_cents: 2999, days: 30 }];
    mocks.from.mockReturnValue({ select: () => ({ order: async () => ({ data: plans, error: null }) }) });
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    const result = await (vipCatalogQuery.queryFn as () => Promise<unknown>)();
    expect(mocks.from.mock.calls).toEqual([['vip_payment_plans']]);
    expect(mocks.rpc).toHaveBeenCalledWith('is_pix_available');
    expect(result).toEqual({ plans, pixAvailable: true });
  });
  it('consulta administrativa usa um cache separado e lê a configuração', async () => {
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ single: async () => ({ data: { pix_key: 'test-only' }, error: null }) }) }) });
    const result = await (adminVipSettingsQuery.queryFn as () => Promise<unknown>)();
    expect(mocks.from).toHaveBeenCalledWith('vip_payment_settings');
    expect(adminVipSettingsQuery.queryKey).not.toEqual(vipCatalogQuery.queryKey);
    expect(result).toEqual({ pix_key: 'test-only' });
  });
});