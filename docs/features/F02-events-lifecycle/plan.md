# Plan — F02-events-lifecycle

1. Adicionar tabela `events` em `src/db.ts`.
2. Criar `src/services/events.ts` com funções de criação, listagem por organizador, busca com verificação de ownership, edição (com validação de data futura e lotação >= vagas ocupadas) e publicação.
3. Criar rotas `/organizer`, `/organizer/events`, `/organizer/events/:id`, `/organizer/events/:id/edit`, `/organizer/events/:id/publish` e views EJS.
4. Adicionar testes automatizados para R01, R02, R03, R04 e R13.
