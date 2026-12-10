import { z } from 'zod';
import type { Scene3D } from '@/lib/room3d';
import type { FurnitureInstance } from './types';

type LayoutStorage = Pick<Storage, 'getItem' | 'setItem'>;
const position = z.object({ id: z.string(), x: z.number().finite().min(-20).max(20), z: z.number().finite().min(-20).max(20), rotation: z.number().finite().min(-Math.PI * 2).max(Math.PI * 2) });
const savedLayout = z.object({ version: z.literal(1), positions: z.array(position).max(200) });
const positions = (raw: readonly FurnitureInstance[]) => raw.map(({ id, x, z, rotation }) => ({ id, x, z, rotation }));

/** Only placement offsets are local data; ownership, parentage and upgrades always come from the real inventory. */
export function mergePositions(initial: readonly FurnitureInstance[], saved: readonly Pick<FurnitureInstance, 'id' | 'x' | 'z' | 'rotation'>[]): FurnitureInstance[] {
  return initial.map(i => {
    const p = saved.find(s => s.id === i.id);
    return p ? { ...i, x: p.x, z: p.z, rotation: p.rotation } : i;
  });
}

export function localLayoutKey(userId: string, relationshipId: string, scene: Scene3D): string {
  return `cantinho3d:layout:v1:${userId}:${relationshipId}:${scene}`;
}

export function readLocalLayout(storage: LayoutStorage, key: string, initial: readonly FurnitureInstance[]): FurnitureInstance[] {
  try {
    const text = storage.getItem(key);
    if (!text) return [...initial];
    const parsed = savedLayout.safeParse(JSON.parse(text));
    if (!parsed.success) return [...initial];
    return initial.map(i => {
      const p = parsed.data.positions.find(s => s.id === i.id);
      return p ? { ...i, x: p.x, z: p.z, rotation: p.rotation } : i;
    });
  } catch { return [...initial]; }
}

export function writeLocalLayout(storage: LayoutStorage, key: string, raw: readonly FurnitureInstance[]): boolean {
  try {
    const data = savedLayout.parse({ version: 1, positions: positions(raw) });
    storage.setItem(key, JSON.stringify(data));
    return true;
  } catch { return false; }
}

export function layoutChanged(raw: readonly FurnitureInstance[], confirmed: readonly FurnitureInstance[]): boolean {
  return JSON.stringify(positions(raw)) !== JSON.stringify(positions(confirmed));
}