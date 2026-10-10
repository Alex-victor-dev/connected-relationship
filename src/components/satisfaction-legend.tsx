import { levels } from '@/lib/scores';
export function SatisfactionLegend() {
  return <ul className="satisfaction-legend" aria-label="Legenda de satisfação">{levels.map(level => <li key={level.score}><i className={`heat-dot heat-${level.score}`} /><span><b>{level.score}</b> {level.name}</span></li>)}<li><i className="heat-dot heat-unrated" /><span>Sem avaliação</span></li></ul>;
}