# Connected Relationship

Projeto: Nosso Relacionamento — Plataforma de Excelência a Dois



Crie uma aplicação web moderna, responsiva e funcional chamada Nosso Relacionamento, voltada para a gestão da satisfação, evolução e melhoria contínua dos relacionamentos amorosos.



O objetivo é permitir que duas pessoas avaliem diferentes áreas do relacionamento, registrem reclamações e sugestões de melhoria e acompanhem juntas a evolução da relação por meio de um dashboard compartilhado.



A plataforma deve funcionar de verdade, com autenticação, banco de dados, persistência das informações e controle de acesso. Não quero apenas um protótipo visual com dados fictícios.



1. Tecnologias e estrutura



Utilize:



- React com TypeScript.

- Tailwind CSS para estilização.

- Componentes modernos e reutilizáveis.

- Supabase para autenticação, banco de dados e segurança.

- Row Level Security (RLS) para proteger as informações de cada usuário e relacionamento.

- Layout responsivo para computadores, tablets e celulares.



Utilize uma arquitetura organizada, com componentes, páginas, serviços e tipos bem definidos.



2. Cadastro e autenticação



Cada pessoa deve possuir sua própria conta, com:



- Nome.

- E-mail.

- Senha.

- Foto de perfil opcional.

- Data de criação da conta.



Implemente:



- Cadastro de usuário.

- Login.

- Logout.

- Recuperação de senha.

- Persistência da sessão.

- Proteção das páginas privadas.



Utilize Supabase Auth para gerenciar a autenticação.



3. Criação do relacionamento e convite do parceiro



Este é um dos requisitos mais importantes do projeto.



O fluxo deve funcionar da seguinte maneira:



1. A primeira pessoa cria sua conta.

2. Após o login, pode criar um relacionamento.

3. O sistema gera um convite exclusivo, com um token aleatório e seguro.

4. O usuário pode copiar um link de convite e enviá-lo ao parceiro ou à parceira pelo WhatsApp.

5. A segunda pessoa abre o link.

6. Se ainda não possuir uma conta, pode criar seu próprio cadastro.

7. Após concluir o cadastro e entrar na plataforma, ela visualiza os dados básicos do convite e aceita ou recusa o vínculo.

8. Ao aceitar, sua conta é associada ao relacionamento existente.

9. Os dois passam a acessar o mesmo dashboard compartilhado, cada um com seu próprio login.



Exemplo de link:



"https://seudominio.com/convite/TOKEN_UNICO"



O domínio deve ser configurável. Não deixe o token de exemplo fixo no sistema.



Regras do vínculo



- Cada relacionamento possui um identificador único.

- Cada relacionamento pode ter no máximo dois participantes ativos.

- Cada usuário pode participar de apenas um relacionamento ativo por vez.

- O convite deve possuir status: pendente, aceito, recusado, expirado ou cancelado.

- O convite deve ter prazo de validade configurável.

- Não permita que o criador aceite o próprio convite.

- Não permita utilizar um convite expirado, cancelado ou já consumido.

- O aceite deve ser explícito.

- Evite duplicidade de participantes e condições de corrida durante o aceite.

- Não vincule automaticamente contas apenas porque possuem o mesmo e-mail ou abriram o mesmo link.

- O usuário deve conseguir visualizar com quem está vinculado.

- Implemente um procedimento seguro para encerrar o vínculo, com confirmação explícita e regras claras sobre o histórico compartilhado.



Se o convite for aberto antes de a pessoa criar a conta, preserve o contexto do convite durante o cadastro, de forma segura, para que ela possa concluir o processo sem precisar receber outro link.



4. Dashboard principal



Crie um dashboard visualmente elegante, com aparência de uma plataforma premium.



Identidade visual



- Tema escuro como padrão.

- Fundo azul-marinho muito escuro.

- Cards com bordas discretas e cantos arredondados.

- Verde ou turquesa para evolução positiva.

- Amarelo ou laranja para pontos de atenção.

- Vermelho para alertas de regressão.

- Ícones modernos.

- Gráficos claros e legíveis.

- Animações discretas.

- Excelente experiência em dispositivos móveis.



O dashboard deve ter uma barra lateral com:



1. Dashboard.

2. Avaliações.

3. Reclamações.

4. Sugestões e melhorias.

5. Plano de ação.

6. Histórico.

7. Meu relacionamento.

8. Configurações.



Indicadores principais



Exiba cards com:



- Satisfação geral atual.

- Total de áreas avaliadas.

- Áreas que evoluíram.

- Áreas que precisam de atenção.

- Melhorias pendentes.

- Melhorias concluídas.

- Alertas de regressão.



Inclua uma seção com as 20 áreas do relacionamento e suas notas atuais, além de gráficos que mostrem a evolução ao longo do tempo.



Todos os indicadores devem ser calculados a partir dos dados reais do banco. Não use números fixos como se fossem resultados verdadeiros.



Se ainda não houver avaliações, mostre um estado inicial convidando o casal a preencher suas primeiras notas.



5. As 20 áreas do relacionamento



Cadastre inicialmente estas dimensões:



1. Sexualidade e intimidade.

2. Carinho e afeto.

3. Lazer e diversão.

4. Felicidade e satisfação.

5. Conexão emocional.

6. Comunicação.

7. Confiança.

8. Lealdade e fidelidade.

9. Respeito.

10. Admiração.

11. Companheirismo.

12. Apoio emocional.

13. Reciprocidade.

14. Atenção e prioridade.

15. Romance.

16. Compatibilidade.

17. Resolução de conflitos.

18. Liberdade e individualidade.

19. Parceria financeira.

20. Futuro e propósito.



Cada área deve possuir:



- Nome.

- Descrição.

- Nota individual de cada parceiro.

- Nota consolidada do casal.

- Histórico de avaliações.

- Data da última avaliação.

- Meta de satisfação.

- Situação atual.

- Melhorias associadas.



Permita que as avaliações sejam realizadas individualmente, sem que a pessoa precise visualizar a resposta do parceiro antes de responder.



Depois que ambos responderem, mostre uma comparação das notas, respeitando as permissões de privacidade definidas para o relacionamento.



6. Escala de satisfação de 1 a 5



Utilize esta classificação:



- Nível 1 — Crítico.

- Nível 2 — Insatisfatório.

- Nível 3 — Satisfatório.

- Nível 4 — Excelente.

- Nível 5 — Excelência máxima.



Cada nível deve possuir uma descrição clara.



Permita que os dois parceiros avaliem cada área separadamente.



O sistema deve apresentar:



- Nota individual da primeira pessoa.

- Nota individual da segunda pessoa.

- Média consolidada, quando existirem duas avaliações válidas.

- Diferença entre as percepções dos parceiros.

- Evolução em relação às avaliações anteriores.



Não interprete a ausência de uma avaliação como nota zero.



7. Regra central: melhoria contínua sem regressão



Implemente um mecanismo de acompanhamento que priorize a manutenção e a evolução dos níveis de satisfação.



Regras:



- Identifique quando uma área melhora em relação à avaliação anterior.

- Identifique quando uma área mantém sua nota.

- Gere um alerta quando houver uma redução.

- Registre a nota anterior, a nova nota, a data e a área afetada.

- Permita abrir uma conversa ou criar um plano de recuperação a partir do alerta.

- Registre as ações acordadas para recuperar a satisfação.

- Preserve o histórico de avaliações sem sobrescrever os registros anteriores.

- Gere notificações internas para os participantes quando uma nova ação exigir sua atenção.



A regra de não regressão deve funcionar como um objetivo de gestão, não como uma proibição de registrar notas menores. Os usuários devem poder expressar sua satisfação real, mesmo quando houver uma piora.



Uma nota menor não deve ser alterada automaticamente, bloqueada ou escondida para preservar artificialmente o indicador.



Quando uma área chegar ao nível 5, ela passa a ter uma meta de manutenção. Se cair, o sistema deve registrar a regressão e permitir que o casal estabeleça ações de recuperação.



8. Reclamações



Crie uma página para registrar reclamações relacionadas ao relacionamento.



Cada registro deve conter:



- Título.

- Descrição.

- Área relacionada.

- Data de criação.

- Autor.

- Nível de prioridade.

- Status.

- Ação sugerida, opcional.

- Comentários.

- Histórico de alterações.



Status possíveis:



- Nova.

- Em análise.

- Ação acordada.

- Em andamento.

- Resolvida.

- Encerrada pelo autor.



Uma reclamação deve ser tratada como uma oportunidade de melhoria, não como uma ferramenta para acusar ou constranger o parceiro.



Implemente privacidade por padrão e deixe explícito quando um registro estiver privado ou compartilhado. Não exponha automaticamente registros privados ao outro participante.



9. Sugestões e melhorias



Crie uma página em que ambos possam propor melhorias.



Cada sugestão deve ter:



- Título.

- Descrição.

- Área relacionada.

- Autor.

- Data.

- Benefício esperado.

- Status.

- Comentários.

- Possibilidade de aprovação conjunta.



Status:



- Proposta.

- Em discussão.

- Aprovada.

- Em andamento.

- Concluída.

- Cancelada.



Permita transformar uma reclamação em uma sugestão de melhoria ou em uma ação do plano de ação.



10. Plano de ação



Crie um módulo de acompanhamento das melhorias acordadas.



Cada ação deve conter:



- Área do relacionamento.

- Problema ou oportunidade identificada.

- Ação definida.

- Responsável ou responsáveis.

- Data de criação.

- Prazo.

- Status.

- Comentários.

- Resultado observado.

- Data de conclusão.



Os responsáveis podem ser uma pessoa ou ambos os parceiros.



Mostre visualmente as ações atrasadas, em andamento, pendentes e concluídas.



Após a conclusão de uma ação, permita realizar uma nova avaliação da área para verificar se houve melhoria.



11. Histórico e gráficos



Crie uma página com:



- Evolução das notas por área.

- Evolução da satisfação geral.

- Histórico de reclamações e sugestões.

- Ações concluídas.

- Alertas de regressão.

- Comparação entre períodos.

- Linha do tempo de eventos relevantes.



Permita filtrar por período e por área.



Mantenha registros históricos para que uma nova avaliação não apague a anterior.



Não exiba dados fictícios no histórico real do usuário.



12. Modelo de dados no Supabase



Projete tabelas adequadas, incluindo pelo menos:



profiles



- id, vinculado ao usuário autenticado.

- name.

- avatar_url.

- created_at.



relationships



- id.

- name ou título opcional.

- created_by.

- status.

- created_at.

- updated_at.



relationship_members



- id.

- relationship_id.

- user_id.

- role.

- status.

- joined_at.



relationship_invites



- id.

- relationship_id.

- invited_by.

- token_hash.

- status.

- expires_at.

- accepted_by.

- accepted_at.

- created_at.



relationship_areas



- id.

- relationship_id.

- name.

- description.

- target_level.

- created_at.



evaluations



- id.

- relationship_id.

- area_id.

- evaluator_id.

- score.

- notes.

- created_at.



complaints



- id.

- relationship_id.

- author_id.

- area_id.

- title.

- description.

- priority.

- status.

- visibility.

- created_at.

- updated_at.



suggestions



- id.

- relationship_id.

- author_id.

- area_id.

- title.

- description.

- status.

- created_at.

- updated_at.



improvement_actions



- id.

- relationship_id.

- area_id.

- source_type.

- source_id.

- title.

- description.

- due_date.

- status.

- created_by.

- created_at.

- updated_at.



improvement_action_members



- action_id.

- user_id.

- responsibility.



notifications



- id.

- recipient_id.

- relationship_id.

- type.

- title.

- message.

- read_at.

- created_at.



Adapte o esquema quando necessário. Crie chaves estrangeiras, índices, restrições de unicidade e políticas de segurança apropriadas.



As tabelas de avaliações devem preservar o histórico, com validação de notas entre 1 e 5.



Garanta que os registros de um relacionamento não possam ser acessados por usuários externos.



O convite deve utilizar um token aleatório de alta entropia. Armazene o hash do token quando possível e não permita que o token seja utilizado para acessar dados do relacionamento sem autenticação e aceite explícito.



13. Segurança e permissões



Implemente RLS no Supabase para todas as tabelas com dados privados.



Requisitos:



- Um usuário só pode acessar seus próprios dados de perfil e os dados dos relacionamentos dos quais é participante ativo.

- Somente participantes autorizados podem consultar ou alterar informações compartilhadas do relacionamento.

- Registros privados só podem ser visualizados por seus autores, conforme as regras de privacidade.

- Usuários não podem se adicionar diretamente a um relacionamento sem passar pelo fluxo autorizado.

- O aceite do convite deve ocorrer por uma operação transacional ou função segura no servidor.

- A quantidade máxima de participantes deve ser validada no servidor e no banco.

- Nunca exponha a chave "service_role" do Supabase no frontend.

- Valide dados no servidor e no cliente.

- Não confie apenas em verificações de interface para controlar permissões.



14. Experiência do usuário



Implemente:



- Estados de carregamento.

- Mensagens de erro claras.

- Confirmações para ações importantes.

- Estados vazios com instruções úteis.

- Feedback visual após salvar ou concluir ações.

- Navegação intuitiva.

- Formulários com validação.

- Design acessível.

- Boa experiência em dispositivos móveis.



Crie uma página de convite com os estados:



- Convite válido.

- Convite expirado.

- Convite já utilizado.

- Convite cancelado.

- Usuário já vinculado a outro relacionamento.

- Convite aceito com sucesso.



15. Critérios de conclusão



Considere o projeto concluído quando:



1. Uma pessoa consegue criar uma conta.

2. Ela consegue criar um relacionamento e gerar um link de convite.

3. Outra pessoa consegue abrir o link e criar sua própria conta.

4. A segunda pessoa consegue aceitar o convite.

5. As duas contas ficam vinculadas ao mesmo relacionamento.

6. Ambas conseguem acessar o dashboard compartilhado com suas próprias credenciais.

7. As avaliações individuais são persistidas no banco.

8. O sistema calcula as notas consolidadas corretamente.

9. Reclamações e sugestões podem ser registradas e acompanhadas.

10. As ações de melhoria podem ser criadas, atualizadas e concluídas.

11. Os alertas de regressão são gerados a partir do histórico real.

12. As regras de privacidade e segurança são aplicadas no banco.

13. O sistema funciona em celulares e computadores.

14. Não existem botões principais sem funcionalidade ou telas que dependam apenas de dados fictícios.



Instrução final: implemente o sistema em etapas, começando pela autenticação, banco de dados, criação do relacionamento e convite entre duas contas. Depois implemente o dashboard, avaliações, reclamações, sugestões, plano de ação e histórico. Teste o fluxo completo de duas contas distintas antes de considerar o projeto pronto.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://connected-relationship.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/27590c48-1b55-404b-904d-451009784eaa).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
