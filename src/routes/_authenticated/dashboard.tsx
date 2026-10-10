import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/dashboard';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/dashboard')({ head:()=>pageHead('Nosso dashboard','Acompanhe a satisfação e o cuidado compartilhado do casal.'), component:Dashboard });
