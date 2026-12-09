import type { Box2, P2, Solid, Zone3D } from '@/lib/room3d';
import type { FurnitureDef, FurnitureInstance } from './types';

const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Same convention as THREE Object3D.rotation.y, so data and meshes always agree. */
export function toWorld(inst: Pick<FurnitureInstance, 'x' | 'z' | 'rotation'>, p: P2): P2 {
  const c = Math.cos(inst.rotation), s = Math.sin(inst.rotation);
  return { x: r3(inst.x + p.x * c + p.z * s), z: r3(inst.z - p.x * s + p.z * c) };
}
/** World AABB of a rotated local box (exact for 90° steps, conservative for free rotation). */
export function boxToWorld(inst: Pick<FurnitureInstance, 'x' | 'z' | 'rotation'>, b: Box2): Box2 {
  const pts = [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.minX, z: b.maxZ }, { x: b.maxX, z: b.maxZ }].map(p => toWorld(inst, p));
  return { minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)), minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z)) };
}

/** One level-aware transform shared by rendering, physics, anchors and support placement.
 * Child offsets scale with their support; each child's own model scale stays independent.
 */
export function furnitureTransform(inst: FurnitureInstance, def: FurnitureDef) {
  const scale = def.levels.find(level => level.level === inst.level)?.scale ?? 1;
  const point = (p: P2): P2 => toWorld(inst, { x: p.x * scale, z: p.z * scale });
  const box = (b: Box2): Box2 => boxToWorld(inst, { minX: b.minX * scale, maxX: b.maxX * scale, minZ: b.minZ * scale, maxZ: b.maxZ * scale });
  const height = (y: number) => r3(inst.y + y * scale);
  const local = (p: P2): P2 => {
    const dx = p.x - inst.x, dz = p.z - inst.z, c = Math.cos(inst.rotation), s = Math.sin(inst.rotation);
    return { x: r3((dx * c - dz * s) / scale), z: r3((dx * s + dz * c) / scale) };
  };
  return { scale, point, box, height, local };
}

/** Collision solids of placed objects. Elastic colliders bounce with the object's own elasticity; height includes the instance's y and level scale. */
export function solidsFor(instances: readonly FurnitureInstance[], defs: Readonly<Record<string, FurnitureDef>>): Solid[] {
  const out: Solid[] = [];
  for (const inst of instances) {
    const def = defs[inst.defKey]; if (!def) continue;
    const transform = furnitureTransform(inst, def);
    for (const c of def.colliders) {
      const solid: Solid = { ...transform.box(c), h: transform.height(c.h) };
      if (c.elastic && def.physics.elasticity > 0) solid.bouncy = def.physics.elasticity;
      out.push(solid);
    }
  }
  return out;
}

/** Interaction zones of placed objects, with anchors and facing carried by the object's transform. */
export function zonesFor(instances: readonly FurnitureInstance[], defs: Readonly<Record<string, FurnitureDef>>): Zone3D[] {
  const out: Zone3D[] = [];
  for (const inst of instances) {
    const def = defs[inst.defKey]; if (!def) continue;
    const transform = furnitureTransform(inst, def);
    for (const i of def.interactions) {
      if (i.minLevel && inst.level < i.minLevel) continue;
      const z: Zone3D = { key: `${inst.id}:${i.key}`, label: inst.label ?? i.label, action: i.action, ...transform.box(i.area) };
      if (i.anchor) z.seat = transform.point(i.anchor);
      if (i.facing !== undefined) z.facing = r3(i.facing + inst.rotation);
      out.push(z);
    }
  }
  return out;
}

/** World pose of an animation anchor (bed spooning slots, kiss spots…). */
export function anchorWorld(inst: FurnitureInstance, def: FurnitureDef, key: string) {
  const a = def.anchors.find(x => x.key === key); if (!a) return null;
  const transform = furnitureTransform(inst, def);
  return { ...transform.point(a), y: transform.height(a.y), facing: r3(a.facing + inst.rotation) };
}

/** Children follow their parent: world x/z/y/rotation from parent transform + local offset stored on the child. */
export function resolveStack(instances: readonly FurnitureInstance[], defs: Readonly<Record<string, FurnitureDef>>): FurnitureInstance[] {
  const byId = new Map(instances.map(i => [i.id, i]));
  const done = new Map<string, FurnitureInstance>();
  const solve = (inst: FurnitureInstance, depth = 0): FurnitureInstance => {
    const hit = done.get(inst.id); if (hit) return hit;
    const parent = inst.parentId ? byId.get(inst.parentId) : undefined;
    let out = inst;
    if (parent && depth < 4) {
      const p = solve(parent, depth + 1), pdef = defs[p.defKey];
      const transform = pdef ? furnitureTransform(p, pdef) : null;
      const w = transform ? transform.point(inst) : toWorld(p, inst);
      out = { ...inst, x: w.x, z: w.z, y: transform ? transform.height(pdef?.supportHeight ?? 0) : p.y, rotation: r3(p.rotation + inst.rotation) };
    }
    done.set(inst.id, out); return out;
  };
  return instances.map(i => solve(i));
}

export type InstanceProblem = 'unknown_def' | 'wrong_area' | 'bad_level' | 'bad_variant' | 'bad_transform' | 'not_stackable' | 'bad_parent';
/** Ownership-independent validation of an instance against its definition (the server repeats it on save). */
export function validateInstance(inst: FurnitureInstance, defs: Readonly<Record<string, FurnitureDef>>, area: string, all: readonly FurnitureInstance[] = []): InstanceProblem | null {
  const def = defs[inst.defKey]; if (!def) return 'unknown_def';
  if (!def.areas.includes(area as never)) return 'wrong_area';
  if (!def.levels.some(l => l.level === inst.level)) return 'bad_level';
  if (!def.variants.some(v => v.key === inst.variant)) return 'bad_variant';
  if (![inst.x, inst.z, inst.y, inst.rotation].every(Number.isFinite) || inst.version < 1) return 'bad_transform';
  if (inst.parentId) {
    if (!def.stackable) return 'not_stackable';
    const p = all.find(i => i.id === inst.parentId), pdef = p && defs[p.defKey];
    if (!p || !pdef?.supportHeight || p.scene !== inst.scene || p.id === inst.id) return 'bad_parent';
  }
  return null;
}
