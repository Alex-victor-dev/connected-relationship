import { LOCKED_AREAS, type RoomArea } from '@/lib/room';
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
/** Solid volumes with their top height h. Sofa seat, arms and back are separate so the seat can be jumped on. The rug is walkable. */
/** step: a stair tread you walk up when it is at most STEP_UP above the feet. water: walk-in pool whose surface is h. */
export type Solid = Box2 & { h: number; bouncy?: number; step?: boolean; water?: boolean };
export const STEP_UP = 0.35;
export const OBSTACLES: Solid[] = [
  { minX: -0.85, maxX: 1.65, minZ: -3.1, maxZ: -2.1, h: 0.62, bouncy: 0.55 },
  { minX: -1.05, maxX: -0.85, minZ: -3.1, maxZ: -2.1, h: 0.8 },
  { minX: 1.65, maxX: 1.85, minZ: -3.1, maxZ: -2.1, h: 0.8 },
  { minX: -1.05, maxX: 1.85, minZ: -3.1, maxZ: -2.85, h: 1.15 },
  { minX: -3.5, maxX: -2.9, minZ: -3.5, maxZ: -2.9, h: 1.5 },
  { minX: 2.85, maxX: 3.15, minZ: -3.15, maxZ: -2.85, h: 2.3 },
];
export const AVATAR_RADIUS = 0.25;
export const WALK_SPEED = 1.6;
export const RUN_SPEED = 3.4;

const over = (p: P2, o: Box2, r: number) => p.x + r > o.minX && p.x - r < o.maxX && p.z + r > o.minZ && p.z - r < o.maxZ;
/** Walls always block; furniture blocks only while the feet (y) are below its top. */
export function blocked(p: P2, r = AVATAR_RADIUS, y = 0, obs: Solid[] = OBSTACLES): boolean {
  if (p.x - r < FLOOR.minX || p.x + r > FLOOR.maxX || p.z - r < FLOOR.minZ || p.z + r > FLOOR.maxZ) return true;
  return obs.some(o => !o.water && o.h > y + 0.02 && !(o.step && o.h <= y + STEP_UP) && over(p, o, r));
}

/** Highest surface under the feet that is at or below y (floor = 0). */
export function surfaceAt(p: P2, y: number, obs: Solid[] = OBSTACLES): Solid | null {
  let best: Solid | null = null;
  for (const o of obs) if (!o.water && o.h <= y + 0.05 && over(p, o, 0.05) && (!best || o.h > best.h)) best = o;
  return best;
}

export const GRAVITY = 18, JUMP_SPEED = 6.2;
/** One fixed physics step for the vertical axis: lands on floor (no rebound) or bounces on soft surfaces until energy runs out. */
export function verticalStep(p: P2, y: number, vy: number, dt: number, obs: Solid[] = OBSTACLES): { y: number; vy: number; landed: boolean; bounced: boolean } {
  const nvy = vy - GRAVITY * dt, ny = y + nvy * dt;
  const s = surfaceAt(p, y, obs), top = s ? s.h : 0;
  if (ny > top) return { y: ny, vy: nvy, landed: false, bounced: false };
  if (s?.bouncy && nvy < -2.2) return { y: top, vy: -nvy * s.bouncy, landed: false, bounced: true };
  return { y: top, vy: 0, landed: y > top || vy !== 0, bounced: false };
}

/** Height to climb to when walking onto a stair tread (feet on the ground), else y. */
export function stepUp(p: P2, y: number, obs: Solid[]): number {
  let top = y;
  for (const o of obs) if (o.step && o.h > top && o.h <= y + STEP_UP && over(p, o, 0.05)) top = o.h;
  return top;
}
/** Pool under the centre of p, if any. */
export function waterAt(p: P2, obs: Solid[]): Solid | null {
  return obs.find(o => o.water && over(p, o, 0)) ?? null;
}
/** Feet height while swimming: water reaches the chest. */
export const swimY = (pool: Solid) => pool.h - 0.72;

/** Which furniture you can interact with from p (within reach), if any. */
export function nearbyFurniture(p: P2): 'sofa' | 'lamp' | null {
  if (p.x > 2.4 && p.z < -2.3) return 'lamp';
  if (p.x > -1.3 && p.x < 2.1 && p.z < -1.4) return 'sofa';
  return null;
}


/** Moves by (dx,dz); when the full step hits something, slides along whichever axis is free. */
export function slide(p: P2, dx: number, dz: number, y = 0, obs: Solid[] = OBSTACLES): P2 {
  const full = { x: p.x + dx, z: p.z + dz };
  if (!blocked(full, AVATAR_RADIUS, y, obs)) return full;
  const onX = { x: p.x + dx, z: p.z };
  if (dx && !blocked(onX, AVATAR_RADIUS, y, obs)) return onX;
  const onZ = { x: p.x, z: p.z + dz };
  if (dz && !blocked(onZ, AVATAR_RADIUS, y, obs)) return onZ;
  return p;
}

const CELL = 0.25;
const toCell = (v: number, min: number) => Math.round((v - min) / CELL);
/** A* over a 0.25 grid with 8 directions (no corner cutting). Returns world waypoints, or [] if unreachable. */
export function findPath(from: P2, to: P2, obs: Solid[] = OBSTACLES): P2[] {
  const cols = Math.floor((FLOOR.maxX - FLOOR.minX) / CELL) + 1, rows = Math.floor((FLOOR.maxZ - FLOOR.minZ) / CELL) + 1;
  const world = (c: number, r: number): P2 => ({ x: FLOOR.minX + c * CELL, z: FLOOR.minZ + r * CELL });
  const flat = obs.filter(o => !o.step); // treads are walked up step by step, so A* treats the stair run as floor
  const free = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && !blocked(world(c, r), AVATAR_RADIUS, 0, flat);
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

// ---- 3D areas (Bloco 04): one light scene per real area of room.ts, gated by the same purchases ----
export type Scene3D = 'quarto' | 'varanda' | 'quintal' | 'mansao' | 'mansao_dentro';
export type Action3D = 'sit' | 'lie' | 'lamp' | 'door_in' | 'door_out' | 'look';
export type Zone3D = Box2 & { key: string; label: string; action: Action3D; seat?: P2; facing?: number };
export type SceneDef = { key: Scene3D; label: string; area: RoomArea; obstacles: Solid[]; zones: Zone3D[]; spawn: P2 };
const zone = (key: string, label: string, action: Action3D, minX: number, maxX: number, minZ: number, maxZ: number, seat?: P2, facing?: number): Zone3D => ({ key, label, action, minX, maxX, minZ, maxZ, ...(seat ? { seat } : {}), ...(facing !== undefined ? { facing } : {}) });

export const SCENES_3D: Record<Scene3D, SceneDef> = {
  quarto: { key: 'quarto', label: '🛏️ Quarto', area: 'quarto', spawn: { x: -0.4, z: 0.8 }, obstacles: [
    ...OBSTACLES,
    { minX: -3.85, maxX: -2.05, minZ: 0.6, maxZ: 3.3, h: 0.55, bouncy: 0.75 }, // bed (mattress)
    { minX: -3.85, maxX: -3.6, minZ: 0.6, maxZ: 3.3, h: 1.1 },               // headboard
    { minX: 2.6, maxX: 3.9, minZ: 1.2, maxZ: 2.8, h: 0.8 },                   // desk
  ], zones: [
    zone('sofa', '🛋️ Sentar no sofá', 'sit', -1.3, 2.1, -3.1, -1.4, { x: 0.4, z: -2.45 }),
    zone('lamp', '💡 Luminária', 'lamp', 2.4, 3.9, -3.9, -2.3),
    zone('desk', '💻 Mesa de trabalho', 'look', 2.0, 3.9, 0.8, 3.2),
    zone('bed', '🛏️ Deitar na cama', 'lie', -3.6, -1.4, 0.6, 3.3, { x: -2.8, z: 1.95 }, Math.PI / 2),
  ] },
  varanda: { key: 'varanda', label: '🌙 Varanda', area: 'varanda', spawn: { x: 0, z: 1.5 }, obstacles: [
    { minX: -3.3, maxX: -0.9, minZ: -3.2, maxZ: -2.4, h: 0.7, bouncy: 0.5 },  // hammock
    { minX: 2.4, maxX: 3.1, minZ: -2.9, maxZ: -2.2, h: 1.4 },                 // telescope
    { minX: 0.1, maxX: 1.1, minZ: 0.1, maxZ: 1.1 - 0.0, h: 0.75 },            // moon table
    { minX: -3.9, maxX: -2.6, minZ: 2.4, maxZ: 3.9, h: 0.5 },                 // garden bed
  ], zones: [
    zone('hammock', '🌙 Deitar na rede', 'sit', -3.4, -0.8, -3.2, -1.7, { x: -2.1, z: -2.8 }),
    zone('telescope', '🔭 Olhar as estrelas', 'look', 1.9, 3.9, -3.5, -1.6),
    zone('moon_table', '🥂 Mesinha ao luar', 'look', -0.4, 1.6, -0.4, 1.6),
    zone('garden', '🌱 Jardinzinho', 'look', -3.9, -2.0, 1.9, 3.9),
  ] },
  quintal: { key: 'quintal', label: '🌳 Quintal', area: 'quintal', spawn: { x: 0, z: 2.6 }, obstacles: [
    { minX: -3.7, maxX: -2.5, minZ: -3.6, maxZ: -2.8, h: 1.0 },               // grill
    { minX: 0.95, maxX: 3.45, minZ: 0.55, maxZ: 2.45, h: 0.28, water: true }, // small pool (walk in and swim)
    { minX: 2.6, maxX: 3.7, minZ: -3.7, maxZ: -2.6, h: 1.3 },                 // pet house
    { minX: -0.8, maxX: 0.6, minZ: -3.2, maxZ: -2.9, h: 2.0 },                // swing frame
  ], zones: [
    zone('grill', '🍖 Churrasqueira', 'look', -3.9, -2.0, -3.9, -2.2),
    zone('swing', '🎠 Sentar no balanço', 'sit', -0.9, 0.7, -2.9, -1.9, { x: -0.1, z: -2.5 }),
    zone('pool', '🏊 Piscininha', 'look', 0.4, 3.9, 0.0, 3.0),
    zone('pet_house', '🐾 Casinha do pet', 'look', 2.1, 3.9, -3.9, -2.1),
  ] },
  mansao: { key: 'mansao', label: '🏊 Piscina da Mansão', area: 'mansao', spawn: { x: 0, z: 2.8 }, obstacles: [
    { minX: -3.9, maxX: 3.9, minZ: -3.9, maxZ: -3.1, h: 3 },                  // mansion facade
    { minX: -1.8, maxX: 1.8, minZ: -1.4, maxZ: 1.0, h: 0.28, water: true },   // big pool (walk in and swim)
    { minX: -3.7, maxX: -3.0, minZ: -0.8, maxZ: 1.0, h: 0.45 },               // sunbed 1
    { minX: -3.7, maxX: -3.0, minZ: 1.6, maxZ: 3.4, h: 0.45 },                // sunbed 2
    { minX: 3.1, maxX: 3.9, minZ: 0.4, maxZ: 3.0, h: 1.1 },                   // pool bar
  ], zones: [
    zone('door', '🚪 Entrar na mansão', 'door_in', -1.2, 1.2, -3.1, -1.7),
    zone('sunbed1', '☀️ Deitar na espreguiçadeira 1', 'lie', -3.0, -2.3, -0.8, 1.3, { x: -3.35, z: 0.1 }, 0),
    zone('sunbed2', '☀️ Deitar na espreguiçadeira 2', 'lie', -3.0, -2.3, 1.3, 3.4, { x: -3.35, z: 2.5 }, 0),
    zone('pool_bar', '🍹 Bar da piscina', 'look', 2.5, 3.1, 0.4, 3.0),
    zone('big_pool', '🏊 Entre na água para nadar', 'look', -2.2, 2.2, 1.0, 1.6),
  ] },
  mansao_dentro: { key: 'mansao_dentro', label: '🏡 Dentro da mansão', area: 'mansao', spawn: { x: 0, z: 2.9 }, obstacles: [
    { minX: -2.0, maxX: 2.0, minZ: -3.4, maxZ: -2.6, h: 0.62, bouncy: 0.55 }, // big sofa seat
    { minX: -2.0, maxX: 2.0, minZ: -3.7, maxZ: -3.4, h: 1.2 },                // sofa back
    { minX: -0.8, maxX: 0.8, minZ: -1.6, maxZ: -0.9, h: 0.45 },               // coffee table
    { minX: 3.1, maxX: 3.9, minZ: -2.4, maxZ: 2.4, h: 1.6 },                  // TV wall
    ...Array.from({ length: 8 }, (_, i): Solid => ({ minX: -3.85, maxX: -2.65, minZ: -1.57 - i * 0.32, maxZ: -1.23 - i * 0.32, h: 0.3 * (i + 1), step: true })), // stair treads
    { minX: -2.7, maxX: -2.6, minZ: -3.85, maxZ: -1.75, h: 3 },               // stair railing (enter from the front)
    { minX: -3.9, maxX: -2.8, minZ: 1.0, maxZ: 2.6, h: 0.9 },                 // kitchen island
  ], zones: [
    zone('sofa', '🛋️ Sentar no sofão', 'sit', -2.2, 2.2, -2.6, -1.8, { x: 0, z: -3.0 }),
    zone('tv', '📺 Televisão', 'look', 2.4, 3.1, -2.4, 2.4),
    zone('stairs', '🪜 Suba pela frente da escada', 'look', -2.6, -1.9, -3.9, -1.2),
    zone('door', '🏊 Sair para a piscina', 'door_out', -1.0, 1.0, 2.5, 3.9),
  ] },
};

/** Areas the couple may enter in 3D: same lock rule as the classic room. */
export function scenesFor(owned: string[]): Scene3D[] {
  return (Object.keys(SCENES_3D) as Scene3D[]).filter(k => { const item = LOCKED_AREAS[SCENES_3D[k].area]; return !item || owned.includes(item); });
}

/** Interactive zone at p in a scene, if any. */
export function zoneAt(scene: Scene3D, p: P2): Zone3D | null {
  return SCENES_3D[scene].zones.find(z => p.x >= z.minX && p.x <= z.maxX && p.z >= z.minZ && p.z <= z.maxZ) ?? null;
}

// ---- Live sync (Bloco 05): poses travel over a private broadcast channel, never the database ----
export type LivePose = { scene: Scene3D; x: number; z: number; y: number; f: number; s: number; st: 'stand' | 'sit' | 'lie' | 'swim'; at: number };
export const LIVE_SEND_MS = 100, LIVE_STALE_MS = 6000, LIVE_SNAP = 3;
/** Smoothly follows the latest remote pose; teleports only after a big jump (door, respawn). */
export function followStep(cur: P2 & { y: number; f: number }, target: LivePose, dt: number) {
  if (Math.hypot(target.x - cur.x, target.z - cur.z) > LIVE_SNAP) return { x: target.x, z: target.z, y: target.y, f: target.f };
  const k = Math.min(1, dt * 10); let d = target.f - cur.f; d = Math.atan2(Math.sin(d), Math.cos(d));
  return { x: cur.x + (target.x - cur.x) * k, z: cur.z + (target.z - cur.z) * k, y: cur.y + (target.y - cur.y) * k, f: cur.f + d * k };
}
/** Whether a pose should still be shown: fresh and from the same area. */
export const liveVisible = (p: LivePose | null, scene: Scene3D, now: number) => !!p && p.scene === scene && now - p.at < LIVE_STALE_MS;
