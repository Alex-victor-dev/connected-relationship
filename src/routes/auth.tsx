import { z } from 'zod';
import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/components/auth-page';
import { pageHead } from '@/lib/meta';
import { Link } from '@tanstack/react-router';
import { X } from 'lucide-react';
import { Landing } from '@/components/landing';
export const Route = createFileRoute('/auth')({ validateSearch: z.object({next:z.string().optional(),idle:z.string().optional()}), head:()=>pageHead('Entre na sua conta','Entre ou crie sua conta individual para cuidar do relacionamento a dois.'), component:AuthRoute });
function AuthRoute(){ const {next}=Route.useSearch(); return <><Landing/><div className="lp-auth-overlay" role="dialog" aria-modal="true" aria-label="Entrar ou criar conta"><Link to="/" className="lp-auth-backdrop" aria-label="Fechar"/><div className="lp-auth-modal"><Link to="/" className="lp-auth-close" aria-label="Fechar"><X size={18}/></Link><AuthPage next={next} embedded/></div></div></>; }