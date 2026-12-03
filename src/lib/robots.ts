export type RobotDef = { slot: number; key: string; label: string; name: string };
// Stable slots preserve saved gifts; append new colours rather than reordering.
export const ROBOTS: RobotDef[] = [
  { slot: 0, key: 'pink', label: 'Rosa', name: 'Bibi' },
  { slot: 1, key: 'red', label: 'Vermelho', name: 'Faísca' },
  { slot: 2, key: 'orange', label: 'Laranja', name: 'Tico' },
  { slot: 3, key: 'green', label: 'Verde', name: 'Broto' },
  { slot: 4, key: 'blue', label: 'Azul', name: 'Nino' },
  { slot: 5, key: 'yellow', label: 'Amarelo', name: 'Sol' },
  { slot: 6, key: 'black', label: 'Preto', name: 'Noir' },
  { slot: 7, key: 'brown', label: 'Marrom', name: 'Cacau' },
  { slot: 8, key: 'white', label: 'Branco', name: 'Nuvem' },
];
export const robotBySlot = (slot: number | null | undefined) => ROBOTS.find(r => r.slot === slot);
export type ExchangePhase = 'waiting' | 'selecting' | 'confirming' | 'exchanging' | 'complete' | 'cancelled';
export type SharedGift = { slot: number; name: string; message: string; photo_path: string | null };
export type ExchangeState = {
  id: string; phase: ExchangePhase; slot: number | null; completed: number[]; colors: number[];
  isHost: boolean; proposedByMe: boolean | null; mySent: boolean; otherSent: boolean;
  myOpened: boolean; otherOpened: boolean; myReady: boolean; otherReady: boolean;
  gift: SharedGift | null; received: SharedGift[];
};
/** Which step each partner may take; the database enforces the same rules. */
export function exchangePermissions(s: Pick<ExchangeState, 'phase' | 'mySent' | 'otherSent' | 'myOpened' | 'otherOpened' | 'myReady' | 'proposedByMe' | 'isHost'>) {
  const active = s.phase === 'exchanging';
  return {
    accept: s.phase === 'waiting' && !s.isHost,
    choose: s.phase === 'selecting',
    confirm: s.phase === 'confirming' && s.proposedByMe === false,
    send: active && !s.mySent,
    open: active && s.mySent && s.otherSent && !s.myOpened,
    ready: active && s.myOpened && s.otherOpened && !s.myReady,
  };
}
