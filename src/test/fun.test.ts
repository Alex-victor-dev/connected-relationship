import { describe, it, expect } from 'vitest';
import { pickOther } from '@/lib/fun';
describe('pickOther', () => {
  it('never repeats the current card when there are others', () => {
    for (let i = 0; i < 50; i++) expect(pickOther(['a', 'b', 'c'], 'a')).not.toBe('a');
  });
});
