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

import { verticalStep, nearbyFurniture } from '@/lib/room3d';
describe('pulo e móveis no Cantinho 3D', () => {
  const fall = (p: { x: number; z: number }, y: number, vy: number) => { let st = { y, vy, landed: false, bounced: false }, bounces = 0; for (let i = 0; i < 600; i++) { st = verticalStep(p, st.y, st.vy, 1 / 60); if (st.bounced) bounces++; } return { ...st, bounces }; };
  it('no chão o pulo não quica e para no piso', () => { const r = fall({ x: 0, z: 1 }, 0, 6.2); expect(r.y).toBe(0); expect(r.vy).toBe(0); expect(r.bounces).toBe(0); });
  it('no sofá quica algumas vezes e depois para sentado no assento', () => { const r = fall({ x: 0.4, z: -2.5 }, 2, 0); expect(r.bounces).toBeGreaterThan(0); expect(r.y).toBeCloseTo(0.62); expect(r.vy).toBe(0); });
  it('pulando dá para subir no sofá, mas andando no chão não', () => {
    expect(blocked({ x: 0.4, z: -2.4 })).toBe(true);
    expect(blocked({ x: 0.4, z: -2.4 }, undefined, 0.8)).toBe(false);
    expect(blocked({ x: 0.4, z: -2.9 }, undefined, 0.8)).toBe(true);
  });
  it('perto do sofá ou da luminária aparece a interação certa', () => {
    expect(nearbyFurniture({ x: 0.4, z: -1.8 })).toBe('sofa');
    expect(nearbyFurniture({ x: 2.6, z: -2.6 })).toBe('lamp');
    expect(nearbyFurniture({ x: 0, z: 2 })).toBeNull();
  });
});

import { followStep, liveVisible, type LivePose } from '@/lib/room3d';
describe('parceiro ao vivo no 3D', () => {
  const pose = (o: Partial<LivePose>): LivePose => ({ scene: 'quarto', x: 1, z: 0, y: 0, f: 0, s: 0, st: 'stand', at: 1000, ...o });
  it('anda suavemente até a posição recebida, sem teleporte', () => {
    const n = followStep({ x: 0, z: 0, y: 0, f: 0 }, pose({}), 1 / 60);
    expect(n.x).toBeGreaterThan(0); expect(n.x).toBeLessThan(1);
  });
  it('salto grande (troca de porta) teleporta direto', () => { expect(followStep({ x: 0, z: 0, y: 0, f: 0 }, pose({ x: 5 }), 1 / 60).x).toBe(5); });
  it('gira pelo caminho mais curto', () => { expect(followStep({ x: 1, z: 0, y: 0, f: 3 }, pose({ f: -3 }), 1 / 60).f).toBeGreaterThan(3); });
  it('só aparece no mesmo cômodo e enquanto o sinal está fresco', () => {
    expect(liveVisible(pose({}), 'quarto', 2000)).toBe(true);
    expect(liveVisible(pose({}), 'varanda', 2000)).toBe(false);
    expect(liveVisible(pose({}), 'quarto', 8000)).toBe(false);
  });
});
