import { createFileRoute } from '@tanstack/react-router';
import { Universe } from '@/components/universe';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/universo')({ head: () => pageHead('Nosso Universo', 'A central de experiências do casal.'), component: Universe });
