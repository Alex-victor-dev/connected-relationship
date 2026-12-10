import type { Scene3D } from '@/lib/room3d';
import { FURNITURE, SHOP_TO_FURNITURE } from './catalog';
import { resolveStack } from './transform';
import type { FurnitureInstance } from './types';

type Seed = { defKey: string; x: number; z: number; y?: number; rotation?: number; label?: string; parent?: string; slug?: string };
const seed = (defKey: string, x: number, z: number, extra: Partial<Seed> = {}): Seed => ({ defKey, x, z, ...extra });

/** Starting arrangement that ships with the house. Only data: Entrega 2 lets the couple move every piece. */
export const DEFAULT_LAYOUT: Readonly<Record<Scene3D, readonly Seed[]>> = {
  quarto: [seed('sofa', 0.4, -2.6), seed('potted_plant', -3.2, -3.2), seed('floor_lamp', 3, -3), seed('bed', -2.95, 1.95), seed('desk', 3.25, 2), seed('rug_round', 0.4, 0.6)],
  varanda: [seed('hammock', -2.1, -2.8), seed('telescope', 2.75, -2.55), seed('moon_table', 0.6, 0.6), seed('garden_bed', -3.25, 3.15)],
  quintal: [seed('grill', -3.1, -3.2), seed('swing', -0.1, -3.05), seed('pet_house', 3.15, -3.15), seed('tree', -3.2, 2.8)],
  mansao: [seed('sunbed', -3.35, 0.1, { label: '☀️ Deitar na espreguiçadeira 1', slug: 'sunbed-1' }), seed('sunbed', -3.35, 2.5, { label: '☀️ Deitar na espreguiçadeira 2', slug: 'sunbed-2' }), seed('umbrella', -3.6, 1.3), seed('pool_bar', 3.5, 1.7)],
  mansao_dentro: [seed('sofa_big', 0, -3), seed('rug_rect', 0, -1.2), seed('coffee_table', 0, -1.25), seed('tv_rack', 3.5, 0), seed('kitchen_island', -3.35, 1.8), seed('potted_plant', 2.8, 3.3), seed('ceiling_lamp', 0, -1.2)],
};

/** Where each shop decoration appears the first time it is owned. parent = slug of a built-in it rests on (x/z are then local to it). */
export const DECOR_START: Readonly<Record<string, { scene: Scene3D } & Seed>> = {
  decor_flowers: { scene: 'quarto', ...seed('decor_flowers', 0.2, -0.55, { parent: 'desk' }) },
  decor_plant: { scene: 'quarto', ...seed('decor_plant', -1.6, 3.5) },
  decor_frame: { scene: 'quarto', ...seed('decor_frame', 0.4, -3.94, { y: 1.9 }) },
  decor_lamp: { scene: 'quarto', ...seed('decor_lamp', -1.75, 0.3) },
  decor_guitar: { scene: 'quarto', ...seed('decor_guitar', 2.3, -3.6, { rotation: -0.3 }) },
  decor_aquarium: { scene: 'quarto', ...seed('decor_aquarium', -3.55, -1.9, { rotation: Math.PI / 2 }) },
  decor_lights: { scene: 'varanda', ...seed('decor_lights', 0, -3.8, { y: 2.3 }) },
  decor_flamingo: { scene: 'quintal', ...seed('decor_flamingo', -1.6, 0.6, { rotation: 0.6 }) },
  decor_gnome: { scene: 'quintal', ...seed('decor_gnome', -2.3, 3.2) },
};

const builtinId = (scene: Scene3D, s: Seed) => `builtin:${scene}:${s.slug ?? s.defKey}`;
const make = (id: string, scene: Scene3D, s: Seed, source: FurnitureInstance['source'], parentId: string | null = null, level = 1): FurnitureInstance => ({
  id, version: 1, defKey: s.defKey, scene, x: s.x, z: s.z, y: s.y ?? 0, rotation: s.rotation ?? 0,
  level: FURNITURE[s.defKey]?.levels.some(l => l.level === level) ? level : 1,
  variant: FURNITURE[s.defKey]?.variants[0]?.key ?? 'original', parentId, source, ...(s.label ? { label: s.label } : {}),
});

/** Raw placements: parent offsets stay local and are the only editable representation. */
export function rawLayoutFor(scene: Scene3D, owned: readonly string[] = [], levels: Readonly<Record<string, number>> = {}): FurnitureInstance[] {
  const list = DEFAULT_LAYOUT[scene].map(s => { const id = builtinId(scene, s); return make(id, scene, s, { kind: 'builtin' }, null, levels[id] ?? 1); });
  // Construir: every room ships with spare walls and doorways kept in the inventory until placed.
  for (const [defKey, n] of [['wall_panel', 4], ['door_arch', 2]] as const)
    for (let u = 1; u <= n; u++) list.push({ ...make(`build:${scene}:${defKey}:${u}`, scene, seed(defKey, 0, 0), { kind: 'builtin' }), stored: true });
  const units: Record<string, number> = {};
  for (const item of owned) {
    const start = DECOR_START[item]; if (!start || start.scene !== scene || !SHOP_TO_FURNITURE[item]) continue;
    const unit = units[item] = (units[item] ?? 0) + 1;
    const parentId = unit === 1 && start.parent ? `builtin:${scene}:${start.parent}` : null;
    const seat = unit === 1 ? start : { ...start, x: start.x + 0.5 * (unit - 1), y: 0 };
    list.push(make(`purchase:${item}:${unit}`, scene, seat, { kind: 'purchase', itemKey: item, unit }, parentId && list.some(i => i.id === parentId) ? parentId : null));
  }
  return list;
}

/** Scene consumers resolve raw placements exactly once; never edit this output. */
export function layoutFor(scene: Scene3D, owned: readonly string[] = [], levels: Readonly<Record<string, number>> = {}): FurnitureInstance[] {
  return resolveStack(rawLayoutFor(scene, owned, levels), FURNITURE);
}
