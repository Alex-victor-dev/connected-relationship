import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/components/auth-page';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/')({ head:()=>pageHead('Excelência a dois','Seu espaço privado para satisfação, conexão e melhoria contínua do relacionamento.'), component:AuthPage });
