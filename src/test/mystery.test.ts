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
