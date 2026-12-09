import { describe, expect, it } from 'vitest';
import { FURNITURE } from '@/lib/furniture/catalog';
import { canAffordUpgrade, nextUpgrade } from '@/lib/furniture/economy';
import { rawLayoutFor } from '@/lib/furniture/layout';

describe('aprimoramento de móveis', () => {
  it('cama Casal sobe para Queen por 250 moedas e para no Imperial', () => {
    expect(nextUpgrade(FURNITURE["bed"]!, 1).next).toMatchObject({ label: 'Queen', cost: 250 });
    expect(nextUpgrade(FURNITURE["bed"]!, 4).next).toBeNull();
  });
  it('só aprimora com saldo suficiente', () => {
    expect(canAffordUpgrade(249, 250)).toBe(false);
    expect(canAffordUpgrade(250, 250)).toBe(true);
  });
  it('nível salvo aparece no móvel e nível inválido volta ao 1', () => {
    expect(rawLayoutFor('quarto', [], { 'builtin:quarto:bed': 3 }).find(i => i.id === 'builtin:quarto:bed')?.level).toBe(3);
    expect(rawLayoutFor('quarto', [], { 'builtin:quarto:bed': 9 }).find(i => i.id === 'builtin:quarto:bed')?.level).toBe(1);
  });
});
