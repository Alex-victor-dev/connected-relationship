import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { countdown } from './rules';

const HEARTS = Array.from({ length: 14 }, (_, i) => i);
const BENEFITS = ['Experiências secretas e missões personalizadas', 'Central de Comando só para quem organiza', 'Liberação na hora, manual, programada ou em sequência', 'Contagem regressiva e caixas misteriosas', 'Grande Revelação, fotos, vídeos e retrospectiva'];
const DEMO_MS = (2 * 24 + 3) * 3_600_000 + 17 * 60_000;

/** Free couples: a hands-on demo with sample content only. Nothing here is saved, sent or notified. */
export function VipShowcase() {
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState(0); const [now, setNow] = useState(0);
  useEffect(() => { if (step !== 3) return; const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, [step]);
  const go = (n: number) => { if (n === 3) { const t = Date.now(); setNow(t); setTarget(t + DEMO_MS); } setStep(n); };
  return <div className="space-y-6" data-testid="journey-showcase">
    <section className="rounded-3xl bg-linear-to-br from-[#2a1033] via-[#4a1942] to-[#8a2f55] p-6 text-white shadow-lg">
      <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-stone-900">👑 Exclusivo Casal VIP</span>
      <h1 className="mt-3 text-2xl font-semibold">Transforme momentos especiais em histórias inesquecíveis.</h1>
      <p className="mt-2 text-sm text-white/85">Planeje surpresas, crie missões secretas e surpreenda quem você ama de uma maneira completamente diferente.</p>
      <Button asChild className="mt-4 bg-amber-400 text-stone-900 hover:bg-amber-300"><Link to="/vip">Desbloquear Jornada Misteriosa com VIP</Link></Button>
      <p className="mt-3 text-sm text-white/85">Uma assinatura. Dois corações. Infinitas possibilidades.</p>
      <p className="text-xs text-white/70">R$ 29,99 por mês, válido para os dois.</p>
    </section>
    <section className="space-y-3 rounded-2xl border bg-card p-5 text-center" aria-label="Demonstração" data-testid="journey-demo">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">Demonstração · nada é enviado nem salvo</p>
      {step === 0 && <><div className="pick-box gift-rose mx-auto w-36" aria-hidden><span className="gift-body" /><span className="gift-lid" /><span className="gift-bow">🎀</span></div>
        <p className="text-sm text-muted-foreground">É assim que seu amor recebe cada missão: uma caixa fechada.</p>
        <Button onClick={() => go(1)}>🎁 Abrir a caixa de exemplo</Button></>}
      {step >= 1 && step < 4 && <div className="space-y-3 text-left">
        <div className="pick-box gift-rose is-opened mx-auto w-24" aria-hidden><span className="gift-body" /><span className="gift-lid" /><span className="gift-bow">🎀</span>
          {step === 1 && HEARTS.map(h => <span key={h} className="pick-heart" style={{ ['--a' as string]: `${h * 26}deg`, ['--d' as string]: `${(h % 4) * 60}ms` }}>{h % 3 ? '❤' : '✨'}</span>)}</div>
        <h2 className="font-semibold">Missão de exemplo: Prepare-se</h2>
        <p className="text-sm" data-testid="demo-instruction">Esteja pronta às 19h e vista algo que faça você se sentir incrível. O resto é segredo.</p>
        {step >= 2 && <p className="rounded-lg bg-muted p-2 text-sm" data-testid="demo-hint">💡 Dica: vamos a um lugar onde já fomos muito felizes.</p>}
        {step === 3 && <div className="rounded-xl border p-3 text-center" data-testid="demo-countdown"><p className="text-2xl" aria-hidden>🔒</p>
          <p className="text-sm text-muted-foreground">Próxima caixa em</p><p className="text-2xl font-semibold tabular-nums" role="timer">{countdown(new Date(target).toISOString(), now).text}</p></div>}
        <div className="text-center">
          {step === 1 && <Button variant="outline" onClick={() => go(2)}>💡 Descobrir uma dica</Button>}
          {step === 2 && <Button variant="outline" onClick={() => go(3)}>⏰ Ver a contagem regressiva</Button>}
          {step === 3 && <Button onClick={() => go(4)}>✨ Ver a prévia da Grande Revelação</Button>}
        </div></div>}
      {step === 4 && <><div className="mj-reveal rounded-3xl bg-linear-to-br from-amber-500 via-rose-500 to-fuchsia-700 p-6 text-white" data-testid="demo-revelation">
        <p className="text-xs tracking-[0.25em] text-white/80">A GRANDE REVELAÇÃO · EXEMPLO</p>
        <h2 className="mt-2 text-2xl font-semibold">Tudo isso era para chegar até aqui 💍</h2>
        <p className="mt-2 text-sm text-white/90">No fim, você escolhe o momento exato de revelar o motivo de tudo, com a sua mensagem, suas fotos e seus vídeos.</p></div>
        <Button variant="ghost" onClick={() => go(0)}>Ver de novo</Button></>}
    </section>
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="font-semibold">O que o Casal VIP desbloqueia</h2>
      <ul className="mt-2 space-y-1 text-sm">{BENEFITS.map(b => <li key={b}>✓ {b}</li>)}</ul>
      <Button asChild className="mt-4"><Link to="/vip">Desbloquear Jornada Misteriosa com VIP</Link></Button>
    </section>
  </div>;
}

/** Shown where "create experience" would be when the couple is not VIP but still has an experience or its history. */
export function VipLock() {
  return <div className="space-y-2 rounded-2xl border border-amber-500/50 bg-card p-4" data-testid="journey-vip-lock">
    <h3 className="font-semibold">👑 Novas experiências são do Casal VIP</h3>
    <p className="form-note">O que vocês já viveram continua aqui. Para criar uma nova experiência secreta, ative o VIP: uma assinatura vale para os dois.</p>
    <Button asChild size="sm"><Link to="/vip">Desbloquear Jornada Misteriosa com VIP</Link></Button>
  </div>;
}
