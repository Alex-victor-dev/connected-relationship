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
export function canAddSuggestion(count: number, target: number, name: string) { return count < target && name.trim().length > 0 && name.trim().length <= 80; }
