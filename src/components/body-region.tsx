import type { BodyRegionId } from '@/lib/body-map';
import { satisfactionClass } from '@/lib/body-map';

const points: Record<BodyRegionId, {x:number;y:number;label?:string;side?:'left'|'right'}> = {
  head:{x:100,y:36,label:'Conexão',side:'left'},
  throat:{x:100,y:65},
  shoulders:{x:130,y:81},
  chest:{x:104,y:108,label:'Afeto',side:'right'},
  center:{x:98,y:163,label:'Parceria',side:'left'},
  pelvis:{x:103,y:200,label:'Intimidade',side:'right'},
  arms:{x:55,y:139},
  hands:{x:153,y:196},
  legs:{x:84,y:282,label:'Propósito',side:'left'},
  whole:{x:100,y:377,label:'Sintonia',side:'right'},
};
export function BodyRegion({ id, name, score, incomplete, regressed, selected, onSelect }: {
  id: BodyRegionId; name: string; score: number | null; incomplete: boolean; regressed: boolean; selected: boolean; onSelect: () => void;
}) {
  const label = `${name}: ${score === null ? 'Sem avaliação' : `${score.toFixed(1)} de 5`}${incomplete ? ', avaliação incompleta' : ''}${regressed ? ', regressão registrada' : ''}`;
  const point = points[id];
  const left = point.side === 'left';
  const boxX = left ? 1 : 140;
  const boxY = point.y - 19;
  return <g className={`body-region ${satisfactionClass(score)} ${selected ? 'selected' : ''} ${incomplete ? 'incomplete' : ''}`} role="button" tabIndex={0} aria-label={label} aria-pressed={selected} onClick={onSelect} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(); } }}>
    <title>{label}</title>
    {point.label && <><path className="hotspot-line" d={`M${point.x} ${point.y} L${left?68:132} ${point.y} L${left?59:140} ${boxY+14}`}/><rect className="hotspot-label-box" x={boxX} y={boxY} width="59" height="29" rx="3"/><text className="hotspot-score" x={boxX+6} y={boxY+12}>{score===null?'—':score.toFixed(1)}{regressed?' ↓':''}</text><text className="hotspot-caption" x={boxX+6} y={boxY+23}>{point.label}</text></>}
    <circle className="hotspot-hit" cx={point.x} cy={point.y} r="11"/>
    <circle className="hotspot-halo" cx={point.x} cy={point.y} r="9"/>
    <circle className="hotspot-core" cx={point.x} cy={point.y} r={id==='chest'?4.5:3}/>
  </g>;
}