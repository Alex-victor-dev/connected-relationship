import { createFileRoute } from '@tanstack/react-router';
import { Records } from '@/components/records';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/plano')({ head:()=>pageHead('Plano de ação','Acompanhem os cuidados acordados, prazos e resultados.'), component:() => <Records kind="action" /> });
