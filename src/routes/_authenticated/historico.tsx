import { createFileRoute } from '@tanstack/react-router';
import { History } from '@/components/history';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/historico')({ head:()=>pageHead('Histórico','Conheçam sua evolução com avaliações e eventos reais.'), component:History });
