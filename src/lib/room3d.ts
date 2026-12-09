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

// ---- Navigation (pure): floor bounds, furniture volumes, grid A* and sliding collision ----
export type Box2 = { minX: number; maxX: number; minZ: number; maxZ: number };
export type P2 = { x: number; z: number };
export const FLOOR: Box2 = { minX: -3.85, maxX: 3.9, minZ: -3.85, maxZ: 3.9 };
/** Solid volumes on the floor (sofa, plant, lamp). The rug is walkable, so it is not listed. */
export const OBSTACLES: Box2[] = [
  { minX: -1.05, maxX: 1.85, minZ: -3.1, maxZ: -2.1 },
  { minX: -3.5, maxX: -2.9, minZ: -3.5, maxZ: -2.9 },
  { minX: 2.85, maxX: 3.15, minZ: -3.15, maxZ: -2.85 },
];
export const AVATAR_RADIUS = 0.25;
export const WALK_SPEED = 1.6;
export const RUN_SPEED = 3.4;

export function blocked(p: P2, r = AVATAR_RADIUS): boolean {
  if (p.x - r < FLOOR.minX || p.x + r > FLOOR.maxX || p.z - r < FLOOR.minZ || p.z + r > FLOOR.maxZ) return true;
  return OBSTACLES.some(o => p.x + r > o.minX && p.x - r < o.maxX && p.z + r > o.minZ && p.z - r < o.maxZ);
}

/** Moves by (dx,dz); when the full step hits something, slides along whichever axis is free. */
export function slide(p: P2, dx: number, dz: number): P2 {
  const full = { x: p.x + dx, z: p.z + dz };
  if (!blocked(full)) return full;
  const onX = { x: p.x + dx, z: p.z };
  if (dx && !blocked(onX)) return onX;
  const onZ = { x: p.x, z: p.z + dz };
  if (dz && !blocked(onZ)) return onZ;
  return p;
}

const CELL = 0.25;
const toCell = (v: number, min: number) => Math.round((v - min) / CELL);
/** A* over a 0.25 grid with 8 directions (no corner cutting). Returns world waypoints, or [] if unreachable. */
export function findPath(from: P2, to: P2): P2[] {
  const cols = Math.floor((FLOOR.maxX - FLOOR.minX) / CELL) + 1, rows = Math.floor((FLOOR.maxZ - FLOOR.minZ) / CELL) + 1;
  const world = (c: number, r: number): P2 => ({ x: FLOOR.minX + c * CELL, z: FLOOR.minZ + r * CELL });
  const free = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && !blocked(world(c, r));
  let [tc, tr] = [toCell(to.x, FLOOR.minX), toCell(to.z, FLOOR.minZ)];
  if (!free(tc, tr)) { // snap a tap on furniture to the nearest free cell
    let best: [number, number] | null = null, bd = Infinity;
    for (let dc = -6; dc <= 6; dc++) for (let dr = -6; dr <= 6; dr++) { const d = dc * dc + dr * dr; if (d < bd && free(tc + dc, tr + dr)) { bd = d; best = [tc + dc, tr + dr]; } }
    if (!best) return []; [tc, tr] = best;
  }
  const sc = toCell(from.x, FLOOR.minX), sr = toCell(from.z, FLOOR.minZ);
  const key = (c: number, r: number) => r * cols + c;
  const h = (c: number, r: number) => Math.hypot(c - tc, r - tr);
  const g = new Map<number, number>([[key(sc, sr), 0]]), came = new Map<number, number>();
  const open = new Map<number, number>([[key(sc, sr), h(sc, sr)]]);
  while (open.size) {
    let cur = -1, cf = Infinity; open.forEach((f, k) => { if (f < cf) { cf = f; cur = k; } });
    open.delete(cur);
    const c = cur % cols, r = Math.floor(cur / cols);
    if (c === tc && r === tr) {
      const out: P2[] = [{ ...to, ...(free(toCell(to.x, FLOOR.minX), toCell(to.z, FLOOR.minZ)) ? {} : world(tc, tr)) }];
      let k = came.get(cur); while (k !== undefined && k !== key(sc, sr)) { out.unshift(world(k % cols, Math.floor(k / cols))); k = came.get(k); }
      return out;
    }
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      if (!dc && !dr) continue; const nc = c + dc, nr = r + dr;
      if (!free(nc, nr) || (dc && dr && (!free(c + dc, r) || !free(c, r + dr)))) continue;
      const ng = (g.get(cur) ?? 0) + Math.hypot(dc, dr), nk = key(nc, nr);
      if (ng < (g.get(nk) ?? Infinity)) { g.set(nk, ng); came.set(nk, cur); open.set(nk, ng + h(nc, nr)); }
    }
  }
  return [];
}

/** Joystick vector (-1..1) → speed: dead zone 0.15, proportional walk, run near the edge. */
export function stickSpeed(mag: number): { speed: number; running: boolean } {
  if (mag < 0.15) return { speed: 0, running: false };
  if (mag > 0.85) return { speed: RUN_SPEED, running: true };
  return { speed: WALK_SPEED * Math.min(1, (mag - 0.15) / 0.55 + 0.35), running: false };
}
