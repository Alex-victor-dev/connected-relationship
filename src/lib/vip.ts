export type CouplePlan = { subscription_plan?: string | null; subscription_valid_until?: string | null };

/** Um plano vale para os dois: VIP só enquanto a validade estiver no futuro. */
export function isVip(rel: CouplePlan | null | undefined, now: Date = new Date()): boolean {
  if (!rel || rel.subscription_plan !== 'vip' || !rel.subscription_valid_until) return false;
  return new Date(rel.subscription_valid_until).getTime() > now.getTime();
}

/** Dias restantes de VIP (0 quando grátis ou vencido). */
export function vipDaysLeft(rel: CouplePlan | null | undefined, now: Date = new Date()): number {
  if (!isVip(rel, now)) return 0;
  return Math.ceil((new Date(rel!.subscription_valid_until!).getTime() - now.getTime()) / 86_400_000);
}

export type CouplePlanFull = CouplePlan & { subscription_started_at?: string | null };
/** Meses seguidos de VIP, contando o mês atual (0 quando não é VIP). Igual a vip_months no servidor. */
export function vipMonths(rel: CouplePlanFull | null | undefined, now: Date = new Date()): number {
  if (!isVip(rel, now) || !rel!.subscription_started_at) return 0;
  const s = new Date(rel!.subscription_started_at);
  let m = (now.getUTCFullYear() - s.getUTCFullYear()) * 12 + now.getUTCMonth() - s.getUTCMonth();
  if (now.getUTCDate() < s.getUTCDate()) m -= 1;
  return Math.max(0, m) + 1;
}
export const VIP_COLLECTIONS = [
  { tier: 1, key: 'vip_laurel', emoji: '🥉', name: 'VIP Bronze', item: 'Louros da Nobreza' },
  { tier: 2, key: 'vip_moon', emoji: '🥈', name: 'VIP Prata', item: 'Tiara Lunar' },
  { tier: 3, key: 'vip_crown', emoji: '🥇', name: 'VIP Ouro', item: 'Coroa da Realeza' },
  { tier: 4, key: 'vip_crystal', emoji: '💎', name: 'VIP Diamante', item: 'Coroa de Cristal' },
  { tier: 5, key: 'vip_imperial', emoji: '👑', name: 'VIP Imperial', item: 'Coroa do Império' },
  { tier: 6, key: 'vip_halo', emoji: '🌌', name: 'VIP Celestial', item: 'Auréola Cósmica' },
] as const;
export const canWearVip = (key: string, months: number) => { const c = VIP_COLLECTIONS.find(v => v.key === key); return !c || months >= c.tier; };
