import { describe, expect, it } from 'vitest';
import { layoutChanged, localLayoutKey, mergePositions, readLocalLayout, writeLocalLayout } from '@/lib/furniture/local-layout';
import { rawLayoutFor } from '@/lib/furniture/layout';
import { editPlacement } from '@/lib/furniture/editor';
import { sceneWorld } from '@/lib/room3d';

const storage = () => {
  const items = new Map<string, string>();
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value); } };
};
const changedDesk = () => {
  const moved = editPlacement(rawLayoutFor('quarto', ['decor_flowers']), 'builtin:quarto:desk', { x: 2, z: 1 });
  if (moved.error) throw new Error(moved.error);
  const rotated = editPlacement(moved.placements, 'builtin:quarto:desk', 'rotate');
  if (rotated.error) throw new Error(rotated.error);
  return rotated.placements;
};

describe('arrumação local confirmada', () => {
  it('salva e recarrega mesa girada e vaso sem transformar o apoio duas vezes', () => {
    const store = storage(), key = localLayoutKey('alex', 'casal', 'quarto');
    expect(writeLocalLayout(store, key, changedDesk())).toBe(true);
    const loaded = readLocalLayout(store, key, rawLayoutFor('quarto', ['decor_flowers']));
    expect(loaded.find(i => i.id === 'purchase:decor_flowers:1')).toMatchObject({ x: 0.2, z: -0.55, parentId: 'builtin:quarto:desk' });
    expect(sceneWorld('quarto', [], loaded).instances.find(i => i.id === 'purchase:decor_flowers:1')).toMatchObject({ x: 1.45, z: 0.8, y: 0.82 });
    expect(sceneWorld('quarto', [], loaded).zones.find(i => i.key === 'builtin:quarto:desk:look')).toMatchObject({ minX: 0.8, maxX: 3.2, minZ: 0.35, maxZ: 2.25 });
    expect(sceneWorld('quarto', [], loaded).obstacles).toContainEqual(expect.objectContaining({ minX: 1.2, maxX: 2.8, minZ: 0.35, maxZ: 1.65, h: 0.8 }));
  });
  it('cancelar restaura somente as posições confirmadas sem gravar o rascunho', () => {
    const store = storage(), key = 'layout', initial = rawLayoutFor('quarto', ['decor_flowers']);
    expect(writeLocalLayout(store, key, initial)).toBe(true);
    expect(layoutChanged(changedDesk(), initial)).toBe(true);
    const cancelled = mergePositions(changedDesk(), initial);
    expect(layoutChanged(cancelled, initial)).toBe(false);
    expect(readLocalLayout(store, key, initial)).toEqual(initial);
  });
  it('isola conta, casal e cômodo', () => {
    const store = storage();
    expect(writeLocalLayout(store, localLayoutKey('alex', 'casal', 'quarto'), changedDesk())).toBe(true);
    for (const key of [localLayoutKey('carol', 'casal', 'quarto'), localLayoutKey('alex', 'outro', 'quarto'), localLayoutKey('alex', 'casal', 'varanda')]) {
      expect(readLocalLayout(store, key, rawLayoutFor('quarto'))).toEqual(rawLayoutFor('quarto'));
    }
  });
  it('não recupera compras removidas nem altera propriedade, nível ou apoio', () => {
    const store = storage(), raw = rawLayoutFor('quarto');
    store.setItem('layout', JSON.stringify({ version: 1, positions: [{ id: 'builtin:quarto:bed', x: -1.5, z: 1.95, rotation: 0, level: 5, parentId: 'fake', source: { kind: 'purchase' } }, { id: 'purchase:decor_flowers:1', x: 0, z: 0, rotation: 0 }] }));
    const loaded = readLocalLayout(store, 'layout', raw);
    expect(loaded).toHaveLength(raw.length);
    expect(loaded.find(i => i.id === 'builtin:quarto:bed')).toMatchObject({ level: 1, parentId: null, source: { kind: 'builtin' }, x: -1.5 });
  });
  it('tolera dados inválidos e informa falha quando o aparelho bloqueia gravação', () => {
    const store = storage(), initial = rawLayoutFor('quarto');
    for (const data of ['{', JSON.stringify({ version: 2, positions: [] }), JSON.stringify({ version: 1, positions: [{ id: 'builtin:quarto:bed', x: 999, z: 0, rotation: 0 }] })]) {
      store.setItem('layout', data);
      expect(readLocalLayout(store, 'layout', initial)).toEqual(initial);
    }
    expect(writeLocalLayout({ getItem: () => null, setItem: () => { throw new Error('blocked'); } }, 'layout', initial)).toBe(false);
  });
});
describe('inventário', () => {
  it('móvel guardado sai das colisões e volta ao ser colocado', () => {
    const raw = rawLayoutFor('quarto', [], {});
    const bed = raw.find(i => i.defKey === 'bed')!;
    const all = sceneWorld('quarto', [], raw).obstacles.length;
    const stored = sceneWorld('quarto', [], raw.map(i => i.id === bed.id ? { ...i, stored: true } : i));
    expect(stored.obstacles.length).toBeLessThan(all);
    expect(stored.zones.length).toBeLessThan(sceneWorld('quarto', [], raw).zones.length);
  });
});

describe('cor dos móveis', () => {
  it('a cor escolhida é salva e volta ao recarregar', async () => {
    const { rawLayoutFor } = await import('@/lib/furniture/layout');
    const { layoutPositions, mergePositions } = await import('@/lib/furniture/local-layout');
    const raw = rawLayoutFor('quarto', []); const first = raw[0]!;
    const saved = layoutPositions(raw.map(i => i.id === first.id ? { ...i, variant: 'dark' } : i));
    expect(mergePositions(raw, saved).find(i => i.id === first.id)!.variant).toBe('dark');
  });
});
