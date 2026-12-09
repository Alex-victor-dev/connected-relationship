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
