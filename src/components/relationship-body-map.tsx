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
import personOne from '@/assets/map-person-one.jpg';
import personTwo from '@/assets/map-person-two.jpg';

export function RelationshipBodyMap() {
  const data = useRelationship();
  const [mode, setMode] = useState<MapMode>('couple'); const [person, setPerson] = useState(0);
  const [selection, setSelection] = useState<{ name: string; areas: Row<'relationship_areas'>[] } | null>(null);
  const [draft, setDraft] = useState<{kind:'action'; title:string; description:string; area_id:string; source_type:string; source_id?:string; problem?:string} | null>(null);
  const members = [...data.members].sort((a,b) => a.joined_at.localeCompare(b.joined_at));
  const silhouettes = [members[0], members[1]];
  const areaValues = data.areas.map(area => ({area,insight:areaInsight(data,area.id),value:mapValue(areaInsight(data,area.id),mode)}));
  const rated = areaValues.filter(row=>row.value.score!==null);
  const average = rated.length ? rated.reduce((sum,row)=>sum+(row.value.score??0),0)/rated.length : null;
  const differences = areaValues.filter(row=>row.insight.difference!==null).sort((a,b)=>(b.insight.difference??0)-(a.insight.difference??0)).slice(0,3);
  function createAction(area: Row<'relationship_areas'>) {
    const alert = data.alerts.find(row => row.relationship_id === area.relationship_id && row.area_id === area.id && row.status !== 'resolved');
    setSelection(null); setDraft({kind:'action', title: `${alert ? 'Recuperar' : 'Cuidar de'} ${area.name}`, description:'', area_id:area.id, source_type: alert ? 'regression' : 'manual', ...(alert ? {source_id:alert.id, problem:`Nota anterior ${alert.previous_score}/5 → atual ${alert.new_score}/5.`} : {})});
  }
  return <section className="body-map-section" aria-label="Mapa de Satisfação do Casal"><div className="section-top map-heading"><div><p className="eyebrow"><ScanLine size={14}/> PERCEPÇÕES EM CONEXÃO</p><h2>Mapa de Satisfação do Casal</h2></div><div className="map-mode" role="group" aria-label="Modo do mapa">{([{id:'couple',name:'Visão do casal'},{id:'mine',name:'Meu mapa'},{id:'partner',name:'Mapa do parceiro'}] as const).map(item => <Button key={item.id} variant={mode === item.id ? 'secondary' : 'ghost'} size="sm" aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>{item.name}</Button>)}</div></div>
    <div className="map-workspace"><div className="map-stage"><div className="map-stage-label"><Activity size={14}/><span>{mode === 'couple' ? 'Satisfação consolidada' : mode === 'mine' ? 'Sua percepção' : 'Percepção compartilhada'}</span></div>
      <div className="mobile-person-control"><Button variant="ghost" size="icon" aria-label="Silhueta anterior" onClick={() => setPerson(person === 0 ? 1 : 0)}><ChevronLeft/></Button><span>{silhouettes[person]?.profiles?.name ?? 'Aguardando parceiro'}</span><Button variant="ghost" size="icon" aria-label="Próxima silhueta" onClick={() => setPerson(person === 0 ? 1 : 0)}><ChevronRight/></Button></div>
      <div className="silhouettes">{silhouettes.map((member,index) => <figure key={member?.id ?? `waiting-${index}`} className={`silhouette ${person === index ? 'mobile-active' : ''}`}><svg viewBox="0 0 200 400" aria-label={`Mapa corporal de ${member?.profiles?.name ?? 'parceiro aguardando convite'}`} className="body-svg"><image href={index===0?personOne:personTwo} x="0" y="0" width="200" height="400" preserveAspectRatio="xMidYMid meet" aria-hidden="true"/>{bodyRegions.map(region => {
        // Couple mode deliberately paints both silhouettes with the same consolidated map.
        // Individual modes reveal data only on the corresponding person's silhouette.
        const relevant = member && (mode === 'couple' || (mode === 'mine' ? member.user_id === data.user.id : member.user_id !== data.user.id));
        const insight = regionInsight(data, region, mode);
        return <BodyRegion key={region.id} id={region.id} name={`${member?.profiles?.name ?? 'Parceiro'} · ${region.name}`} score={relevant ? insight.score : null} incomplete={Boolean(relevant && insight.incomplete)} regressed={Boolean(relevant && insight.regressed)} selected={selection?.name === region.name} onSelect={() => setSelection({ name:region.name, areas:insight.areas })}/>;
      })}</svg><figcaption><span className="person-dot"/>{member?.profiles?.name ?? 'Aguardando parceiro'}<small>{member ? member.user_id === data.user.id ? 'Você' : 'Seu parceiro' : 'Sem vínculo'}</small></figcaption></figure>)}</div>
      <p className="map-metaphor">Associações simbólicas do relacionamento, sem significado diagnóstico.</p>
    </div><aside className="map-area-sidebar"><div className="section-top"><h3>20 áreas, uma conexão</h3><span className="mini-label">{data.areas.length} áreas</span></div>{mode === 'partner' && !data.relationship?.share_individual_scores && <p className="privacy-note"><ShieldCheck size={16}/>Notas individuais não compartilhadas.</p>}<div className="map-area-list">{data.areas.map(area => { const insight = areaInsight(data,area.id); const value = mapValue(insight,mode); return <Button variant="ghost" key={area.id} className="map-area-item" onClick={() => setSelection({name:area.name,areas:[area]})}><i className={`heat-dot ${satisfactionClass(value.score)}`}/><span>{area.name}<small>{value.score === null ? mode === 'partner' && !insight.canSeePartner ? 'Não compartilhada' : 'Sem avaliação' : value.incomplete ? 'Avaliação incompleta' : `${value.score.toFixed(1)} / 5`}{insight.regressed && mode === 'couple' ? ' · Regressão' : (value.change ?? 0) < 0 ? ' · Regressão' : ''}</small></span><ArrowUpRight size={14}/></Button>; })}{data.areas.length === 0 && <p className="form-note">As áreas aparecem após a criação do relacionamento.</p>}</div></aside></div>
    <div className="map-summary"><section className="map-summary-section"><h3>{mode==='couple'?'Satisfação geral do casal':mode==='mine'?'Sua satisfação':'Satisfação do parceiro'}</h3><div className={`satisfaction-dial ${satisfactionClass(average)}`}><svg viewBox="0 0 160 140" aria-hidden="true"><path className="dial-track" d="M30 115 A62 62 0 1 1 130 115"/><path className="dial-value" d="M30 115 A62 62 0 1 1 130 115" pathLength="100" strokeDasharray={`${average===null?0:average*20} 100`}/></svg><div><strong>{average?.toFixed(1)??'—'}</strong><small>de 5</small></div></div><p>{rated.length} de {data.areas.length} áreas avaliadas{rated.some(row=>row.value.incomplete)?' · Incompleta':''}</p></section><section className="map-summary-section"><h3>Resumo das áreas</h3>{[{name:'Excelência',min:4,max:5.1,tone:'heat-5'},{name:'Satisfatória',min:3,max:4,tone:'heat-4'},{name:'Em atenção',min:2,max:3,tone:'heat-3'},{name:'Crítica',min:1,max:2,tone:'heat-1'}].map(level=>{const count=rated.filter(row=>(row.value.score??0)>=level.min&&(row.value.score??0)<level.max).length;return <div className={`map-distribution ${level.tone}`} key={level.name}><i className="heat-dot"/><span>{level.name}</span><svg viewBox="0 0 60 6" aria-hidden="true"><rect className="distribution-track" width="60" height="6" rx="3"/><rect className="distribution-value" width={data.areas.length?60*count/data.areas.length:0} height="6" rx="3"/></svg><b>{count}</b></div>;})}<p>{data.areas.length-rated.length} sem avaliação</p></section><section className="map-summary-section"><h3>Diferenças de percepção</h3>{differences.length?differences.map(row=><Button variant="ghost" className="map-difference" key={row.area.id} onClick={()=>setSelection({name:row.area.name,areas:[row.area]})}><span>{row.area.name}<small>Você {row.insight.mine} · Parceiro {row.insight.other}</small></span><b>{row.insight.difference}</b></Button>):<p>Aguardando notas compartilhadas dos dois.</p>}</section></div>
    <SatisfactionLegend/>
    <SatisfactionDetailPanel open={Boolean(selection)} regionName={selection?.name ?? 'Área'} areas={selection?.areas ?? []} mode={mode} onClose={() => setSelection(null)} onAction={createAction}/><RecordForm draft={draft} onClose={() => setDraft(null)}/>
  </section>;
}