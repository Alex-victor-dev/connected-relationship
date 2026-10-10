import { createFileRoute } from '@tanstack/react-router';
import { Records } from '@/components/records';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/reclamacoes')({ head:()=>pageHead('Reclamações','Um espaço privado para registrar necessidades e oportunidades de melhoria.'), component:() => <Records kind="complaint" /> });
