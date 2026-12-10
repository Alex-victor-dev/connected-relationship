import { describe, expect, it } from 'vitest';
import { canAddSuggestion, canSubmitSuggestions, clampTarget } from '@/lib/mystery';
describe('Cantinho das Sugestões', () => {
  it('só envia quando a quantidade pedida é atingida', () => {
    expect(canSubmitSuggestions(9, 10)).toBe(false);
    expect(canSubmitSuggestions(10, 10)).toBe(true);
  });
  it('não aceita sugestão além da quantidade nem nome vazio', () => {
    expect(canAddSuggestion(4, 4, 'Pizza')).toBe(false);
    expect(canAddSuggestion(3, 4, '   ')).toBe(false);
    expect(canAddSuggestion(3, 4, 'Pizza')).toBe(true);
  });
  it('quantidade personalizada fica entre 2 e 20', () => {
    expect(clampTarget(1)).toBe(2);
    expect(clampTarget(50)).toBe(20);
  });
});
import { canSendBoxes, shuffleBoxes } from '@/lib/mystery';
describe('Oficina de Presentes', () => {
  it('embaralhar sempre muda a ordem e mantém as mesmas caixas', () => {
    const order = ['a', 'b', 'c', 'd'];
    let seed = 0; const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let k = 0; k < 20; k++) { const s = shuffleBoxes(order, rand); expect(s).not.toEqual(order); expect([...s].sort()).toEqual(order); }
    expect(shuffleBoxes(['a', 'b'], () => 0.99)).toEqual(['b', 'a']);
  });
  it('só envia quando cada sugestão está numa caixa fechada', () => {
    expect(canSendBoxes(['a', 'b'], new Set(['a']), 2)).toBe(false);
    expect(canSendBoxes(['a', 'b'], new Set(['a', 'b']), 2)).toBe(true);
    expect(canSendBoxes(['a', 'a'], new Set(['a']), 2)).toBe(false);
  });
});
import { canAddSuggestion as canAdd2 } from '@/lib/mystery';
import { it as it2, expect as expect2 } from 'vitest';
it2('não aceita a mesma sugestão duas vezes, ignorando maiúsculas e espaços', () => {
  expect2(canAdd2(1, 4, '  pizza ', ['Pizza'])).toBe(false);
  expect2(canAdd2(1, 4, 'Sushi', ['Pizza'])).toBe(true);
});
