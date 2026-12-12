import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Ban, Search, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { PageTitle, Loading, Empty } from '@/components/common';
import { Button } from '@/components/ui/button';
import { pageHead } from '@/lib/meta';
import { formatDate } from '@/lib/scores';
import { AdminVipPayments } from '@/components/admin-vip-payments';

export const Route = createFileRoute('/_authenticated/admin')({
  head: () => pageHead('Administração', 'Gerencie o acesso dos usuários, configure planos e confira pagamentos do Casal VIP.'),
  component: AdminPage,
});

type Status = 'PENDING' | 'APPROVED' | 'BLOCKED' | 'INACTIVE';
const labels: Record<Status, string> = { PENDING: 'Pendente', APPROVED: 'Aprovado', BLOCKED: 'Bloqueado', INACTIVE: 'Inativo' };
const tone: Record<Status, string> = { PENDING: 'bg-accent text-accent-foreground', APPROVED: 'bg-primary/15 text-primary', BLOCKED: 'bg-destructive/15 text-destructive', INACTIVE: 'bg-muted text-muted-foreground' };

function AdminPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Status | 'ALL'>('ALL');
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => { const { data, error } = await supabase.rpc('admin_list_users'); if (error) throw error; return data; },
    retry: false,
  });
  const rows = useMemo(() => (data ?? []).filter(u =>
    (filter === 'ALL' || u.status === filter) &&
    (`${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()))), [data, q, filter]);

  if (isLoading) return <Loading />;
  if (error) return <Empty title="Acesso restrito" description="Somente administradores podem ver esta página." />;
  const users = data ?? [];
  const count = (s: Status) => users.filter(u => u.status === s).length;

  async function setStatus(id: string, status: Status) {
    const { error } = await supabase.rpc('admin_set_user_status', { _user_id: id, _status: status });
    if (error) { toast.error(error.message); return; }
    toast.success(status === 'APPROVED' ? 'Usuário aprovado.' : 'Usuário bloqueado.');
    qc.invalidateQueries({ queryKey: ['admin-users'] });
  }

  return (
    <div className="space-y-6">
      <PageTitle eyebrow="ADMINISTRAÇÃO" title="Controle de acesso" description="Aprove novos cadastros ou bloqueie contas." />
      <AdminVipPayments />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['Total de usuários', users.length], ['Pendentes', count('PENDING')], ['Aprovados', count('APPROVED')], ['Bloqueados', count('BLOCKED')]].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-2xl font-bold text-foreground">{v}</p>
          </div>))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Pesquisar por nome ou e-mail" aria-label="Pesquisar"
            className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm text-foreground" />
        </label>
        <select value={filter} onChange={e => setFilter(e.target.value as Status | 'ALL')} aria-label="Filtrar por status"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground">
          <option value="ALL">Todos os status</option><option value="PENDING">Pendentes</option>
          <option value="APPROVED">Aprovados</option><option value="BLOCKED">Bloqueados</option><option value="INACTIVE">Inativos</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr className="border-b border-border">
            <th className="p-3">Nome</th><th className="p-3">E-mail</th><th className="p-3">Cadastro</th><th className="p-3">Status</th><th className="p-3 text-right">Ações</th>
          </tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Nenhum usuário encontrado.</td></tr>}
            {rows.map(u => { const s = u.status as Status; return (
              <tr key={u.id} className="border-b border-border last:border-0">
                <td className="p-3 font-medium text-foreground">{u.name}{u.is_admin && <ShieldAlert className="ml-1 inline h-3.5 w-3.5 text-primary" aria-label="Administrador" />}</td>
                <td className="p-3 text-muted-foreground">{u.email}</td>
                <td className="p-3 text-muted-foreground">{formatDate(u.created_at)}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone[s]}`}>{labels[s]}</span></td>
                <td className="p-3"><div className="flex justify-end gap-2">
                  {u.is_admin ? <span className="text-xs text-muted-foreground">Administrador</span> : <>
                    {s !== 'APPROVED' && <Button size="sm" onClick={() => setStatus(u.id, 'APPROVED')}><Check />Aprovar</Button>}
                    {s !== 'BLOCKED' && <Button size="sm" variant="outline" onClick={() => setStatus(u.id, 'BLOCKED')}><Ban />Bloquear</Button>}
                  </>}
                </div></td>
              </tr>); })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
