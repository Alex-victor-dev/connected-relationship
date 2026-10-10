import { useState } from 'react';
import { ArrowUpRight, ListPlus, TrendingDown } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useRelationship } from '@/components/relationship-context';
import { Button } from '@/components/ui/button';
import { RecordForm } from '@/components/records';
import { formatDate } from '@/lib/scores';
export function RegressionAlertList() {
  const data = useRelationship();
  const [selected,setSelected] = useState<typeof data.alerts[number] | null>(null);
  const alerts = data.alerts.filter(row => row.relationship_id === data.relationship?.id && row.status !== 'resolved');
  return <section className="analytics-section"><div className="section-top"><div><h2>Regressões em acompanhamento</h2><p>{alerts.length} alerta(s) aberto(s)</p></div><Button variant="ghost" size="icon" aria-label="Ver histórico de regressões" asChild><Link to="/historico"><ArrowUpRight/></Link></Button></div>{alerts.length === 0 ? <p className="analytics-empty">Nenhuma regressão aberta.</p> : alerts.slice(0,4).map(alert => <div className="analytics-row" key={alert.id}><TrendingDown className="danger-text" size={18}/><div><strong>{data.areas.find(area => area.id === alert.area_id)?.name}</strong><small>{alert.previous_score} → {alert.new_score} · {formatDate(alert.created_at)}</small></div><Button variant="outline" size="icon" aria-label={`Criar ação para ${data.areas.find(area => area.id === alert.area_id)?.name}`} onClick={() => setSelected(alert)}><ListPlus/></Button></div>)}<RecordForm draft={selected ? {kind:'action',title:`Recuperar ${data.areas.find(area => area.id === selected.area_id)?.name}`,description:'',problem:`Nota anterior ${selected.previous_score}/5 → atual ${selected.new_score}/5.`,area_id:selected.area_id,source_type:'regression',source_id:selected.id} : null} onClose={() => setSelected(null)}/></section>;
}