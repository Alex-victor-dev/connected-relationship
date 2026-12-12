import { createFileRoute } from '@tanstack/react-router';
import { Wallet } from '@/components/missions-wallet';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/carteira')({ head: () => pageHead('Carteira do casal', 'Moedas e missões do casal.'), component: Wallet });
