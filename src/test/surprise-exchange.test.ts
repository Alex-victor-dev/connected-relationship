import { describe, it, expect } from 'vitest';
import { exchangePermissions } from '@/lib/robots';
const base = { phase: 'exchanging' as const, mySent: true, otherSent: false, myOpened: false, otherOpened: false, myReady: false, proposedByMe: null, isHost: true };
describe('troca a dois', () => {
  it('ninguém abre antes de os dois enviarem', () => { expect(exchangePermissions(base).open).toBe(false); expect(exchangePermissions({ ...base, otherSent: true }).open).toBe(true); });
  it('ninguém avança antes de os dois abrirem', () => { expect(exchangePermissions({ ...base, otherSent: true, myOpened: true }).ready).toBe(false); });
  it('quem escolheu a cor não confirma sozinho', () => { expect(exchangePermissions({ ...base, phase: 'confirming', proposedByMe: true }).confirm).toBe(false); });
});
