import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Empty, Loading } from '@/components/common';
import { isVip } from '@/lib/vip';
import { CommandCenter } from './command-center';
import { ParticipantJourneys } from './participant';
import { journeyAccess } from './rules';
import { organizerQuery, participantQuery, useJourneyBell } from './services';
import { VipShowcase } from './vip-showcase';

const LIVE = ['active', 'paused'];
export function JourneyPage({ focus, reveal }: { focus: string | null; reveal: boolean }) {
  const data = useRelationship();
  const rel = data.relationship?.id ?? ''; const uid = data.profile.id;
  const paired = !!data.relationship && data.members.length === 2;
  useJourneyBell(uid);
  const org = useQuery({ ...organizerQuery(rel, uid), enabled: paired });
  const part = useQuery({ ...participantQuery(rel), enabled: paired });
  if (!paired) return <Empty title="Jornada Misteriosa" description="Conecte seu par para preparar experiências secretas." />;
  const vip = isVip(data.relationship);
  if (!vip && (org.isPending || part.isPending)) return <Loading />;
  const mine = org.data?.journey ?? null; const theirs = part.data ?? [];
  // The server decides too: create_mystery_journey refuses a couple without an active VIP.
  const access = journeyAccess(vip, (!!mine && LIVE.includes(mine.status)) || theirs.some(j => LIVE.includes(j.status)), !!mine || theirs.length > 0);
  return <div className="space-y-8" data-testid="journey-page">
    <Link to="/universo" className="form-note inline-flex items-center gap-1"><ArrowLeft size={14} />Nosso Universo</Link>
    {access === 'showcase' ? <VipShowcase /> : <><ParticipantJourneys focus={focus} reveal={reveal} /><CommandCenter canCreate={vip} /></>}
  </div>;
}
