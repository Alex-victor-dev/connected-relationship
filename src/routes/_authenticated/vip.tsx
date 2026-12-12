import { createFileRoute } from '@tanstack/react-router';
import { VipCenter } from '@/components/vip-center';
import { pageHead } from '@/lib/meta';

export const Route = createFileRoute('/_authenticated/vip')({
  head: () => pageHead('Central Casal VIP', 'Conheça os planos para dois, acompanhe sua assinatura e explore as coleções do Casal VIP.'),
  component: VipCenter,
});