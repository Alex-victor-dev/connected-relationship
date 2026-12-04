/** Fridge note look configuration; unknown stored values fall back to safe defaults. */
export const NOTE_COLORS = [
  { key: 'yellow', label: 'Amarelo', bg: '#fde68a', ink: '#3b2f05' },
  { key: 'pink', label: 'Rosa', bg: '#fbcfe8', ink: '#4a0f2c' },
  { key: 'blue', label: 'Azul', bg: '#bfdbfe', ink: '#0c2448' },
  { key: 'green', label: 'Verde', bg: '#bbf7d0', ink: '#08361b' },
] as const;
export const MAGNETS = [
  { key: 'heart', emoji: '❤️', label: 'Coração' },
  { key: 'star', emoji: '⭐', label: 'Estrela' },
  { key: 'flower', emoji: '🌸', label: 'Flor' },
  { key: 'robot', emoji: '🤖', label: 'Robô' },
] as const;
export type NoteColor = (typeof NOTE_COLORS)[number]['key'];
export type Magnet = (typeof MAGNETS)[number]['key'];
export const NOTE_MAX = 200;
export const noteColor = (k?: string | null) => NOTE_COLORS.find(c => c.key === k) ?? NOTE_COLORS[0];
export const magnet = (k?: string | null) => MAGNETS.find(m => m.key === k) ?? MAGNETS[0];
/** Stable slight tilt per note so the fridge looks hand-placed. */
export function noteTilt(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (Math.abs(h) % 7) - 3;
}
export function validNote(body: string) {
  const t = body.trim();
  return t.length > 0 && t.length <= NOTE_MAX;
}
