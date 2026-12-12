import { createFileRoute } from '@tanstack/react-router';
import { Missions } from '@/components/missions-wallet';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/missoes')({ head: () => pageHead('Missões do casal', 'Moedas e missões do casal.'), component: Missions });
