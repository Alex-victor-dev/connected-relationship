import { createFileRoute } from '@tanstack/react-router';
import { Records } from '@/components/records';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/sugestoes')({ head:()=>pageHead('Sugestões e melhorias','Proponham e aprovem juntos novos cuidados para a relação.'), component:() => <Records kind="suggestion" /> });
