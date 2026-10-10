export const levels = [
  { score: 1, name: 'Crítico', description: 'Há sofrimento ou necessidades importantes não atendidas.' },
  { score: 2, name: 'Insatisfatório', description: 'A experiência está abaixo do esperado e precisa de cuidado.' },
  { score: 3, name: 'Satisfatório', description: 'As necessidades básicas são atendidas, com espaço para crescer.' },
  { score: 4, name: 'Excelente', description: 'Há satisfação consistente e uma conexão muito positiva.' },
  { score: 5, name: 'Excelência máxima', description: 'Esta área está em seu melhor momento; o objetivo é mantê-la.' },
];
export type ScoreRow = { area_id: string; evaluator_id: string; score: number; created_at: string };
export function areaScores(rows: ScoreRow[], areaId: string, userId: string) {
  const area = rows.filter(e => e.area_id === areaId).sort((a,b) => b.created_at.localeCompare(a.created_at));
  const mine = area.filter(e => e.evaluator_id === userId);
  const other = area.filter(e => e.evaluator_id !== userId);
  const average = mine[0] && other[0] ? (mine[0].score + other[0].score) / 2 : null;
  const previous = mine[1] && other[1] ? (mine[1].score + other[1].score) / 2 : null;
  return { mine: mine[0]?.score ?? null, other: other[0]?.score ?? null, average, previous,
    change: average !== null && previous !== null ? average - previous : null,
    difference: mine[0] && other[0] ? Math.abs(mine[0].score - other[0].score) : null,
    lastDate: area[0]?.created_at ?? null };
}
export function scoreClass(score: number | null) { return score === null ? 'score-unrated' : score >= 4 ? 'score-good' : score >= 3 ? 'score-watch' : 'score-low'; }
export function formatDate(date: string) { return new Date(date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }); }