import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowRight, Gift, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useRelationship } from '@/components/relationship-context';
import { Empty, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { pageHead } from '@/lib/meta';
import { formatDate } from '@/lib/scores';
import { MYSTERY_ACTIVE, MYSTERY_COUNTS, MYSTERY_MAX, MYSTERY_MIN, MYSTERY_QUESTIONS, MYSTERY_STATUS, clampTarget } from '@/lib/mystery';
import { createMysteryGame, mysteryGamesQuery } from '@/services/mystery';
export const Route = createFileRoute('/_authenticated/sugestoes-misteriosas/')({ head: () => pageHead('Presentes Misteriosos', 'Transforme decisões do casal em caixas-surpresa.'), component: MysteryHome });
function MysteryHome() {
  const data = useRelationship();
  const navigate = useNavigate();
  const rel = data.relationship?.id; const uid = data.profile.id;
  const games = useQuery({ ...mysteryGamesQuery(rel ?? ''), enabled: !!rel });
  const [pick, setPick] = useState(0); const [custom, setCustom] = useState('');
  const [target, setTarget] = useState(6); const [busy, setBusy] = useState(false);
  if (!rel || data.members.length < 2) return <Empty title="Conectem-se primeiro" description="Os Presentes Misteriosos ficam disponíveis quando vocês dois estão no mesmo relacionamento."><Button asChild><Link to="/meu-relacionamento">Meu relacionamento</Link></Button></Empty>;
  if (games.isPending) return <Loading />;
  const active = (games.data ?? []).find(g => MYSTERY_ACTIVE.includes(g.status));
  const answer = !!active && active.partner_id === uid && active.status === 'awaiting_suggestions';
  const preset = MYSTERY_QUESTIONS[pick];
  const question = preset ? preset.text : custom.trim();
  async function create() {
    if (!rel || question.length < 3) return;
    setBusy(true);
    try { const id = await createMysteryGame(rel, question, preset?.emoji ?? '✨', clampTarget(target)); await navigate({ to: '/sugestoes-misteriosas/$id', params: { id } }); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  return <div className="space-y-6">
    <section className="analytics-section mystery-hero">
      <p className="text-xs uppercase tracking-widest text-primary">Cantinho das Sugestões</p>
      <h1 className="text-2xl font-semibold">Presentes Misteriosos 🎁</h1>
      <p className="text-sm text-muted-foreground">Escolha uma pergunta, seu amor manda as sugestões, você embrulha tudo em caixas e ele escolhe uma sem saber o que tem dentro.</p>
    </section>
    {active && <section className="analytics-section mystery-hero space-y-3" data-testid="mystery-active">
      <h2 className="text-lg font-semibold">{answer ? `🎁 Seu amor te fez uma pergunta: "${active.question}"` : `${active.emoji} ${active.question}`}</h2>
      <p className="form-note">{answer ? `Mande ${active.target} sugestões, uma de cada vez.` : `${MYSTERY_STATUS[active.status]}. Para começar outra, termine ou cancele esta.`}</p>
      <Button asChild><Link to="/sugestoes-misteriosas/$id" params={{ id: active.id }}>{answer ? 'Preencher sugestões agora' : 'Abrir brincadeira'}<ArrowRight /></Link></Button>
    </section>}
    {!active && <section className="analytics-section space-y-4">
      <h2 className="font-semibold">1. Qual é a pergunta?</h2>
      <div className="mystery-questions">
        {MYSTERY_QUESTIONS.map((q, i) => <button key={q.text} type="button" aria-pressed={pick === i} className="mystery-question" onClick={() => setPick(i)}><span aria-hidden>{q.emoji}</span>{q.text}</button>)}
        <button type="button" aria-pressed={pick === -1} className="mystery-question" onClick={() => setPick(-1)}><span aria-hidden>✨</span>Criar uma pergunta personalizada</button>
      </div>
      {pick === -1 && <Input aria-label="Sua pergunta" maxLength={140} placeholder="Ex.: Qual música vamos dançar hoje?" value={custom} onChange={e => setCustom(e.target.value)} />}
      <h2 className="font-semibold">2. Quantas sugestões?</h2>
      <div className="flex flex-wrap items-center gap-2">
        {MYSTERY_COUNTS.map(n => <Button key={n} type="button" size="sm" variant={target === n ? 'default' : 'outline'} aria-pressed={target === n} onClick={() => setTarget(n)}>{n}</Button>)}
        <Input aria-label="Quantidade personalizada" type="number" min={MYSTERY_MIN} max={MYSTERY_MAX} className="w-24" value={target} onChange={e => setTarget(Number(e.target.value))} onBlur={() => setTarget(clampTarget(target))} />
      </div>
      <p className="form-note">"{question || '...'}" Escolha {clampTarget(target)} opções que você gostaria.</p>
      <Button disabled={busy || question.length < 3} onClick={() => void create()}><Sparkles />Enviar para meu amor</Button>
    </section>}
    {[['Em andamento', (games.data ?? []).filter(g => MYSTERY_ACTIVE.includes(g.status))], ['Anteriores', (games.data ?? []).filter(g => !MYSTERY_ACTIVE.includes(g.status))]].map(([title, list]) => {
      const rows = list as NonNullable<typeof games.data>;
      return rows.length > 0 && <section key={title as string} className="analytics-section"><div className="section-top"><h2>{title as string}</h2><span className="form-note">{rows.length}</span></div>
        {rows.map(g => <Link key={g.id} to="/sugestoes-misteriosas/$id" params={{ id: g.id }} className="analytics-row"><Gift size={18} className="positive" /><div><strong>{g.emoji} {g.question}</strong><small>{MYSTERY_STATUS[g.status]} · {g.organizer_id === uid ? 'você organiza' : 'seu amor organiza'} · {formatDate(g.created_at)}</small></div><ArrowRight size={16} /></Link>)}
      </section>;
    })}
  </div>;
}
