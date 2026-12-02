# Spec — F01-auth-seed

## Decisões Técnicas
- **Banco de Dados:** tabela `users` (`id`, `name`, `email` único, `password_hash`, `role` IN `('organizer', 'participant')`, `created_at`).
- **Sessão:** cookie HTTPOnly assinado (`catraca_session`) contendo `{ userId, role, name, email }` usando HMAC-SHA256 com `SESSION_SECRET`.
- **Senha:** hash com `bcryptjs` (salt rounds 10).
- **Seed Idempotente:** executada automaticamente no startup de `src/server.ts` via `INSERT ... ON CONFLICT (email) DO NOTHING`, criando:
  - Organizador A (`org-a@catraca.local` / `OrgA123!`)
  - Organizador B (`org-b@catraca.local` / `OrgB123!`)
  - Participante (`participante@catraca.local` / `Part123!`)
- **Middlewares:** `attachUser` (popula `res.locals.user`), `requireParticipant`, `requireOrganizer` (retorna `403` ou redireciona para `/login` se não autenticado).
- **Chave de Parceiro:** `process.env.PARTNER_API_KEY || 'catraca-partner-key-2026'`.
