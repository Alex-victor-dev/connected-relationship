import { Link } from '@tanstack/react-router';
import { ClipboardCheck, HeartHandshake, Link2, Users } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/scores';
export function RelationshipOverview() {
  const data = useRelationship();
  const members = [...data.members].sort((a,b) => a.joined_at.localeCompare(b.joined_at));
  const last = data.evaluations.map(row => row.created_at).sort().at(-1);
  return <header className="relationship-overview"><div><p className="eyebrow">NOSSO RELACIONAMENTO</p><h1>{data.relationship?.name || 'Nossa conexão'}</h1><div className="overview-meta"><span className={members.length === 2 ? 'positive' : ''}><Link2 size={14}/>{members.length === 2 ? 'Duas contas conectadas' : 'Aguardando seu parceiro'}</span><span>{last ? `Avaliações atualizadas em ${formatDate(last)}` : 'Primeiras avaliações pendentes'}</span></div></div><div className="overview-partners">{members.map(member => <div className="overview-person" key={member.id}>{member.profiles?.avatar_url ? <img className="avatar-circle" src={member.profiles.avatar_url} alt={member.profiles.name}/> : <span className="avatar-circle">{member.profiles?.name.slice(0,1).toUpperCase() ?? <Users size={18}/>}</span>}<span>{member.profiles?.name ?? 'Participante'}</span></div>)}{!members.length && <HeartHandshake className="positive" size={28}/>}</div><Button asChild><Link to="/avaliacoes" search={{}}><ClipboardCheck/>Nova avaliação</Link></Button></header>;
}