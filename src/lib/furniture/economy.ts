/** Economy contract for owned units. The database enforces it (Entrega 4); these pure rules keep UI and server in step. */
export const RESALE_RATE = 0.5;
/** Coins returned when a unit is sold: half of what the couple actually paid, rounded down so coins can never grow. */
export function resaleRefund(costPaid: number): number {
  if (!Number.isFinite(costPaid) || costPaid <= 0) return 0;
  return Math.floor(costPaid * RESALE_RATE);
}
/** A sale is a proposal the partner must approve; the idempotency key makes retries harmless. */
export type SaleProposal = { instanceId: string; costPaid: number; refund: number; proposedBy: string; idempotencyKey: string; status: 'proposed' | 'sold' | 'declined' };
export function proposeSale(instanceId: string, costPaid: number, proposedBy: string, idempotencyKey: string): SaleProposal {
  return { instanceId, costPaid, refund: resaleRefund(costPaid), proposedBy, idempotencyKey, status: 'proposed' };
}
/** Only the partner who did not propose may approve, and only once. */
export function canApproveSale(p: SaleProposal, userId: string): boolean {
  return p.status === 'proposed' && p.proposedBy !== userId;
}
