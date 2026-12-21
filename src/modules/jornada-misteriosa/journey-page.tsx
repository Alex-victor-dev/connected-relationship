import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Empty } from '@/components/common';
import { CommandCenter } from './command-center';
import { ParticipantJourneys } from './participant';
import { useJourneyBell } from './services';

export function JourneyPage() {
  const data = useRelationship();
  useJourneyBell(data.profile.id);
  if (!data.relationship || data.members.length < 2) return <Empty title="Jornada Misteriosa" description="Conecte seu par para preparar experiências secretas." />;
  return <div className="space-y-8" data-testid="journey-page">
    <Link to="/universo" className="form-note inline-flex items-center gap-1"><ArrowLeft size={14} />Nosso Universo</Link>
    <ParticipantJourneys />
    <CommandCenter />
  </div>;
}
