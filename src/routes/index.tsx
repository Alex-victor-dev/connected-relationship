import { createFileRoute } from '@tanstack/react-router';
import { Landing } from '@/components/landing';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/')({ head:()=>pageHead('O amor de vocês merece mais que a rotina','Um universo exclusivo para casais: Cantinho 3D, surpresas, brincadeiras e evolução do relacionamento. Uma assinatura, dois acessos.'), component:Landing });
