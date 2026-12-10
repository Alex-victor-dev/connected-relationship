import { describe, expect, it } from 'vitest';
import { rawLayoutFor } from '@/lib/furniture/layout';
import { arrivals, transferSaves } from '@/lib/furniture/transfer';
import { mergePositions } from '@/lib/furniture/local-layout';

const spawn = { x: 0, z: 1 };
const home = (s: Parameters<typeof rawLayoutFor>[0]) => rawLayoutFor(s, ['decor_plant']);

describe('transferir móveis entre cômodos', () => {
  it('leva a planta do quarto para o inventário da varanda e some do quarto', () => {
    const plant = home('quarto').find(i => i.id === 'purchase:decor_plant:1')!;
    const saves = transferSaves(plant, 'quarto', 'varanda', [], [], spawn);
    const shared = Object.fromEntries(saves.map(s => [s.scene, { positions: s.positions }]));
    const quarto = mergePositions(home('quarto'), shared['quarto']!.positions).find(i => i.id === plant.id)!;
    expect(quarto.stored && quarto.movedTo).toBe('varanda');
    const there = arrivals('varanda', shared, home, spawn);
    expect(there).toHaveLength(1);
    expect(there[0]).toMatchObject({ id: plant.id, scene: 'varanda', stored: true, parentId: null });
    expect(arrivals('quintal', shared, home, spawn)).toHaveLength(0);
  });
  it('volta para casa guardada e deixa de aparecer no outro cômodo', () => {
    const plant = home('quarto').find(i => i.id === 'purchase:decor_plant:1')!;
    const first = transferSaves(plant, 'quarto', 'varanda', [], [], spawn);
    const back = transferSaves(plant, 'quarto', 'quarto', first[0]!.positions, [], spawn);
    expect(back).toHaveLength(1);
    const shared = { quarto: { positions: back[0]!.positions }, varanda: { positions: first[1]!.positions } };
    expect(arrivals('varanda', shared, home, spawn)).toHaveLength(0);
    const q = mergePositions(home('quarto'), back[0]!.positions).find(i => i.id === plant.id)!;
    expect(q.movedTo).toBeUndefined(); expect(q.stored).toBe(true);
  });
});
