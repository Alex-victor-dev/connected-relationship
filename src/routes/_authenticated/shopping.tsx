import { createFileRoute } from '@tanstack/react-router';
import { Shopping } from '@/components/shopping';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/shopping')({ head: () => pageHead('Shopping do Amor', 'Lojas do casal para comprar com moedas.'), component: Shopping });
