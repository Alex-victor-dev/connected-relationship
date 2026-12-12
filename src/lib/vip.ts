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
