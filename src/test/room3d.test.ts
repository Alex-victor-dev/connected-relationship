import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK } from '@/lib/avatars';
import { avatarPalette, hairShape } from '@/lib/room3d';

describe('avatar 3D usa o visual salvo', () => {
  it('cores vêm da pele, cabelo e roupa escolhidos', () => {
    const p = avatarPalette({ ...DEFAULT_LOOK, skin: 'deep', hair_color: 'pink', outfit_color: 'rose' });
    expect(p.skin).toBe(0x5c3a1e); expect(p.hair).toBe(0xe879a6); expect(p.shirt).toBe(0xf43f5e);
  });
  it('cabelo longo é mais comprido que raspado', () => {
    expect(hairShape({ ...DEFAULT_LOOK, hair: 'long' })[1]).toBeGreaterThan(hairShape({ ...DEFAULT_LOOK, hair: 'buzz' })[1]);
  });
});

import { blocked, findPath, slide, stickSpeed, OBSTACLES } from '@/lib/room3d';
describe('caminhar no Cantinho 3D', () => {
  it('não atravessa o sofá: o caminho contorna e nenhum ponto fica dentro dele', () => {
    const path = findPath({ x: 0.4, z: -1.6 }, { x: 0.4, z: -3.6 });
    expect(path.length).toBeGreaterThan(2);
    expect(path.every(p => !blocked(p))).toBe(true);
    const sofa = OBSTACLES[0]!;
    expect(path.some(p => p.x < sofa.minX || p.x > sofa.maxX)).toBe(true);
  });
  it('pode andar sobre o tapete', () => { expect(blocked({ x: 0.4, z: 0.6 })).toBe(false); });
  it('bate na parede e desliza ao longo dela', () => {
    const p = slide({ x: -3.5, z: 0 }, -0.5, 0.3);
    expect(p.x).toBe(-3.5); expect(p.z).toBeCloseTo(0.3);
  });
  it('joystick: zona morta, andar e correr na borda', () => {
    expect(stickSpeed(0.1).speed).toBe(0);
    expect(stickSpeed(0.5).running).toBe(false);
    expect(stickSpeed(0.95).running).toBe(true);
  });
});
