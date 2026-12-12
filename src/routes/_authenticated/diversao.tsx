import { createFileRoute } from '@tanstack/react-router';
import { FunHub } from '@/components/fun-hub';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/diversao')({ head: () => pageHead('Diversão a Dois', 'Jogos, perguntas e desafios do casal.'), component: FunHub });
