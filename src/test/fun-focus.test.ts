import { describe, expect, it } from 'vitest';
import { focusArea } from '@/lib/fun';
describe('focusArea', () => {
  it('escolhe a área com menor nota', () => {
    const f = focusArea([{ name: 'Comunicação', score: 3, regressed: false }, { name: 'Carinho e afeto', score: 2, regressed: false }]);
    expect(f?.name).toBe('Carinho e afeto');
  });
  it('em empate prioriza a que regrediu', () => {
    expect(focusArea([{ name: 'Comunicação', score: 2, regressed: false }, { name: 'Romance', score: 2, regressed: true }])?.name).toBe('Romance');
  });
  it('ignora áreas sem nota ou já boas', () => {
    expect(focusArea([{ name: 'Comunicação', score: null, regressed: false }, { name: 'Romance', score: 4.5, regressed: false }])).toBeNull();
  });
});
