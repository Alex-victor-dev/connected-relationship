import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, ShieldX, LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Brand, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { pageHead } from '@/lib/meta';

export const Route = createFileRoute('/acesso')({
  ssr: false,
  head: () => pageHead('Acesso em análise', 'Seu acesso ao Nosso Relacionamento está aguardando aprovação.'),
  component: AccessPage,
});

function AccessPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['my-access'],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase.from('user_access').select('status').eq('user_id', u.user.id).maybeSingle();
      return data?.status ?? 'PENDING';
    },
  });
  if (isLoading) return <Loading />;
  if (data === null) { navigate({ to: '/auth', replace: true }); return null; }
  if (data === 'APPROVED') { navigate({ to: '/dashboard', replace: true }); return null; }
  const blocked = data === 'BLOCKED';
  const inactive = data === 'INACTIVE';
  async function logout() { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); navigate({ to: '/auth', replace: true }); }
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-lg">
        <div className="mb-6 flex justify-center"><Brand /></div>
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
          {blocked ? <ShieldX className="text-destructive" /> : <Clock />}
        </span>
        <h1 className="text-xl font-bold text-foreground">{blocked ? 'Acesso bloqueado' : inactive ? 'Acesso inativo' : 'Acesso aguardando aprovação'}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {inactive
            ? 'Seu vínculo com o relacionamento foi encerrado, então seu acesso ficou inativo. Se receber um novo convite, abra o link para entrar novamente.'
            : blocked
            ? 'Sua conta não tem permissão para acessar o aplicativo. Fale com o administrador se achar que isso é um engano.'
            : 'Sua conta foi criada com sucesso. Assim que um administrador aprovar seu acesso, você poderá usar o aplicativo. Se você recebeu um convite do seu par, basta abrir o link do convite: seu acesso é liberado ao aceitar.'}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          {!blocked && <Button onClick={() => refetch()} disabled={isFetching}><RefreshCw className={isFetching ? 'animate-spin' : ''} />Verificar novamente</Button>}
          <Button variant="ghost" onClick={logout}><LogOut />Sair da conta</Button>
        </div>
      </div>
    </div>
  );
}
