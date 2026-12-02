# Plan — F01-auth-seed

1. Criar módulo `src/db.ts` com pool PostgreSQL (`pg`) e função `runMigrations()` para criar `users`.
2. Criar módulo `src/seed.ts` com `runSeed()` idempotente para Organizador A, Organizador B e Participante.
3. Criar `src/auth.ts` com assinatura/verificação de cookie de sessão e middlewares `attachUser`, `requireOrganizer`, `requireParticipant`.
4. Criar rotas SSR `/register` (GET/POST), `/login` (GET/POST), `/logout` (POST) e views EJS correspondentes.
5. Escrever testes automatizados cobrindo seed idempotente, cadastro/login/logout e bloqueio de `/organizer/*` para visitante/participante.
