import { createFileRoute } from '@tanstack/react-router';
import { StagePage } from '@/modules/jornada-misteriosa/stage';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/nossa-jornada')({ head: () => pageHead('Nossa Jornada', 'Os capítulos do relacionamento: namorados, noivos e casados.'), component: StagePage });
