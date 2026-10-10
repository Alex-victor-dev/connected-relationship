import { createFileRoute } from '@tanstack/react-router';
import { RelationshipSettings } from '@/components/relationship-settings';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/meu-relacionamento')({ head:()=>pageHead('Meu relacionamento','Gerencie seu vínculo, convites e privacidade do casal.'), component:RelationshipSettings });
