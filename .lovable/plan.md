# Etapa 4 · Guarda-Roupa & Depósito

## O que muda para vocês
- Nova tela **Guarda-Roupa** (card no Nosso Universo): o provador de avatar sai de dentro do Cantinho e ganha página própria, com o mini-avatar grande, abas (Pele & Cabelo, Roupas, Acessórios, Coleções VIP 👑) e botão "Salvar meu avatar".
- Nova tela **Nosso Inventário**: mostra tudo que o casal já comprou, separado em Móveis, Enfeites, Pets e Imóveis, indicando "No Cantinho" ou "Guardado", com atalho "Posicionar no Cantinho".
- O Cantinho continua igual; o provador antigo dentro dele vira um link para o Guarda-Roupa.

## Regras preservadas
- Nenhum dado, moeda, compra ou skin é apagado ou duplicado; tudo é lido das mesmas tabelas.
- Peças VIP continuam bloqueadas no servidor para quem não é VIP.

## Detalhes técnicos
- Rotas `_authenticated/guarda-roupa.tsx` e `_authenticated/inventario.tsx`.
- Guarda-Roupa reutiliza `avatar-customizer.tsx` e `avatarsQuery`/`resolveLook`.
- Inventário lê `economyQuery` (compras) e o layout 3D só para marcar "posicionado"; sem nova tabela nem migration.
- Cards da faixa "Novidades" do Universo viram links ativos.
- Custo estimado: ~3–4 créditos.
