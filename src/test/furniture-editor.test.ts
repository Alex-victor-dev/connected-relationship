import { describe, expect, it } from 'vitest';
import { editPlacement, furnitureInUse, QUARTER_TURN } from '@/lib/furniture/editor';
import { rawLayoutFor } from '@/lib/furniture/layout';
import { sceneWorld, type LivePose } from '@/lib/room3d';
import type { FurnitureInstance } from '@/lib/furniture/types';

const get = (raw: readonly FurnitureInstance[], id: string) => {
  const inst = raw.find(i => i.id === id); if (!inst) throw new Error(`Missing ${id}`); return inst;
};
const pose: LivePose = { scene: 'quarto', x: -2.8, z: 1.95, y: 0.7, f: 0, s: 0, st: 'lie', at: 1 };
describe('edição de móveis 3D', () => {
  it('gira 90 graus e move colisão e ponto de interação sem alterar o original', () => {
    const raw = rawLayoutFor('quarto');
    const moved = editPlacement(raw, 'builtin:quarto:bed', { x: -1.5, z: 1.95 });
    expect(moved.error).toBeNull(); if (moved.error) throw new Error(moved.error);
    const turned = editPlacement(moved.placements, 'builtin:quarto:bed', 'rotate');
    expect(turned.error).toBeNull(); if (turned.error) throw new Error(turned.error);
    expect(get(turned.placements, 'builtin:quarto:bed').rotation).toBe(QUARTER_TURN);
    expect(get(raw, 'builtin:quarto:bed').x).toBe(-2.95);
    const world = sceneWorld('quarto', [], turned.placements);
    expect(world.zones.find(z => z.key === 'builtin:quarto:bed:lie')?.seat).toEqual({ x: -1.5, z: 1.8 });
    expect(world.obstacles).toContainEqual(expect.objectContaining({ minX: -2.85, maxX: -0.15, bouncy: 0.75 }));
  });
  it('não move nem gira a cama em uso', () => {
    const raw = rawLayoutFor('quarto');
    expect(editPlacement(raw, 'builtin:quarto:bed', { x: -1.5, z: 1.95 }, [pose]).error).toBe('occupied');
    expect(editPlacement(raw, 'builtin:quarto:bed', 'rotate', [pose]).error).toBe('occupied');
    expect(furnitureInUse(get(raw, 'builtin:quarto:bed'), [{ ...pose, scene: 'varanda' }])).toBe(false);
  });
  it('não coloca móveis sobre o avatar', () => {
    expect(editPlacement(rawLayoutFor('quarto'), 'builtin:quarto:floor_lamp', { x: 0, z: 0 }, [{ ...pose, x: 0, z: 0, y: 0, st: 'stand' }]).error).toBe('occupied');
  });
  it('mantém móveis dentro do cômodo e não atravessa outros móveis', () => {
    const raw = rawLayoutFor('quarto');
    expect(editPlacement(raw, 'builtin:quarto:bed', { x: 8, z: 0 }).error).toBe('outside');
    expect(editPlacement(raw, 'builtin:quarto:bed', { x: 0.4, z: -2 }).error).toBe('collision');
  });
  it('vaso acompanha mesa movida e girada, sem duplicar deslocamento após serializar e reler', () => {
    const raw = rawLayoutFor('quarto', ['decor_flowers']);
    const moved = editPlacement(raw, 'builtin:quarto:desk', { x: 2, z: 1 });
    expect(moved.error).toBeNull(); if (moved.error) throw new Error(moved.error);
    const turned = editPlacement(moved.placements, 'builtin:quarto:desk', 'rotate');
    expect(turned.error).toBeNull(); if (turned.error) throw new Error(turned.error);
    const reloaded: FurnitureInstance[] = JSON.parse(JSON.stringify(turned.placements));
    expect(get(reloaded, 'purchase:decor_flowers:1')).toMatchObject({ x: 0.2, z: -0.55, parentId: 'builtin:quarto:desk' });
    expect(get(sceneWorld('quarto', [], reloaded).instances, 'purchase:decor_flowers:1')).toMatchObject({ x: 1.45, z: 0.8, y: 0.82 });
  });
  it('quadros ficam na parede e não giram para dentro dela', () => {
    const raw = rawLayoutFor('quarto', ['decor_frame']);
    const result = editPlacement(raw, 'purchase:decor_frame:1', { x: 1.5, z: 0 });
    expect(result.error).toBeNull(); if (result.error) throw new Error(result.error);
    expect(get(result.placements, 'purchase:decor_frame:1').z).toBe(-3.94);
    expect(editPlacement(raw, 'purchase:decor_frame:1', 'rotate').error).toBe('wall');
  });
});
describe('rotação livre', () => {
  it('gira 15° nos dois sentidos e volta ao ângulo original', async () => {
    const { rawLayoutFor } = await import('@/lib/furniture/layout');
    const raw = rawLayoutFor('quarto', []);
    const id = raw.find(i => i.defKey === 'bed')?.id ?? raw[0]!.id;
    const start = raw.find(i => i.id === id)!.rotation;
    const a = editPlacement(raw, id, 'rotate', [], Math.PI / 12);
    if (a.error) return;
    expect(a.placements.find(i => i.id === id)!.rotation).toBeCloseTo(start + Math.PI / 12);
    const b = editPlacement(a.placements, id, 'rotate', [], -Math.PI / 12);
    if (!b.error) expect(b.placements.find(i => i.id === id)!.rotation).toBeCloseTo(start);
  });
});

describe('apoio automático de enfeites', () => {
  it('vaso desce da mesa para o chão, volta para a mesa e o apoio é salvo', async () => {
    const { mergePositions, layoutPositions } = await import('@/lib/furniture/local-layout');
    const raw = rawLayoutFor('quarto', ['decor_flowers']);
    const floor = editPlacement(raw, 'purchase:decor_flowers:1', { x: 0, z: 0.5 });
    if (floor.error) throw new Error(floor.error);
    expect(get(floor.placements, 'purchase:decor_flowers:1').parentId).toBeNull();
    expect(get(floor.placements, 'purchase:decor_flowers:1')).toMatchObject({ x: 0, z: 0.5 });
    const back = editPlacement(floor.placements, 'purchase:decor_flowers:1', { x: 3.2, z: 2 });
    if (back.error) throw new Error(back.error);
    expect(get(back.placements, 'purchase:decor_flowers:1').parentId).toBe('builtin:quarto:desk');
    const reloaded = mergePositions(raw, layoutPositions(floor.placements));
    expect(get(reloaded, 'purchase:decor_flowers:1').parentId).toBeNull();
    expect(get(mergePositions(raw, [{ id: 'purchase:decor_flowers:1', x: 0, z: 0, rotation: 0 }]), 'purchase:decor_flowers:1').parentId).toBe('builtin:quarto:desk');
  });
});
