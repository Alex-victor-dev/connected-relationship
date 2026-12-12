import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Heart, Menu, X, Home, Sparkles, Gift, MessageCircleHeart, ShieldCheck, Check, ChevronDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const NAV = [['experiencia','Conheça o aplicativo'],['funcionalidades','Funcionalidades'],['como-funciona','Como funciona'],['vip','Grátis e VIP'],['planos','Planos'],['faq','Perguntas frequentes']] as const;

const PAINS = ['A rotina acabou diminuindo os momentos românticos?','Vocês têm dificuldade para escolher o que fazer juntos?','Nem sempre conseguem expressar o que estão sentindo?','Querem surpreender um ao outro, mas faltam ideias?','Gostariam de criar novas experiências como casal?'];

const FEATURES = [
  { id:'cantinho', icon:Home, title:'Um mundo inteiro que pertence somente a vocês.', name:'Cantinho do Casal',
    text:'Construam um espaço virtual compartilhado, personalizem cada detalhe e descubram novas formas de se divertir juntos.',
    pain:'Distância ou rotina deixam pouco espaço para brincar a dois.',
    items:['Casa em 3D com quarto, varanda e áreas para desbloquear','Decorar: arrastar, girar, trocar cores e guardar móveis','Mini-avatares, bilhetes na geladeira, carinhos e noite de filme','Missões semanais que rendem moedas para a Lojinha do casal','Arrumação salva e compartilhada com seu amor'] },
  { id:'evolucao', icon:MessageCircleHeart, title:'Conheçam um ao outro além das palavras.', name:'Comunicação e evolução',
    text:'Cada um avalia, em particular, como se sente em cada área da relação. Juntos, vocês enxergam as diferentes percepções e combinam melhorias.',
    pain:'Nem sempre é fácil dizer o que está bom e o que poderia melhorar.',
    items:['Avaliações por área com histórico honesto','Visão do casal e evolução ao longo do tempo','Mapa visual das áreas da relação','Ações de melhoria registradas a dois'] },
  { id:'surpresas', icon:Gift, title:'Transformem pequenos momentos em grandes memórias.', name:'Surpresas e experiências',
    text:'Brincadeiras que tiram a decisão da rotina e viram um ritual romântico.',
    pain:'"O que a gente faz hoje?" vira discussão em vez de diversão.',
    items:['Presentes Misteriosos: seu amor sugere, você embrulha, ele escolhe uma caixa às cegas','Troca de Robôs da Surpresa com revelação ao mesmo tempo','Reações e fotos que só aparecem depois de abrir'] },
];

const PLANS = [
  { name:'Mensal', price:'R$ 29,99', period:'por mês', notes:['Acesso para os dois parceiros','Acesso às funcionalidades incluídas na assinatura','Flexibilidade para cancelar a renovação'] },
  { name:'Trimestral', price:'R$ 79,90', period:'a cada três meses', notes:['Equivalente a R$ 26,63 por mês','Economia aproximada de 11%','Mesmos benefícios do plano mensal'] },
  { name:'Anual', price:'R$ 249,90', period:'por ano', best:true, notes:['Equivalente a R$ 20,83 por mês','Economia aproximada de 31%','Mesmos benefícios dos demais planos'] },
];

const COMPARE: [string, string, string][] = [
  ['Conta para os dois e vínculo do casal','✓','✓'],
  ['Avaliações, Visão do casal e evolução','✓','✓'],
  ['Bilhetes, missões e Lojinha com moedas','✓','✓'],
  ['Cantinho do Casal','Prévia','Completo, com todas as áreas'],
  ['Presentes Misteriosos','Limitado por mês','Ilimitado'],
  ['Selo Casal VIP e Coleções exclusivas','—','✓'],
];

const COLLECTIONS = [['🥉','Bronze','Nobreza'],['🥈','Prata','Lunar'],['🥇','Ouro','Realeza'],['💎','Diamante','Cristal'],['👑','Imperial','Império'],['🌌','Celestial','Cosmos']] as const;

const FAQ = [
  ['O aplicativo é gratuito?','Sim. Vocês podem criar a conta, convidar seu amor e usar a versão gratuita por tempo indeterminado, sem cartão de crédito. O VIP é opcional.'],
  ['Uma assinatura VIP atende aos dois parceiros?','Sim. Uma assinatura dá acesso aos dois. Cada um tem sua própria conta, e as avaliações individuais continuam privadas.'],
  ['Como convidar meu parceiro?','Depois de criar sua conta, você gera um convite e envia o link para seu amor. Quando ele aceita, o vínculo do casal é criado.'],
  ['Preciso instalar algum aplicativo?','Não. Funciona direto no navegador do celular ou do computador.'],
  ['Como funciona o pagamento?','A contratação online está sendo preparada. Nenhuma assinatura é cobrada ou liberada sem confirmação de pagamento.'],
  ['Como cancelar a assinatura?','O cancelamento da renovação ficará disponível na sua conta assim que a contratação online for liberada.'],
  ['Meus dados são privados?','Sim. Os dados do casal ficam visíveis apenas para os dois, com regras de acesso no servidor. Nada do relacionamento é usado em divulgação.'],
  ['O aplicativo serve para casais à distância?','Sim. Tudo é compartilhado online: o Cantinho, as surpresas e as avaliações funcionam com cada um no seu celular.'],
  ['Quais funcionalidades estão incluídas?','Cantinho do Casal em 3D, avaliações e evolução do relacionamento, Presentes Misteriosos, Troca de Robôs, bilhetes, missões e Lojinha do casal.'],
];

export function Landing() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [faq, setFaq] = useState<number | null>(0);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: '/dashboard' }); }); }, [navigate]);
  useEffect(() => {
    const els = document.querySelectorAll('.lp-reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
    els.forEach(e => io.observe(e)); return () => io.disconnect();
  }, []);
  const start = <Link to="/auth" className="lp-btn lp-btn-primary">Começar gratuitamente</Link>;
  return <div className="lp">
    <header className="lp-header">
      <a href="#topo" className="lp-logo"><Heart className="size-5" fill="currentColor"/> Nosso Relacionamento</a>
      <nav className={open ? 'lp-nav open' : 'lp-nav'} aria-label="Principal">
        {NAV.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}
        <Link to="/auth" className="lp-btn lp-btn-ghost">Entrar</Link>
      </nav>
      <div className="lp-header-cta">
        <Link to="/auth" className="lp-btn lp-btn-primary lp-btn-sm">Começar grátis</Link>
        <button className="lp-menu" aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
      </div>
    </header>

    <main id="topo">
      <section className="lp-hero" id="experiencia">
        <div className="lp-hero-text lp-reveal">
          <span className="lp-chip"><Sparkles className="size-4"/> Grátis para começar. Feito para dois.</span>
          <h1>Uma história de amor. Infinitas conquistas.</h1>
          <p>O universo digital para casais que querem amar, se divertir e evoluir juntos. Construam seu cantinho, surpreendam-se e cresçam lado a lado.</p>
          <div className="lp-actions">{start}<a href="#funcionalidades" className="lp-btn lp-btn-ghost">Explorar nosso universo</a></div>
        </div>
        <div className="lp-mock lp-reveal" aria-hidden="true">
          <div className="lp-mock-room"><span className="lp-mock-sofa"/><span className="lp-mock-av a"/><span className="lp-mock-av b"/><span className="lp-mock-heart">❤</span><span className="lp-mock-label">Cantinho do Casal</span></div>
          <div className="lp-mock-card"><b>Visão do casal</b>{[78,64,86].map((v,i) => <div key={i} className="lp-bar"><i style={{ width: `${v}%` }}/></div>)}</div>
        </div>
      </section>

      <section className="lp-section lp-pain lp-reveal">
        <h2>Quando foi a última vez que vocês fizeram algo novo juntos?</h2>
        <ul>{PAINS.map(p => <li key={p}>{p}</li>)}</ul>
        <p className="lp-quote">Vocês não precisam esperar que algo esteja errado para começar a cuidar do relacionamento.</p>
      </section>

      <div id="funcionalidades">{FEATURES.map((f, i) => <section key={f.id} id={f.id} className={`lp-section lp-feature lp-reveal ${i % 2 ? 'rev' : ''}`}>
        <div><span className="lp-chip"><f.icon className="size-4"/> {f.name}</span><h2>{f.title}</h2><p>{f.text}</p><p className="lp-pain-note">Ajuda quando: {f.pain}</p></div>
        <ul className="lp-glass">{f.items.map(t => <li key={t}><Check className="size-4 shrink-0"/> <span>{t}</span></li>)}</ul>
      </section>)}</div>

      <section className="lp-section lp-reveal" id="como-funciona">
        <h2>Como funciona</h2>
        <ol className="lp-steps">{['Crie sua conta grátis.','Convide seu amor.','Comecem a viver novas experiências juntos.','Quando quiserem mais, virem Casal VIP.'].map((s, i) => <li key={s}><b>{i + 1}</b>{s}</li>)}</ol>
        <p className="lp-center">Sem cartão para começar. Se assinarem o VIP, uma assinatura vale para os dois.</p>
      </section>

      <section className="lp-section lp-reveal" id="vip">
        <h2>Grátis para sempre. VIP quando quiserem mais.</h2>
        <div className="lp-compare" role="table" aria-label="Comparativo Grátis e VIP">
          <div className="lp-compare-row head" role="row"><span role="columnheader">Recurso</span><span role="columnheader">Grátis</span><span role="columnheader">Casal VIP 👑</span></div>
          {COMPARE.map(([f, a, b]) => <div key={f} className="lp-compare-row" role="row"><span role="cell">{f}</span><span role="cell">{a}</span><span role="cell"><b>{b}</b></span></div>)}
        </div>
        <h3 className="lp-center lp-collections-title">Cada mês, uma nova evolução. Cada coleção, uma nova identidade.</h3>
        <div className="lp-collections">{COLLECTIONS.map(([e, tier, name], i) => <div key={tier} className="lp-collection"><span aria-hidden="true">{e}</span><b>VIP {tier}</b><small>Coleção {name} · {i + 1} {i ? 'meses' : 'mês'} de VIP</small></div>)}</div>
        <p className="lp-center lp-small">As Coleções VIP estão chegando em breve. Quanto mais tempo como Casal VIP, mais coleções vocês desbloqueiam.</p>
      </section>

      <section className="lp-section lp-reveal" id="planos">
        <h2>Planos do Casal VIP</h2>
        <div className="lp-plans">{PLANS.map(p => <article key={p.name} className={p.best ? 'lp-plan best' : 'lp-plan'}>
          {p.best && <span className="lp-badge">Melhor custo-benefício</span>}
          <h3>{p.name}</h3><p className="lp-price">{p.price} <small>{p.period}</small></p>
          <ul>{p.notes.map(n => <li key={n}><Check className="size-4 shrink-0"/> {n}</li>)}</ul>
          <Link to="/auth" className={p.best ? 'lp-btn lp-btn-primary' : 'lp-btn lp-btn-ghost'}>Escolher {p.name.toLowerCase()}</Link>
        </article>)}</div>
        <p className="lp-center lp-small">A contratação online está sendo preparada. Nenhuma cobrança é feita por esta página.</p>
      </section>

      <section className="lp-section lp-feature lp-reveal">
        <div><span className="lp-chip"><ShieldCheck className="size-4"/> Privacidade</span><h2>O que é de vocês fica entre vocês.</h2>
          <p>Cada pessoa tem sua conta. O que o casal compartilha só é visível para os dois, com regras de acesso aplicadas no servidor. Avaliações são guardadas como histórico honesto e as surpresas ficam escondidas até a hora certa.</p></div>
        <ul className="lp-glass">{['Vínculo do casal só por convite aceito','Fotos das surpresas em armazenamento privado','Nenhum dado íntimo usado em anúncios ou demonstrações','Não substitui terapia ou acompanhamento psicológico'].map(t => <li key={t}><Check className="size-4 shrink-0"/> <span>{t}</span></li>)}</ul>
      </section>

      <section className="lp-section lp-reveal" id="faq">
        <h2>Perguntas frequentes</h2>
        <div className="lp-faq">{FAQ.map(([q, a], i) => <div key={q} className="lp-faq-item">
          <button aria-expanded={faq === i} onClick={() => setFaq(faq === i ? null : i)}>{q}<ChevronDown className="size-4 shrink-0"/></button>
          {faq === i && <p>{a}</p>}
        </div>)}</div>
      </section>

      <section className="lp-section lp-final lp-reveal">
        <h2>O próximo capítulo da história de vocês começa aqui.</h2>
        <p>Não deixem que a rotina apague a magia dos pequenos momentos. Descubram novas maneiras de amar, brincar e evoluir juntos.</p>
        {start}
      </section>
    </main>
    <footer className="lp-footer">© Nosso Relacionamento · <Link to="/auth">Entrar</Link></footer>
  </div>;
}
