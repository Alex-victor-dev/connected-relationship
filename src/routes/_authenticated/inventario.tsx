import { createFileRoute } from '@tanstack/react-router';
import { Inventory } from '@/components/inventory';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/inventario')({ head: () => pageHead('Nosso Inventário', 'Tudo que o casal já comprou.'), component: Inventory });
