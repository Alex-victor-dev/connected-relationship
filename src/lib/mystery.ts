/** Cantinho das Sugestões: one shared mechanic for every question theme. */
export const MYSTERY_QUESTIONS = [
  { emoji: '🍔', text: 'O que vamos comer hoje?' },
  { emoji: '📍', text: 'Para onde vamos hoje?' },
  { emoji: '🎁', text: 'Qual presente você gostaria de ganhar?' },
  { emoji: '🍫', text: 'Qual sobremesa você gostaria de comer?' },
  { emoji: '🍿', text: 'O que vamos assistir hoje?' },
  { emoji: '❤️', text: 'O que vamos fazer juntos?' },
] as const;
export const MYSTERY_COUNTS = [2, 4, 6, 8, 10] as const;
export const MYSTERY_MIN = 2;
export const MYSTERY_MAX = 20;
export const MYSTERY_STATUS: Record<string, string> = {
  awaiting_suggestions: 'Aguardando sugestões', preparing: 'Preparando presentes', awaiting_choice: 'Aguardando escolha',
  chosen: 'Surpresa escolhida', done: 'Realizada', cancelled: 'Cancelada',
};
export function clampTarget(n: number) { return Math.min(MYSTERY_MAX, Math.max(MYSTERY_MIN, Math.round(n) || MYSTERY_MIN)); }
/** Suggestions can be sent only when exactly the requested amount was added. */
export function canSubmitSuggestions(count: number, target: number) { return count === target; }
export const sameSuggestion = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** A suggestion is valid while under the target, 1-80 chars and not repeated (case/space-insensitive). */
export function canAddSuggestion(count: number, target: number, name: string, existing: readonly string[] = []) { return count < target && name.trim().length > 0 && name.trim().length <= 80 && !existing.some(e => sameSuggestion(e, name)); }
/** Shuffles box positions; with 2+ boxes the result always differs from the input. */
export function shuffleBoxes<T>(order: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...order];
  if (out.length < 2) return out;
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const a = out[i] as T; out[i] = out[j] as T; out[j] = a; }
  if (out.every((x, i) => x === order[i])) out.push(out.shift() as T);
  return out;
}
/** Every suggestion must sit in exactly one closed box before sending. */
export function canSendBoxes(order: readonly string[], packed: ReadonlySet<string>, target: number) {
  return order.length === target && new Set(order).size === target && order.every(id => packed.has(id));
}
export const MYSTERY_ACTIVE = ['awaiting_suggestions', 'preparing', 'awaiting_choice', 'chosen'];
