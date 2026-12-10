import { describe, expect, it } from 'vitest';
import { FURNITURE, SHOP_TO_FURNITURE } from '@/lib/furniture/catalog';
import { layoutFor } from '@/lib/furniture/layout';
import { anchorWorld, resolveStack, solidsFor, validateInstance, zonesFor } from '@/lib/furniture/transform';
import { canApproveSale, proposeSale, resaleRefund } from '@/lib/furniture/economy';
import { findPath, sceneWorld, surfaceAt, verticalStep, zoneAt } from '@/lib/room3d';
import type { FurnitureInstance } from '@/lib/furniture/types';

const bed = (over: Partial<FurnitureInstance> = {}): FurnitureInstance => ({ ...layoutFor('quarto').find(i => i.defKey === 'bed')!, ...over });

describe('móveis do Cantinho 3D', () => {
  it('cama quica mais que o sofá e a mesa é rígida', () => {
    expect(FURNITURE['bed']!.physics.elasticity).toBeGreaterThan(FURNITURE['sofa']!.physics.elasticity);
    expect(FURNITURE['desk']!.physics.rigid).toBe(true);
    const desk = solidsFor(layoutFor('quarto').filter(i => i.defKey === 'desk'), FURNITURE);
    expect(desk.every(s => !s.bouncy)).toBe(true);
  });

  it('ao mover e girar a cama, colisão, ponto de deitar e conchinha vão junto', () => {
    const moved = bed({ x: 2, z: -1, rotation: Math.PI / 2 });
    const zone = zonesFor([moved], FURNITURE)[0]!;
    expect(zone.action).toBe('lie');
    expect(zone.seat).toEqual({ x: 2, z: -1.15 });
    expect(zone.facing).toBeCloseTo(Math.PI);
    const mattress = solidsFor([moved], FURNITURE)[0]!;
    expect(mattress).toMatchObject({ minX: 0.65, maxX: 3.35, minZ: -1.9, maxZ: -0.1, bouncy: 0.75 });
    const spoon = anchorWorld(moved, FURNITURE['bed']!, 'spoon')!;
    expect(spoon.x).toBeCloseTo(2); expect(spoon.z).toBeCloseTo(-1.15);
  });

  it('dá para andar até a cama movida e pular sobre ela', () => {
    const moved = bed({ x: 1.5, z: 1.5, rotation: Math.PI / 2 });
    const obs = solidsFor([moved], FURNITURE), zone = zonesFor([moved], FURNITURE)[0]!;
    expect(findPath({ x: -2.5, z: -2.5 }, { x: (zone.minX + zone.maxX) / 2, z: (zone.minZ + zone.maxZ) / 2 }, obs).length).toBeGreaterThan(0);
    const top = surfaceAt({ x: 1.5, z: 1.5 }, 2, obs)!;
    expect(verticalStep({ x: 1.5, z: 1.5 }, top.h + 0.01, -6, 1 / 120, obs).bounced).toBe(true);
  });

  it('objeto apoiado acompanha a mesa', () => {
    const owned = layoutFor('quarto', ['decor_flowers']);
    const flowers = owned.find(i => i.defKey === 'decor_flowers')!;
    expect(flowers.parentId).toBe('builtin:quarto:desk');
    expect(flowers.y).toBeCloseTo(0.82);
    const raw = owned.map(i => i.id === 'builtin:quarto:desk' ? { ...i, x: -1, z: -1 } : i.id === flowers.id ? { ...i, x: 0.2, z: -0.55, y: 0 } : i);
    const moved = resolveStack(raw, FURNITURE).find(i => i.id === flowers.id)!;
    expect(moved.x).toBeCloseTo(-0.8); expect(moved.z).toBeCloseTo(-1.55);
  });

  it('enfeites comprados no 2D aparecem no 3D com identificador estável', () => {
    expect(Object.keys(SHOP_TO_FURNITURE)).toHaveLength(9);
    const q = layoutFor('quarto', ['decor_plant', 'decor_frame', 'decor_lights']);
    expect(q.map(i => i.id)).toEqual(expect.arrayContaining(['purchase:decor_plant:1', 'purchase:decor_frame:1']));
    expect(q.some(i => i.defKey === 'decor_lights')).toBe(false);
    expect(layoutFor('varanda', ['decor_lights']).some(i => i.id === 'purchase:decor_lights:1')).toBe(true);
    expect(layoutFor('quarto')).not.toEqual(expect.arrayContaining([expect.objectContaining({ defKey: 'decor_plant' })]));
  });

  it('a física do cômodo muda junto com os enfeites comprados', () => {
    const before = sceneWorld('quarto').obstacles.length, after = sceneWorld('quarto', ['decor_aquarium']).obstacles.length;
    expect(after).toBe(before + 1);
    expect(zoneAt('quarto', { x: -2.8, z: 2 }, sceneWorld('quarto', ['decor_aquarium']).zones)?.action).toBe('lie');
  });

  it('valida cômodo compatível, nível, variação e apoio', () => {
    const all = layoutFor('quarto', ['decor_flowers']);
    for (const i of all) expect(validateInstance(i, FURNITURE, 'quarto', all)).toBeNull();
    expect(validateInstance({ ...bed(), defKey: 'grill' }, FURNITURE, 'quarto')).toBe('wrong_area');
    expect(validateInstance(bed({ level: 9 }), FURNITURE, 'quarto')).toBe('bad_level');
    expect(validateInstance(bed({ variant: 'neon' }), FURNITURE, 'quarto')).toBe('bad_variant');
    expect(validateInstance(bed({ parentId: 'builtin:quarto:desk' }), FURNITURE, 'quarto', all)).toBe('not_stackable');
  });

  it('níveis de aprimoramento seguem a trilha do casal', () => {
    expect(FURNITURE['sofa']!.levels.map(l => l.label)).toEqual(['Básico', 'Confortável', 'Retrátil', 'Premium', 'Luxuoso']);
    expect(FURNITURE['bed']!.levels.map(l => l.label)).toEqual(['Casal', 'Queen', 'King', 'Imperial']);
    expect(FURNITURE['tv_rack']!.levels.map(l => l.label)).toEqual(['32″', '50″', '75″', 'Cinema']);
  });

  it('revenda devolve 50% do valor pago e só o parceiro aprova', () => {
    expect(resaleRefund(120)).toBe(60);
    expect(resaleRefund(45)).toBe(22);
    expect(resaleRefund(0)).toBe(0);
    const sale = proposeSale('purchase:decor_lamp:1', 45, 'alex', 'k1');
    expect(canApproveSale(sale, 'alex')).toBe(false);
    expect(canApproveSale(sale, 'carol')).toBe(true);
    expect(canApproveSale({ ...sale, status: 'sold' }, 'carol')).toBe(false);
  });
});

describe('múltiplas unidades', () => {
  it('cada enfeite comprado vira uma unidade própria', async () => {
    const { rawLayoutFor, DECOR_START } = await import('@/lib/furniture/layout');
    const item = Object.keys(DECOR_START).find(k => DECOR_START[k]!.scene === 'quarto')!;
    const ids = rawLayoutFor('quarto', [item, item]).filter(i => i.id.startsWith(`purchase:${item}:`)).map(i => i.id);
    expect(ids).toEqual([`purchase:${item}:1`, `purchase:${item}:2`]);
  });
});

describe('peças de construção', () => {
  it('cada cômodo começa com 4 paredes e 2 portas guardadas', () => {
    const build = layoutFor('varanda').filter(i => i.id.startsWith('build:varanda:'));
    expect(build.filter(i => i.defKey === 'wall_panel' && i.stored)).toHaveLength(4);
    expect(build.filter(i => i.defKey === 'door_arch' && i.stored)).toHaveLength(2);
  });
});
