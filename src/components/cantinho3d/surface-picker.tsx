import { useState } from 'react';
import { Check, Columns3, Grid2X2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Scene3D } from '@/lib/room3d';

type Surface = 'floor' | 'wall';
type Finish = { color: string; pattern: string };
type Choices = Record<Surface, Finish>;
const COLORS = [
  { key: 'pearl', label: 'Pérola' },
  { key: 'sage', label: 'Sálvia' },
  { key: 'rose', label: 'Rosa' },
  { key: 'stone', label: 'Pedra' },
] as const;
const PATTERNS = {
  floor: [{ key: 'planks', label: 'Tábuas' }, { key: 'tiles', label: 'Ladrilhos' }, { key: 'plain', label: 'Liso' }],
  wall: [{ key: 'plain', label: 'Pintura' }, { key: 'panels', label: 'Painéis' }, { key: 'brick', label: 'Tijolos' }],
} as const;
const DEFAULT: Choices = { floor: { color: 'stone', pattern: 'planks' }, wall: { color: 'pearl', pattern: 'plain' } };

/** Session-only finish samples; this stage never mutates shell meshes or saved furniture. */
export function SurfacePicker({ scene }: { scene: Scene3D }) {
  const [surface, setSurface] = useState<Surface>('floor');
  const [byScene, setByScene] = useState<Partial<Record<Scene3D, Choices>>>({});
  const choices = byScene[scene] ?? DEFAULT;
  const selected = choices[surface];
  const update = (change: Partial<Finish>) => setByScene(previous => ({
    ...previous, [scene]: { ...(previous[scene] ?? DEFAULT), [surface]: { ...selected, ...change } },
  }));
  return <section className="c3d-surface-picker mb-3 border-y border-border py-3" aria-label="Acabamentos do cômodo">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex gap-2" role="group" aria-label="Superfície">
        <Button variant={surface === 'floor' ? 'secondary' : 'ghost'} aria-pressed={surface === 'floor'} onClick={() => setSurface('floor')}><Grid2X2 /> Piso</Button>
        <Button variant={surface === 'wall' ? 'secondary' : 'ghost'} aria-pressed={surface === 'wall'} onClick={() => setSurface('wall')}><Columns3 /> Parede</Button>
      </div>
      <span className="text-xs text-muted-foreground">Amostra</span>
    </div>
    <div className="mt-3 grid grid-cols-[80px_minmax(0,1fr)] gap-3">
      <div className={`c3d-finish-sample c3d-tone-${selected.color} c3d-pattern-${selected.pattern}`} role="img" aria-label={`Amostra de ${surface === 'floor' ? 'piso' : 'parede'}`} />
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Cor do acabamento">
          {COLORS.map(color => <Button key={color.key} size="icon" variant="outline" className={`c3d-finish-swatch c3d-tone-${color.key}`} aria-label={color.label} title={color.label} aria-pressed={selected.color === color.key} onClick={() => update({ color: color.key })}>{selected.color === color.key && <Check />}</Button>)}
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Textura do acabamento">
          {PATTERNS[surface].map(pattern => <Button key={pattern.key} size="sm" variant={selected.pattern === pattern.key ? 'secondary' : 'ghost'} aria-pressed={selected.pattern === pattern.key} onClick={() => update({ pattern: pattern.key })}>{pattern.label}</Button>)}
        </div>
      </div>
    </div>
  </section>;
}