import { describe, it, expect } from 'vitest';
import { exchangePermissions } from '@/lib/robots';
const base = { phase: 'exchanging' as const, mySent: true, otherSent: false, myOpened: false, otherOpened: false, myReady: false, proposedByMe: null, isHost: true };
describe('troca a dois', () => {
  it('ninguém abre antes de os dois enviarem', () => { expect(exchangePermissions(base).open).toBe(false); expect(exchangePermissions({ ...base, otherSent: true }).open).toBe(true); });
  it('ninguém avança antes de os dois abrirem', () => { expect(exchangePermissions({ ...base, otherSent: true, myOpened: true }).ready).toBe(false); });
  it('quem escolheu a cor não confirma sozinho', () => { expect(exchangePermissions({ ...base, phase: 'confirming', proposedByMe: true }).confirm).toBe(false); });
});

import { resolveStyle, ROBOTS as R } from '@/lib/robots';
describe('robot customization', () => {
  it('uses the nickname when set and the default name otherwise', () => {
    expect(resolveStyle(R[0]!, { nickname: 'Princesa' }).name).toBe('Princesa');
    expect(resolveStyle(R[0]!, { nickname: '  ' }).name).toBe('Bibi');
  });
  it('falls back to the classic look for unknown skins', () => {
    expect(resolveStyle(R[0]!, { skin: 'xyz', accessory: 'bow' })).toMatchObject({ skin: 'classic', accessory: 'bow' });
  });
});

import { resolveReaction } from '@/lib/robots';
describe('resolveReaction', () => {
  it('keeps a chosen reaction and falls back to celebrating', () => {
    expect(resolveReaction('kiss')).toBe('kiss');
    expect(resolveReaction(null)).toBe('celebrate');
    expect(resolveReaction('dance')).toBe('celebrate');
  });
});
