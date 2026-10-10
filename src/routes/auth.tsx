import { z } from 'zod';
import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/components/auth-page';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/auth')({ validateSearch: z.object({next:z.string().optional()}), head:()=>pageHead('Entre na sua conta','Entre ou crie sua conta individual para cuidar do relacionamento a dois.'), component:()=> <AuthPage next={Route.useSearch().next}/> });