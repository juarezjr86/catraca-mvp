# AGENTS.md — Catraca MVP

Porta de entrada para todos os agentes que trabalham neste repositório.

## Comandos do Harness
- **Subir ambiente completo (DB + App + Migrations + Seed):** `npm run up`
- **Derrubar ambiente completo (containers + volumes):** `npm run down`
- **Rodar gates (typecheck + testes automatizados dentro do container):** `npm run gates`

## Endereços e Credenciais (Modo Simulado Padrão)
- **Web (`$WEB`):** `http://localhost:3000`
- **API de Parceiros (`$API`):** `http://localhost:3000`
- **Chave de Parceiro (`X-Api-Key`):** `catraca-partner-key-2026`
- **Organizador A:** `org-a@catraca.local` / `OrgA123!`
- **Organizador B:** `org-b@catraca.local` / `OrgB123!`
- **Participante (seed):** `participante@catraca.local` / `Part123!`

## Regras do Projeto
1. **Execução por waves:** implementar na ordem das waves do `docs/PRD.md`.
2. **Avaliação independente:** quem implementou uma feature NÃO a avalia. Cada avaliação gera um novo arquivo em `docs/features/<ID>/evaluations/eval-NN.md` e nunca é alterado após o commit.
3. **Estado do projeto:** `project-state.json` deve refletir o status real e o caminho do relatório mais recente de cada feature.
4. **Concorrência (R07):** compras usam transação PostgreSQL com `SELECT ... FOR UPDATE` na linha do evento.
5. **Gateway simulado (R06, R08, R11):** atualizações assíncronas só alteram ingressos que ainda estejam `pending`.

## Mapa dos Artefatos
- **PRD:** `docs/PRD.md`
- **Estado do projeto:** `project-state.json`
- **Features (spec, plano, contrato e avaliações):** `docs/features/<ID>/`
  - `F01-auth-seed`
  - `F02-events-lifecycle`
  - `F03-storefront-purchase`
  - `F04-partner-api`
  - `F05-checkin-panel`
  - `F06-event-cancellation`
- **Código-fonte:** `src/`
- **Testes:** `tests/`
