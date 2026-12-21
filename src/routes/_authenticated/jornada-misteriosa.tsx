import { createFileRoute } from '@tanstack/react-router';
import { JourneyPage } from '@/modules/jornada-misteriosa/journey-page';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/jornada-misteriosa')({ head: () => pageHead('Jornada Misteriosa', 'Experiências secretas com missões e caixas misteriosas.'), component: JourneyPage });
