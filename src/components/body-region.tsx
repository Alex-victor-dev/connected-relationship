import type { BodyRegionId } from '@/lib/body-map';
import { satisfactionClass } from '@/lib/body-map';

const paths: Record<BodyRegionId, string> = {
  head: 'M100 18 C79 18 73 33 75 50 C76 66 87 78 100 78 C113 78 124 66 125 50 C127 33 121 18 100 18Z',
  throat: 'M88 78 L112 78 L115 96 Q100 106 85 96Z',
  shoulders: 'M85 96 Q68 96 56 110 L47 127 L74 139 L81 120 Q100 130 119 120 L126 139 L153 127 L144 110 Q132 96 115 96 Q100 108 85 96Z',
  chest: 'M81 122 Q100 130 119 122 L128 144 L123 189 Q100 198 77 189 L72 144Z',
  center: 'M77 193 Q100 202 123 193 L128 241 Q100 255 72 241Z',
  pelvis: 'M72 245 Q100 259 128 245 L133 273 L119 300 L102 282 L98 282 L81 300 L67 273Z',
  arms: 'M46 131 L72 143 L60 191 L48 230 L42 264 L24 260 L28 220 L36 181Z M154 131 L128 143 L140 191 L152 230 L158 264 L176 260 L172 220 L164 181Z',
  hands: 'M24 265 L42 269 L40 294 Q35 307 27 305 L18 295 L18 280Z M176 265 L158 269 L160 294 Q165 307 173 305 L182 295 L182 280Z',
  legs: 'M66 283 L81 305 L96 289 L94 347 L85 412 L85 453 L51 453 Q49 444 62 435 L62 408 L59 353Z M134 283 L119 305 L104 289 L106 347 L115 412 L115 453 L149 453 Q151 444 138 435 L138 408 L141 353Z',
  whole: 'M87 479 Q100 473 113 479 L132 485 Q137 491 128 495 L72 495 Q63 491 68 485Z',
};
export function BodyRegion({ id, name, score, incomplete, regressed, selected, onSelect }: {
  id: BodyRegionId; name: string; score: number | null; incomplete: boolean; regressed: boolean; selected: boolean; onSelect: () => void;
}) {
  const label = `${name}: ${score === null ? 'Sem avaliação' : `${score.toFixed(1)} de 5`}${incomplete ? ', avaliação incompleta' : ''}${regressed ? ', regressão registrada' : ''}`;
  return <g className={`body-region ${satisfactionClass(score)} ${selected ? 'selected' : ''} ${incomplete ? 'incomplete' : ''}`} role="button" tabIndex={0} aria-label={label} aria-pressed={selected} onClick={onSelect} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(); } }}>
    <title>{label}</title><path d={paths[id]} />
    {regressed && <text x={id === 'arms' || id === 'hands' ? 33 : 100} y={{ head: 54, throat: 94, shoulders: 118, chest: 161, center: 222, pelvis: 274, arms: 203, hands: 291, legs: 364, whole: 491 }[id]} className="region-regression" textAnchor="middle">↓</text>}
  </g>;
}