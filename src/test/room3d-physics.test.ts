import { describe, expect, it } from 'vitest';
import { blocked, findPath, SCENES_3D, stepUp, waterAt, zoneAt } from '@/lib/room3d';

const inside = SCENES_3D.mansao_dentro.obstacles, pool = SCENES_3D.mansao.obstacles;

describe('Cantinho 3D física', () => {
  it('a escada sobe degrau por degrau e não é mais uma parede', () => {
    expect(blocked({ x: -3.25, z: -1.1 }, 0.25, 0, inside)).toBe(false);
    expect(blocked({ x: -3.25, z: -1.45 }, 0.25, 0.3, inside)).toBe(false);
    expect(stepUp({ x: -3.25, z: -1.4 }, 0, inside)).toBeCloseTo(0.3);
    expect(stepUp({ x: -3.25, z: -1.72 }, 0.3, inside)).toBeCloseTo(0.6);
    expect(blocked({ x: -3.25, z: -2.36 }, 0.25, 0, inside)).toBe(true); // can't skip treads from the floor
  });
  it('dá para entrar na piscina e ela é água', () => {
    expect(blocked({ x: 0, z: -0.2 }, 0.25, 0, pool)).toBe(false);
    expect(waterAt({ x: 0, z: -0.2 }, pool)).not.toBeNull();
    expect(findPath({ x: 0, z: 2.8 }, { x: 0, z: -0.2 }, pool).length).toBeGreaterThan(0);
  });
  it('cada espreguiçadeira tem o seu lugar', () => {
    expect(zoneAt('mansao', { x: -2.6, z: 0 })?.seat?.z).toBe(0.1);
    expect(zoneAt('mansao', { x: -2.6, z: 2.5 })?.seat?.z).toBe(2.5);
  });
  it('a cama deixa deitar, também de cima do colchão', () => {
    expect(zoneAt('quarto', { x: -2.8, z: 2 })?.action).toBe('lie');
    expect(zoneAt('quarto', { x: -1.8, z: 2 })?.action).toBe('lie');
  });
});
