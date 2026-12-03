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
export type SharedGift = { slot: number; name: string; message: string; photo_path: string | null; reaction?: string | null };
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

export type RobotSkin = 'classic' | 'feminine' | 'masculine' | 'cute' | 'gamer';
export type RobotAccessory = 'none' | 'bow' | 'cap' | 'crown' | 'glasses' | 'heart' | 'flower' | 'headphones';
export const SKINS: { key: RobotSkin; label: string; hint: string }[] = [
  { key: 'classic', label: 'Clássico', hint: 'O robô de blocos original' },
  { key: 'feminine', label: 'Feminina', hint: 'Cílios, bochechas e traços suaves' },
  { key: 'masculine', label: 'Masculino', hint: 'Sobrancelhas marcadas e cabeça quadrada' },
  { key: 'cute', label: 'Fofinho', hint: 'Olhos brilhantes e cabeça redonda' },
  { key: 'gamer', label: 'Gamer', hint: 'Viseira futurista iluminada' },
];
export const ACCESSORIES: { key: RobotAccessory; label: string }[] = [
  { key: 'none', label: 'Nenhum' }, { key: 'bow', label: 'Laço' }, { key: 'cap', label: 'Boné' },
  { key: 'crown', label: 'Coroa' }, { key: 'glasses', label: 'Óculos' }, { key: 'heart', label: 'Coração' },
  { key: 'flower', label: 'Flor' }, { key: 'headphones', label: 'Fone' },
];
export type RobotStyle = { slot: number; nickname: string; skin: string; accessory: string };
/** Falls back to the default robot look when a saved value is unknown or missing. */
export function resolveStyle(robot: RobotDef, style?: Partial<RobotStyle> | null) {
  const skin = (SKINS.some(s => s.key === style?.skin) ? style?.skin : 'classic') as RobotSkin;
  const accessory = (ACCESSORIES.some(a => a.key === style?.accessory) ? style?.accessory : 'none') as RobotAccessory;
  const nickname = style?.nickname?.trim().slice(0, 24) ?? '';
  return { skin, accessory, name: nickname || robot.name };
}

export type GiftReaction = 'celebrate' | 'kiss' | 'love' | 'wink';
export const REACTIONS: { key: GiftReaction; label: string; emoji: string }[] = [
  { key: 'celebrate', label: 'Comemorando', emoji: '🎉' },
  { key: 'kiss', label: 'Mandando beijo', emoji: '😘' },
  { key: 'love', label: 'Apaixonado', emoji: '😍' },
  { key: 'wink', label: 'Piscadinha', emoji: '😉' },
];
/** Unknown or missing reactions fall back to the celebration. */
export const resolveReaction = (r?: string | null): GiftReaction => (REACTIONS.some(x => x.key === r) ? r : 'celebrate') as GiftReaction;
