import { createFileRoute } from '@tanstack/react-router';
import { Evaluations } from '@/components/evaluations';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/avaliacoes')({ validateSearch:(search:Record<string,unknown>):{area?:string}=>({area:typeof search.area==='string'?search.area:undefined}), head:()=>pageHead('Avaliações','Registre sua percepção nas vinte áreas do relacionamento.'), component:Evaluations });
