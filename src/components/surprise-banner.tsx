import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Gift, ArrowUpRight } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Button } from '@/components/ui/button';
import { exchangesQuery } from '@/services/surprises';
/** Shows the partner's live surprise exchange right on the dashboard. */
export function SurpriseBanner() {
  const data = useRelationship();
  const rel = data.relationship?.id;
  const q = useQuery({ ...exchangesQuery(rel ?? ''), enabled: !!rel && data.members.length === 2 });
  const active = q.data?.find(e => !['complete', 'cancelled'].includes(e.phase));
  if (!active) return null;
  const invited = active.guest_id === data.profile.id && active.phase === 'waiting';
  return <div className="connection-notice"><Gift size={17} /><span>{invited ? 'Seu par criou uma Troca a Dois com os Robôs da Surpresa!' : 'Vocês têm uma Troca a Dois em andamento.'}</span><Button variant="link" asChild><Link to="/surpresas/$id" params={{ id: active.id }}>{invited ? 'Entrar na troca' : 'Abrir sala'}<ArrowUpRight /></Link></Button></div>;
}
