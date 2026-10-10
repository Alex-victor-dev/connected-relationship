import { createFileRoute } from '@tanstack/react-router';
import { AccountSettings } from '@/components/relationship-settings';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/configuracoes')({ head:()=>pageHead('Configurações','Cuide do seu perfil e da segurança da sua conta.'), component:AccountSettings });
