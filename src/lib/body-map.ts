import type { RelationshipData, Row } from '@/services/relationship';

export type MapMode = 'couple' | 'mine' | 'partner';
export type BodyRegionId = 'head' | 'throat' | 'shoulders' | 'chest' | 'center' | 'pelvis' | 'arms' | 'hands' | 'legs' | 'whole';
export const bodyRegions: { id: BodyRegionId; name: string; positions: number[] }[] = [
  { id: 'head', name: 'Cabeça', positions: [4, 6, 10, 14, 17] },
  { id: 'throat', name: 'Garganta', positions: [6] },
  { id: 'shoulders', name: 'Ombros', positions: [12, 17] },
  { id: 'chest', name: 'Peito e coração', positions: [2, 5, 7, 10, 12, 14, 15] },
  { id: 'center', name: 'Centro do corpo', positions: [8, 19] },
  { id: 'pelvis', name: 'Região pélvica', positions: [1] },
  { id: 'arms', name: 'Braços', positions: [3, 11, 13, 18] },
  { id: 'hands', name: 'Mãos', positions: [3, 11, 13, 19] },
  { id: 'legs', name: 'Pernas', positions: [18, 20] },
  { id: 'whole', name: 'Corpo inteiro', positions: [9, 16] },
];
// Semantic names, rather than row order, keep the original twenty dimensions stable.
const areaNames = ['Sexualidade e intimidade', 'Carinho e afeto', 'Lazer e diversão', 'Felicidade e satisfação', 'Conexão emocional', 'Comunicação', 'Confiança', 'Lealdade e fidelidade', 'Respeito', 'Admiração', 'Companheirismo', 'Apoio emocional', 'Reciprocidade', 'Atenção e prioridade', 'Romance', 'Compatibilidade', 'Resolução de conflitos', 'Liberdade e individualidade', 'Parceria financeira', 'Futuro e propósito'];
const normalize = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function regionAreas(areas: Row<'relationship_areas'>[], region: typeof bodyRegions[number]) {
  const names = region.positions.map(position => normalize(areaNames[position - 1] ?? ''));
  return areas.filter(area => names.includes(normalize(area.name)));
}
export function satisfactionClass(score: number | null) {
  return score === null ? 'heat-unrated' : `heat-${Math.max(1, Math.min(5, Math.round(score)))}`;
}
export function areaInsight(data: RelationshipData, areaId: string) {
  const partnerId = data.members.find(member => member.user_id !== data.user.id)?.user_id;
  const rows = data.evaluations.filter(row => row.relationship_id === data.relationship?.id && row.area_id === areaId);
  const own = rows.filter(row => row.evaluator_id === data.user.id).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
  // RLS already filters rows; also enforce sharing and answer-first in the presentation layer.
  const canSeePartner = Boolean(data.relationship?.share_individual_scores && own.length && partnerId);
  const partner = canSeePartner ? rows.filter(row => row.evaluator_id === partnerId).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id)) : [];
  const mine = own[0]?.score ?? null;
  const other = partner[0]?.score ?? null;
  const average = mine !== null && other !== null ? (mine + other) / 2 : null;
  const previous = own[1] && partner[1] ? (own[1].score + partner[1].score) / 2 : null;
  const mineChange = own[0] && own[1] ? own[0].score - own[1].score : null;
  const otherChange = partner[0] && partner[1] ? partner[0].score - partner[1].score : null;
  const dates = [own[0]?.created_at, partner[0]?.created_at].filter((date): date is string => Boolean(date)).sort();
  return { mine, other, average, previous, minePrevious: own[1]?.score ?? null, otherPrevious: partner[1]?.score ?? null, mineChange, otherChange,
    change: average !== null && previous !== null ? average - previous : null,
    difference: mine !== null && other !== null ? Math.abs(mine - other) : null,
    lastDate: dates.at(-1) ?? null, canSeePartner, regressed: (mineChange ?? 0) < 0 || (otherChange ?? 0) < 0 };
}
export function mapValue(insight: ReturnType<typeof areaInsight>, mode: MapMode) {
  if (mode === 'mine') return { score: insight.mine, previous: insight.minePrevious, change: insight.mineChange, incomplete: false };
  if (mode === 'partner') return { score: insight.other, previous: insight.otherPrevious, change: insight.otherChange, incomplete: false };
  return { score: insight.average ?? insight.mine ?? insight.other, previous: insight.previous, change: insight.change, incomplete: insight.average === null && (insight.mine !== null || insight.other !== null) };
}
export function regionInsight(data: RelationshipData, region: typeof bodyRegions[number], mode: MapMode) {
  const areas = regionAreas(data.areas.filter(area => area.relationship_id === data.relationship?.id), region);
  const values = areas.map(area => mapValue(areaInsight(data, area.id), mode));
  const rated = values.filter((value): value is typeof value & { score: number } => value.score !== null);
  return { areas, score: rated.length ? rated.reduce((total, value) => total + value.score, 0) / rated.length : null,
    incomplete: rated.length > 0 && (rated.length < areas.length || rated.some(value => value.incomplete)),
    regressed: areas.some(area => { const insight = areaInsight(data, area.id); return mode === 'couple' ? insight.regressed : (mapValue(insight, mode).change ?? 0) < 0; }), rated: rated.length };
}
export const trendLabel = (change: number | null) => change === null ? 'Sem comparação anterior' : change > 0 ? 'Melhorou' : change < 0 ? 'Regrediu' : 'Manteve';