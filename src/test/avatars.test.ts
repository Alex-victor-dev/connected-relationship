import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK, resolveLook } from '@/lib/avatars';
describe('resolveLook', () => {
  it('uses defaults when no avatar is saved', () => expect(resolveLook(null)).toEqual(DEFAULT_LOOK));
  it('keeps valid choices and replaces unknown ones', () => {
    expect(resolveLook({ skin: 'deep', hair: 'mohawk', accessory: 'tiara' })).toEqual({ ...DEFAULT_LOOK, skin: 'deep', accessory: 'tiara' });
  });
});
