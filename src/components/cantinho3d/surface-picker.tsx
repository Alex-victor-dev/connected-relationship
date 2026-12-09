import { useState } from 'react';
import { Check, Columns3, Grid2X2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DEFAULT_FINISHES, type Finish, type Surface, type SurfaceChoices } from '@/lib/furniture/surfaces';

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
/** Controlled choices apply immediately; the parent keeps them per room for this session. */
export function SurfacePicker({ choices = DEFAULT_FINISHES, onChange }: { choices?: SurfaceChoices; onChange: (surface: Surface, finish: Finish) => void }) {
  const [surface, setSurface] = useState<Surface>('floor');
  const selected = choices[surface];
  const update = (change: Partial<Finish>) => onChange(surface, { ...selected, ...change });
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