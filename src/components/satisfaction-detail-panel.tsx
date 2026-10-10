import { Link } from '@tanstack/react-router';
import { ArrowUpRight, ListPlus, ShieldCheck } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Modal } from '@/components/common';
import { Button } from '@/components/ui/button';
import { areaInsight, mapValue, trendLabel, satisfactionClass, type MapMode } from '@/lib/body-map';
import { formatDate } from '@/lib/scores';
import type { Row } from '@/services/relationship';
import { EvolutionChart } from '@/components/evolution-chart';

export function SatisfactionDetailPanel({ areas, regionName, mode, open, onClose, onAction }: {
  areas: Row<'relationship_areas'>[]; regionName: string; mode: MapMode; open: boolean; onClose: () => void; onAction: (area: Row<'relationship_areas'>) => void;
}) {
  const data = useRelationship();
  const first = [...data.members].sort((a,b) => a.joined_at.localeCompare(b.joined_at));
  return <Modal open={open} onOpenChange={value => { if (!value) onClose(); }} title={regionName} description="Mapa de Satisfação do Casal"><div className="detail-area-list">{areas.length === 0 && <p className="form-note">Nenhuma área disponível nesta região.</p>}{areas.map(area => {
    const insight = areaInsight(data, area.id); const value = mapValue(insight, mode);
    const complaints = data.complaints.filter(row => row.relationship_id === area.relationship_id && row.area_id === area.id && row.visibility === 'shared');
    const suggestions = data.suggestions.filter(row => row.relationship_id === area.relationship_id && row.area_id === area.id);
    const actions = data.actions.filter(row => row.relationship_id === area.relationship_id && row.area_id === area.id && !['concluida','cancelada'].includes(row.status));
    return <section key={area.id} className="detail-area"><div className="section-top"><h3>{area.name}</h3><strong className={`detail-score ${satisfactionClass(value.score)}`}>{value.score?.toFixed(1) ?? '—'}<small>/5</small></strong></div><p className="detail-description">{area.description}</p><dl className="detail-metrics">{first.map(member => <div key={member.id}><dt>{member.profiles?.name ?? 'Participante'}{member.user_id === data.user.id ? ' · você' : ''}</dt><dd>{(member.user_id === data.user.id ? insight.mine : insight.other)?.toFixed(1) ?? (member.user_id !== data.user.id && !insight.canSeePartner ? 'Não compartilhada' : 'Sem avaliação')}</dd></div>)}<div><dt>Média do casal</dt><dd>{insight.average?.toFixed(1) ?? 'Incompleta'}</dd></div><div><dt>Diferença de percepção</dt><dd>{insight.difference === null ? '—' : `${insight.difference} ponto(s)`}</dd></div><div><dt>Nota anterior · {mode === 'mine' ? 'você' : mode === 'partner' ? 'parceiro' : 'casal'}</dt><dd>{value.previous?.toFixed(1) ?? '—'}</dd></div><div><dt>Tendência</dt><dd className={(value.change ?? 0) < 0 ? 'danger-text' : (value.change ?? 0) > 0 ? 'positive' : ''}>{trendLabel(value.change)}</dd></div><div><dt>Meta atual</dt><dd>{area.target_level}/5</dd></div><div><dt>Última avaliação</dt><dd>{insight.lastDate ? formatDate(insight.lastDate) : 'Sem avaliação'}</dd></div></dl>
      {!insight.canSeePartner && <p className="privacy-note"><ShieldCheck size={15}/>A nota do parceiro só aparece com compartilhamento ativo e depois da sua avaliação.</p>}
      {insight.regressed && <div className="regression-note">{(insight.mineChange ?? 0) < 0 && <p>Sua nota: {insight.minePrevious} → {insight.mine} · Regrediu</p>}{(insight.otherChange ?? 0) < 0 && <p>Nota do parceiro: {insight.otherPrevious} → {insight.other} · Regrediu</p>}</div>}
      <div className="related-records">{[{name:'Reclamações compartilhadas', rows:complaints, to:'/reclamacoes'}, {name:'Sugestões e melhorias', rows:suggestions, to:'/sugestoes'}, {name:'Ações pendentes', rows:actions, to:'/plano'}].map(group => <div key={group.name}><h4>{group.name} <span>{group.rows.length}</span></h4>{group.rows.map(row => <Link key={row.id} to={group.to} className="related-link">{row.title}<ArrowUpRight size={14}/></Link>)}</div>)}</div>
      {insight.average !== null && <EvolutionChart evaluations={data.evaluations.filter(row => row.relationship_id === area.relationship_id && row.area_id === area.id)} userId={data.user.id} areaId={area.id}/>}
      <div className="record-controls"><Button variant="outline" asChild><Link to="/avaliacoes" search={{area:area.id}}>Ver detalhes<ArrowUpRight/></Link></Button><Button onClick={() => onAction(area)}><ListPlus/>Criar ação de melhoria</Button></div>
    </section>;
  })}</div></Modal>;
}