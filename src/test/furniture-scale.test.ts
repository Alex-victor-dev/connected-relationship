import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FURNITURE } from '@/lib/furniture/catalog';
import { rawLayoutFor } from '@/lib/furniture/layout';
import { anchorWorld, furnitureTransform, resolveStack, solidsFor, zonesFor } from '@/lib/furniture/transform';
import { editPlacement, footprint, furnitureInUse } from '@/lib/furniture/editor';
import { buildFurniture } from '@/components/cantinho3d/furniture-models';
import { makeKit } from '@/components/cantinho3d/kit';
import { surfaceAt, verticalStep, type LivePose } from '@/lib/room3d';
import type { FurnitureDef, FurnitureInstance } from '@/lib/furniture/types';

function definition(key: string): FurnitureDef { const def = FURNITURE[key]; if (!def) throw new Error(key); return def; }
function instance(key: string, overrides: Partial<FurnitureInstance> = {}): FurnitureInstance {
  const inst = rawLayoutFor('quarto').find(i => i.defKey === key); if (!inst) throw new Error(key);
  return { ...inst, x: 0, z: 0, ...overrides };
}

describe('escala coerente dos móveis aprimorados', () => {
  it('cama King girada escala toda a colisão e continua elástica na borda ampliada', () => {
    const bed = instance('bed', { level: 3, rotation: Math.PI / 2, x: 1, z: -1, y: 0.2 });
    const solids = solidsFor([bed], FURNITURE);
    expect(solids[0]).toMatchObject({ minX: -0.485, maxX: 2.485, minZ: -1.99, maxZ: -0.01, h: 0.805, bouncy: 0.75 });
    const edge = { x: 2.4, z: -1 };
    expect(surfaceAt(edge, 1, solids)?.h).toBe(0.805);
    expect(verticalStep(edge, 0.806, -6, 1 / 120, solids).bounced).toBe(true);
  });
  it('área de deitar e posições de animação acompanham a cama King girada em todos os eixos', () => {
    const bed = instance('bed', { level: 3, rotation: Math.PI / 2, x: 1, z: -1, y: 0.2 });
    expect(zonesFor([bed], FURNITURE)[0]).toMatchObject({ minX: -0.485, maxX: 2.485, minZ: -2.705, maxZ: -0.285, seat: { x: 1, z: -1.165 } });
    expect(anchorWorld(bed, definition('bed'), 'spoon')).toMatchObject({ x: 1, z: -1.165, y: 0.97 });
    expect(anchorWorld(bed, definition('bed'), 'lie_a')).toMatchObject({ x: 0.56, z: -1.165, y: 0.97 });
  });
  it('apoios seguem altura e offsets do pai sem ampliar o próprio vaso nem duplicar transformações ao reler', () => {
    const defs = { ...FURNITURE, desk: { ...definition('desk'), levels: [{ level: 1, label: 'Teste', comfort: 1, scale: 1.5 }] } };
    const parent = instance('desk', { x: 1, z: 1, y: 0.2, rotation: Math.PI / 2 });
    const child = rawLayoutFor('quarto', ['decor_flowers']).find(i => i.defKey === 'decor_flowers'); if (!child) throw new Error('flowers');
    const raw = [parent, child];
    const resolved = resolveStack(raw, defs).find(i => i.id === child.id);
    expect(resolved).toMatchObject({ x: 0.175, z: 0.7, y: 1.43 });
    expect(resolveStack(JSON.parse(JSON.stringify(raw)), defs)).toEqual(resolveStack(raw, defs));
    if (!resolved) throw new Error('resolved');
    expect(furnitureTransform(resolved, definition('decor_flowers')).scale).toBe(1);
    expect(furnitureTransform(parent, defs.desk).local({ x: 0.175, z: 0.7 })).toEqual({ x: 0.2, z: -0.55 });
  });
  it('editar um objeto apoiado mantém offsets locais no suporte reduzido da TV', () => {
    const rack: FurnitureInstance = { ...instance('desk'), id: 'rack', defKey: 'tv_rack', x: 0, z: 0, rotation: Math.PI / 2, level: 1 };
    const flower = rawLayoutFor('quarto', ['decor_flowers']).find(i => i.defKey === 'decor_flowers'); if (!flower) throw new Error('flowers');
    const child = { ...flower, parentId: 'rack', x: 0, z: 0 };
    const moved = editPlacement([rack, child], child.id, { x: 0.6, z: 0 });
    expect(moved.error).toBeNull(); if (moved.error) throw new Error(moved.error);
    expect(moved.placements.find(i => i.id === child.id)).toMatchObject({ x: 0, z: 1 });
    expect(resolveStack(moved.placements, FURNITURE).find(i => i.id === child.id)).toMatchObject({ x: 0.6, z: 0, y: 0.36 });
  });
  it('limites e bloqueio em uso consideram a borda ampliada da cama Imperial', () => {
    const bed = instance('bed', { level: 4 });
    expect(footprint(bed)).toEqual({ minX: -1.035, maxX: 1.035, minZ: -1.552, maxZ: 1.553 });
    const pose: LivePose = { scene: 'quarto', x: 1.28, z: 0, y: 0.7, f: 0, s: 0, st: 'lie', at: 1 };
    expect(furnitureInUse(bed, [pose])).toBe(true);
    expect(editPlacement([bed], bed.id, { x: 3, z: 0 }).error).toBe('outside');
    expect(editPlacement([bed], bed.id, 'rotate', [pose]).error).toBe('occupied');
  });
  it('modelo 3D, pontos e física usam a mesma escala com rotação livre', () => {
    const bed = instance('bed', { level: 3, rotation: 0.37, x: 1, z: -1 });
    const kit = makeKit(new Map()); const model = buildFurniture(bed, definition('bed'), kit, null);
    model.updateMatrixWorld(true);
    const localPoint = new THREE.Vector3(0.15, 0.7, -0.4).applyMatrix4(model.matrixWorld);
    const anchor = anchorWorld(bed, definition('bed'), 'lie_a'); if (!anchor) throw new Error('anchor');
    expect(model.scale.x).toBe(1.1);
    expect(anchor.x).toBeCloseTo(localPoint.x, 3); expect(anchor.z).toBeCloseTo(localPoint.z, 3); expect(anchor.y).toBeCloseTo(localPoint.y, 3);
    const mattress = model.children[0]; if (!mattressGuard(mattress)) throw new Error('mattress');
    const bounds = new THREE.Box3().setFromObject(mattress), collider = solidsFor([bed], FURNITURE)[0]; if (!collider) throw new Error('collider');
    expect(collider.minX).toBeCloseTo(bounds.min.x, 3); expect(collider.maxZ).toBeCloseTo(bounds.max.z, 3);
    kit.dispose();
  });
});
function mattressGuard(object: THREE.Object3D | undefined): object is THREE.Mesh { return object instanceof THREE.Mesh; }
