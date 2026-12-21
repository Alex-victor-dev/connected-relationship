import { createFileRoute } from '@tanstack/react-router';
import { WeddingPage } from '@/modules/jornada-misteriosa/stage';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/nosso-casamento')({ head: () => pageHead('Nosso Casamento', 'O espaço do casamento, desbloqueado no noivado.'), component: WeddingPage });
