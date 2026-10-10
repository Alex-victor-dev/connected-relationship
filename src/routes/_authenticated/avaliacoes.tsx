import { createFileRoute } from '@tanstack/react-router';
import { Evaluations } from '@/components/evaluations';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/avaliacoes')({ validateSearch:(search:Record<string,unknown>):{area?:string}=>typeof search['area']==='string'?{area:search['area']}:{}, head:()=>pageHead('Avaliações','Registre sua percepção nas vinte áreas do relacionamento.'), component:Evaluations });
