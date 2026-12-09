import { HAIR_COLORS, OUTFIT_COLORS, SKIN_TONES, type AvatarLook } from '@/lib/avatars';

/** Colours (hex numbers) for the 3D avatar parts, derived only from the saved look. */
export function avatarPalette(look: AvatarLook) {
  const hex = (c: string) => parseInt(c.slice(1), 16);
  const pants = look.outfit === 'pajama' ? OUTFIT_COLORS[look.outfit_color] : look.outfit === 'work' ? '#2b2f3a' : '#3b4a6b';
  return { skin: hex(SKIN_TONES[look.skin]), hair: hex(HAIR_COLORS[look.hair_color]), shirt: hex(OUTFIT_COLORS[look.outfit_color]), pants: hex(pants) };
}

/** Hair volume per style: [width, height, depth] multipliers over the head size. */
export function hairShape(look: AvatarLook): [number, number, number] {
  switch (look.hair) {
    case 'buzz': return [1.02, 0.35, 1.02];
    case 'long': return [1.12, 1.5, 1.15];
    case 'curly': return [1.3, 0.9, 1.3];
    case 'bun': return [1.06, 0.55, 1.06];
    case 'wavy': return [1.15, 1.1, 1.15];
    default: return [1.08, 0.55, 1.08];
  }
}

/** Shared check used before mounting the 3D scene. */
export function supportsWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') ?? c.getContext('webgl')); } catch { return false; }
}
