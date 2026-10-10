import { useState } from 'react';
import { Activity, ArrowUpRight, ChevronLeft, ChevronRight, ScanLine, ShieldCheck } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Button } from '@/components/ui/button';
import { BodyRegion } from '@/components/body-region';
import { SatisfactionLegend } from '@/components/satisfaction-legend';
import { SatisfactionDetailPanel } from '@/components/satisfaction-detail-panel';
import { RecordForm } from '@/components/records';
import { bodyRegions, regionInsight, areaInsight, mapValue, satisfactionClass, type MapMode } from '@/lib/body-map';
import type { Row } from '@/services/relationship';

export function RelationshipBodyMap() {
  const data = useRelationship();
  const [mode, setMode] = useState<MapMode>('couple'); const [person, setPerson] = useState(0);
  const [selection, setSelection] = useState<{ name: string; areas: Row<'relationship_areas'>[] } | null>(null);
  const [draft, setDraft] = useState<{kind:'action'; title:string; description:string; area_id:string; source_type:string; source_id?:string; problem?:string} | null>(null);
  const members = [...data.members].sort((a,b) => a.joined_at.localeCompare(b.joined_at));
  const silhouettes = [members[0], members[1]];
  function createAction(area: Row<'relationship_areas'>) {
    const alert = data.alerts.find(row => row.relationship_id === area.relationship_id && row.area_id === area.id && row.status !== 'resolved');
    setSelection(null); setDraft({kind:'action', title: `${alert ? 'Recuperar' : 'Cuidar de'} ${area.name}`, description:'', area_id:area.id, source_type: alert ? 'regression' : 'manual', ...(alert ? {source_id:alert.id, problem:`Nota anterior ${alert.previous_score}/5 → atual ${alert.new_score}/5.`} : {})});
  }
  return <section className="body-map-section" aria-label="Mapa de Satisfação do Casal"><div className="section-top map-heading"><div><p className="eyebrow"><ScanLine size={14}/> PERCEPÇÕES EM CONEXÃO</p><h2>Mapa de Satisfação do Casal</h2></div><div className="map-mode" role="group" aria-label="Modo do mapa">{([{id:'couple',name:'Visão do casal'},{id:'mine',name:'Meu mapa'},{id:'partner',name:'Mapa do parceiro'}] as const).map(item => <Button key={item.id} variant={mode === item.id ? 'secondary' : 'ghost'} size="sm" aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>{item.name}</Button>)}</div></div>
    <div className="map-workspace"><div className="map-stage"><div className="map-stage-label"><Activity size={14}/><span>{mode === 'couple' ? 'Satisfação consolidada' : mode === 'mine' ? 'Sua percepção' : 'Percepção compartilhada'}</span></div>
      <div className="mobile-person-control"><Button variant="ghost" size="icon" aria-label="Silhueta anterior" onClick={() => setPerson(person === 0 ? 1 : 0)}><ChevronLeft/></Button><span>{silhouettes[person]?.profiles?.name ?? 'Aguardando parceiro'}</span><Button variant="ghost" size="icon" aria-label="Próxima silhueta" onClick={() => setPerson(person === 0 ? 1 : 0)}><ChevronRight/></Button></div>
      <div className="silhouettes">{silhouettes.map((member,index) => <figure key={member?.id ?? `waiting-${index}`} className={`silhouette ${person === index ? 'mobile-active' : ''}`}><svg viewBox="0 0 200 515" aria-label={`Mapa corporal de ${member?.profiles?.name ?? 'parceiro aguardando convite'}`} className="body-svg"><g className="body-guides" aria-hidden="true"><path d="M100 5V465 M7 162H193 M7 270H193 M7 365H193"/><ellipse cx="100" cy="470" rx="71" ry="10"/></g>{bodyRegions.map(region => {
        // Couple mode deliberately paints both silhouettes with the same consolidated map.
        // Individual modes reveal data only on the corresponding person's silhouette.
        const relevant = member && (mode === 'couple' || (mode === 'mine' ? member.user_id === data.user.id : member.user_id !== data.user.id));
        const insight = regionInsight(data, region, mode);
        return <BodyRegion key={region.id} id={region.id} name={`${member?.profiles?.name ?? 'Parceiro'} · ${region.name}`} score={relevant ? insight.score : null} incomplete={Boolean(relevant && insight.incomplete)} regressed={Boolean(relevant && insight.regressed)} selected={selection?.name === region.name} onSelect={() => setSelection({ name:region.name, areas:insight.areas })}/>;
      })}<g className="body-symbol" aria-hidden="true"><path d="M100 150 C87 137 80 154 100 171 C120 154 113 137 100 150Z"/></g></svg><figcaption><span className="person-dot"/>{member?.profiles?.name ?? 'Aguardando parceiro'}<small>{member ? member.user_id === data.user.id ? 'Você' : 'Seu parceiro' : 'Sem vínculo'}</small></figcaption></figure>)}</div>
      <p className="map-metaphor">Associações simbólicas do relacionamento, sem significado diagnóstico.</p>
    </div><aside className="map-area-sidebar"><div className="section-top"><h3>20 áreas, uma conexão</h3><span className="mini-label">{data.areas.length} áreas</span></div>{mode === 'partner' && !data.relationship?.share_individual_scores && <p className="privacy-note"><ShieldCheck size={16}/>Notas individuais não compartilhadas.</p>}<div className="map-area-list">{data.areas.map(area => { const insight = areaInsight(data,area.id); const value = mapValue(insight,mode); return <Button variant="ghost" key={area.id} className="map-area-item" onClick={() => setSelection({name:area.name,areas:[area]})}><i className={`heat-dot ${satisfactionClass(value.score)}`}/><span>{area.name}<small>{value.score === null ? mode === 'partner' && !insight.canSeePartner ? 'Não compartilhada' : 'Sem avaliação' : value.incomplete ? 'Avaliação incompleta' : `${value.score.toFixed(1)} / 5`}{insight.regressed && mode === 'couple' ? ' · Regressão' : (value.change ?? 0) < 0 ? ' · Regressão' : ''}</small></span><ArrowUpRight size={14}/></Button>; })}{data.areas.length === 0 && <p className="form-note">As áreas aparecem após a criação do relacionamento.</p>}</div></aside></div>
    <SatisfactionLegend/>
    <SatisfactionDetailPanel open={Boolean(selection)} regionName={selection?.name ?? 'Área'} areas={selection?.areas ?? []} mode={mode} onClose={() => setSelection(null)} onAction={createAction}/><RecordForm draft={draft} onClose={() => setDraft(null)}/>
  </section>;
}