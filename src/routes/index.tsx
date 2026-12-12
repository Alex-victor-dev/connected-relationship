import { createFileRoute } from '@tanstack/react-router';
import { Landing } from '@/components/landing';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/')({ head:()=>pageHead('O amor de vocês merece mais que a rotina','Comecem gratuitamente, sem cartão, no universo digital para casais: surpresas, brincadeiras e evolução do relacionamento. Casal VIP opcional dentro do app.'), component:Landing });
