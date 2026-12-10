import type { Scene3D } from '@/lib/room3d';
import type { FurnitureInstance } from './types';
import { DECOR_START } from './layout';

/** Saved entry of one piece in one room's layout. */
export type Position = { id: string; x: number; z: number; rotation: number; stored?: boolean; movedTo?: Scene3D };
export type SharedPositions = Partial<Record<string, { positions: readonly Position[] }>>;

/** A piece's home room comes from its stable id (builtin:<scene>:…) or its shop start room. */
export function homeOf(id: string): Scene3D | null {
  const [kind, key] = id.split(':');
  if (kind === 'builtin') return (key as Scene3D) ?? null;
  return (key && DECOR_START[key]?.scene) || null;
}

/**
 * Pieces from other rooms whose home entry says they now live in `scene`.
 * Only the home entry decides where a piece is, so a transfer is one source of truth.
 */
export function arrivals(scene: Scene3D, shared: SharedPositions, homeLayout: (s: Scene3D) => readonly FurnitureInstance[], spawn: { x: number; z: number }): FurnitureInstance[] {
  const out: FurnitureInstance[] = [];
  for (const [home, layout] of Object.entries(shared) as [Scene3D, { positions: readonly Position[] }][]) {
    if (home === scene || !layout) continue;
    const away = layout.positions.filter(p => p.movedTo === scene);
    if (!away.length) continue;
    const natives = homeLayout(home);
    for (const p of away) {
      const inst = natives.find(i => i.id === p.id); if (!inst) continue;
      const here = shared[scene]?.positions.find(e => e.id === p.id && !e.movedTo);
      const { movedTo: _m, stored: _s, ...rest } = inst;
      out.push({ ...rest, scene, parentId: null, x: here?.x ?? spawn.x, z: here?.z ?? spawn.z, rotation: here?.rotation ?? 0, ...(here && !here.stored ? {} : { stored: true }) });
    }
  }
  return out;
}

const upsert = (list: readonly Position[], entry: Position) => [...list.filter(p => p.id !== entry.id), entry];

/**
 * Saves needed to send a piece to `to`: its home entry records the new room (or clears it when going home),
 * and the destination receives it in the inventory so nothing lands on top of anyone.
 */
export function transferSaves(piece: Pick<FurnitureInstance, 'id' | 'x' | 'z' | 'rotation'>, home: Scene3D, to: Scene3D, homePositions: readonly Position[], toPositions: readonly Position[], spawn: { x: number; z: number }): { scene: Scene3D; positions: Position[] }[] {
  const prev = homePositions.find(p => p.id === piece.id);
  const base = { id: piece.id, x: prev?.x ?? piece.x, z: prev?.z ?? piece.z, rotation: prev?.rotation ?? piece.rotation };
  const saves = [{ scene: home, positions: upsert(homePositions, to === home ? { ...base, stored: true } : { ...base, stored: true, movedTo: to }) }];
  if (to !== home) saves.push({ scene: to, positions: upsert(toPositions, { id: piece.id, x: spawn.x, z: spawn.z, rotation: 0, stored: true }) });
  return saves;
}
