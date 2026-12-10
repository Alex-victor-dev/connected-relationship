import type { Box2, LivePose, P2 } from '@/lib/room3d';
import { FURNITURE } from './catalog';
import { SHELLS } from './shells';
import { furnitureTransform, resolveStack, solidsFor } from './transform';
import type { FurnitureInstance } from './types';

export const QUARTER_TURN = Math.PI / 2;
export type PlacementError = 'occupied' | 'outside' | 'collision' | 'support' | 'wall';
export type EditResult = { placements: FurnitureInstance[]; error: null } | { error: PlacementError; placements?: never };
const overlap = (a: Box2, b: Box2) => a.minX < b.maxX - 0.001 && a.maxX > b.minX + 0.001 && a.minZ < b.maxZ - 0.001 && a.maxZ > b.minZ + 0.001;
const contains = (outer: Box2, inner: Box2) => inner.minX >= outer.minX - 0.001 && inner.maxX <= outer.maxX + 0.001 && inner.minZ >= outer.minZ - 0.001 && inner.maxZ <= outer.maxZ + 0.001;

const norm = (r: number) => ((r % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
const supportTop = (c: FurnitureInstance) => { const d = FURNITURE[c.defKey]; return d ? furnitureTransform(c, d).height(d.supportHeight ?? 0) : 0; };

export function footprint(inst: FurnitureInstance): Box2 {
  const def = FURNITURE[inst.defKey];
  if (!def) return { minX: inst.x, maxX: inst.x, minZ: inst.z, maxZ: inst.z };
  return furnitureTransform(inst, def).box({ minX: -def.size.w / 2, maxX: def.size.w / 2, minZ: -def.size.d / 2, maxZ: def.size.d / 2 });
}

/** Pose coordinates are the rendered body origin, not a stored furniture ID. */
export function furnitureInUse(inst: FurnitureInstance, people: readonly LivePose[]): boolean {
  const def = FURNITURE[inst.defKey];
  if (!def || def.layer !== 'base') return false;
  const b = footprint(inst);
  return people.some(p => p.scene === inst.scene && p.st !== 'swim' && (p.st === 'sit' || p.st === 'lie' || p.y > inst.y + 0.1)
    && p.x >= b.minX - 0.25 && p.x <= b.maxX + 0.25 && p.z >= b.minZ - 0.25 && p.z <= b.maxZ + 0.25
    && p.y >= inst.y - 0.5 && p.y <= furnitureTransform(inst, def).height(def.size.h) + 1.8);
}

/** Edit only raw placements; resolve for validation, never feed resolved coordinates back into storage. */
export function editPlacement(raw: readonly FurnitureInstance[], id: string, change: P2 | 'rotate', people: readonly LivePose[] = [], turn = QUARTER_TURN): EditResult {
  const inst = raw.find(i => i.id === id), def = inst && FURNITURE[inst.defKey];
  if (!inst || !def) return { error: 'outside' };
  if (change === 'rotate' && def.layer === 'wall') return { error: 'wall' };
  const family = new Set([id]);
  for (let depth = 0; depth < raw.length; depth++) for (const i of raw) if (i.parentId && family.has(i.parentId)) family.add(i.id);
  const current = resolveStack(raw, FURNITURE);
  if (current.some(i => family.has(i.id) && furnitureInUse(i, people))) return { error: 'occupied' };
  let updated: FurnitureInstance;
  if (change === 'rotate') updated = { ...inst, rotation: norm(inst.rotation + turn) };
  else {
    if (![change.x, change.z].every(Number.isFinite)) return { error: 'outside' };
    const self = current.find(i => i.id === id) ?? inst;
    // Small stackable pieces land on the highest support surface under the pointer, or drop to the floor.
    const host = def.stackable && def.layer !== 'wall' ? current
      .filter(c => !family.has(c.id) && !c.stored && c.scene === inst.scene && FURNITURE[c.defKey]?.supportHeight !== undefined)
      .filter(c => { const b = footprint(c); return change.x >= b.minX && change.x <= b.maxX && change.z >= b.minZ && change.z <= b.maxZ; })
      .sort((a, b) => supportTop(b) - supportTop(a))[0] : current.find(i => i.id === inst.parentId);
    const hostDef = host && FURNITURE[host.defKey];
    const local = host && hostDef ? furnitureTransform(host, hostDef).local(change) : change;
        const rotation = host?.id === inst.parentId ? inst.rotation : norm(self.rotation - (host?.rotation ?? 0));
    updated = { ...inst, parentId: host ? host.id : null, rotation, x: Math.round(local.x * 1000) / 1000,
      z: def.layer === 'wall' ? inst.z : Math.round(local.z * 1000) / 1000 };
  }
  const placements = raw.map(i => i.id === id ? updated : i);
  const resolved = resolveStack(placements, FURNITURE), shell = SHELLS[inst.scene];
  for (const i of resolved.filter(i => family.has(i.id))) {
    const d = FURNITURE[i.defKey]; if (!d) continue;
    const b = footprint(i);
    if (d.layer === 'wall') { if (b.minX < shell.floor.minX || b.maxX > shell.floor.maxX) return { error: 'outside' }; continue; }
    if (!contains(shell.floor, b)) return { error: 'outside' };
    const parent = resolved.find(p => p.id === i.parentId);
    if (parent && !contains(footprint(parent), b)) return { error: 'support' };
  }
  const movingSolids = solidsFor(resolved.filter(i => family.has(i.id)), FURNITURE);
  const otherSolids = solidsFor(resolved.filter(i => !family.has(i.id) && !i.stored && i.id !== updated.parentId), FURNITURE);
  if (movingSolids.some(s => [...otherSolids, ...shell.solids, ...shell.zones.filter(z => z.action === 'door_in' || z.action === 'door_out').map(z => ({ ...z, h: 3 }))].some(o => overlap(s, o)))) return { error: 'collision' };
  if (movingSolids.some(s => people.some(p => p.scene === inst.scene && p.y < s.h && overlap(s, { minX: p.x - 0.25, maxX: p.x + 0.25, minZ: p.z - 0.25, maxZ: p.z + 0.25 })))) return { error: 'occupied' };
  return { placements, error: null };
}