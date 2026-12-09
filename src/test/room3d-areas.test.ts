import { describe, expect, it } from 'vitest';
import { blocked, findPath, SCENES_3D, scenesFor, zoneAt } from '@/lib/room3d';

describe('áreas 3D do Cantinho', () => {
  it('sem compras, só quarto e varanda abrem', () => {
    expect(scenesFor([])).toEqual(['quarto', 'varanda']);
  });
  it('quintal e mansão (por fora e por dentro) só com as compras certas', () => {
    expect(scenesFor(['quintal'])).toContain('quintal');
    expect(scenesFor(['quintal'])).not.toContain('mansao');
    expect(scenesFor(['casa_grande'])).toEqual(expect.arrayContaining(['mansao', 'mansao_dentro']));
  });
  it('cada área nasce em ponto livre e tem caminho até cada zona', () => {
    for (const def of Object.values(SCENES_3D)) {
      expect(blocked(def.spawn, undefined, 0, def.obstacles)).toBe(false);
      for (const z of def.zones) expect(findPath(def.spawn, { x: (z.minX + z.maxX) / 2, z: (z.minZ + z.maxZ) / 2 }, def.obstacles).length).toBeGreaterThan(0);
    }
  });
  it('porta da mansão leva para dentro e a de dentro volta à piscina', () => {
    expect(zoneAt('mansao', { x: 0, z: -2.6 })?.action).toBe('door_in');
    expect(zoneAt('mansao_dentro', { x: 0, z: 3.4 })?.action).toBe('door_out');
  });
});
