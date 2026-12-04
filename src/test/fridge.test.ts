import { describe, expect, it } from 'vitest';
import { magnet, noteColor, noteTilt, validNote } from '@/lib/fridge';

describe('fridge notes', () => {
  it('rejects empty and overlong notes', () => {
    expect(validNote('   ')).toBe(false);
    expect(validNote('a'.repeat(201))).toBe(false);
    expect(validNote('Te amo')).toBe(true);
  });
  it('falls back for unknown looks', () => {
    expect(noteColor('purple').key).toBe('yellow');
    expect(magnet(null).key).toBe('heart');
  });
  it('keeps tilt small and stable', () => {
    expect(noteTilt('abc')).toBe(noteTilt('abc'));
    expect(Math.abs(noteTilt('xyz'))).toBeLessThanOrEqual(3);
  });
});
