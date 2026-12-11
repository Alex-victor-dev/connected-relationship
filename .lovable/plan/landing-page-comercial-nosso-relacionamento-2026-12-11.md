# Landing page comercial — Nosso Relacionamento

## Análise da ideia
O documento é sólido: emocional, honesto (proíbe depoimentos e números falsos) e encaixa no que já existe — Cantinho 3D, avaliações por área, Visão do casal, Troca de Robôs, Presentes Misteriosos, bilhetes na geladeira, moedas e missões. Hoje a página inicial pública é só a tela de login, então ela vira a landing e o login passa para o botão **Entrar**.

Pontos de atenção:
- Não existe pagamento no app ainda; planos, checkout e liberação real exigem escolher um provedor (etapa própria).
- Pixels (Meta, TikTok, Google) exigem aviso de cookies; ficam para depois da página.
- "Gravações reais do 3D" precisam de capturas com dados de demonstração, nunca de casais reais.
- Fazer tudo de uma vez custaria caro; dividido em passos pequenos.

## Passos (um por vez)
1. [x] **Landing visual** (~4–6 créditos): cabeçalho com menu e Entrar/Começar agora, hero com os textos do documento, identificação emocional, seções Cantinho / Comunicação e evolução / Surpresas, Como funciona, Planos (só vitrine, botão leva ao cadastro), Privacidade, FAQ com respostas reais, chamada final. Mobile-first, animações leves, sem carregar o 3D. Usuário logado continua indo para o app.
2. **Imagens de demonstração** (~2–3): capturas das telas com dados fictícios para hero e seções.
3. **SEO** (~1–2): título, descrição, Open Graph, sitemap.
4. **Pagamentos** (~6–10): provedor escolhido, planos configuráveis, assinatura liberada só após confirmação, valendo para os dois.
5. **Rastreamento com consentimento** (~3–4): aviso de cookies, UTM e eventos sem dados íntimos.
6. **Depoimentos com aprovação do admin** (~3): seção oculta até haver aprovados.

## Detalhes técnicos
- `src/routes/index.tsx` renderiza a landing; `AuthPage` vai para `/auth` (já existe) via botões; sessão ativa redireciona para o painel.
- Componentes em `src/components/landing/`, tokens em `src/styles.css`, animações por IntersectionObserver com `prefers-reduced-motion`.
- Nenhuma mudança de banco no passo 1.
