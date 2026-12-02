# Catraca MVP

Plataforma de venda de ingressos para eventos pequenos (shows em bar, workshops, meetups), construída com Spec-Driven Development (SDD), entrega em waves com paralelismo via PRs e avaliação independente por contrato.

## Como rodar

### Pré-requisitos
- Docker e Docker Compose
- Node.js LTS
- Git

### Comandos do Harness
- **Subir ambiente completo (DB + App + Migrations + Seed):**
  ```bash
  npm run up
  ```
- **Rodar gates (typecheck + testes automatizados dentro do container):**
  ```bash
  npm run gates
  ```
- **Derrubar ambiente completo (containers + volumes + portas):**
  ```bash
  npm run down
  ```

## Endereços
- **Produto Web (`$WEB`):** `http://localhost:3000`
- **API de Parceiros (`$API`):** `http://localhost:3000`

## Credenciais (Seed Idempotente)
- **Organizador A:** `org-a@catraca.local` / `OrgA123!`
- **Organizador B:** `org-b@catraca.local` / `OrgB123!`
- **Participante:** `participante@catraca.local` / `Part123!`
- **Chave de Parceiro (`X-Api-Key`):** `catraca-partner-key-2026`

## Mapa dos Artefatos
- **PRD:** [`docs/PRD.md`](docs/PRD.md)
- **Estado do projeto:** [`project-state.json`](project-state.json)
- **Porta de entrada de agentes:** [`AGENTS.md`](AGENTS.md) (referenciado por [`GEMINI.md`](GEMINI.md))
- **Features (spec, plano, contrato e avaliações):**
  - [`docs/features/F01-auth-seed/`](docs/features/F01-auth-seed/)
  - [`docs/features/F02-events-lifecycle/`](docs/features/F02-events-lifecycle/)
  - [`docs/features/F03-storefront-purchase/`](docs/features/F03-storefront-purchase/)
  - [`docs/features/F04-partner-api/`](docs/features/F04-partner-api/)
  - [`docs/features/F05-checkin-panel/`](docs/features/F05-checkin-panel/)
  - [`docs/features/F06-event-cancellation/`](docs/features/F06-event-cancellation/)
- **PRs da Wave Paralela (Wave 3):**
  - PR #1 (`F03-storefront-purchase`): https://github.com/juarezjr86/catraca-mvp/pull/1
  - PR #2 (`F04-partner-api`): https://github.com/juarezjr86/catraca-mvp/pull/2

## Decisões
- **Stack:** Node.js 22 + TypeScript + Express + EJS (SSR) + PostgreSQL 16 via Docker Compose. Escolhida por simplicidade operacional, execução 100% em container e ausência de necessidade de SPA/tempo real.
- **Concorrência (R07):** Toda compra (vitrine e API) executa transação PostgreSQL com `SELECT ... FOR UPDATE` na linha do evento, contagem atômica de ingressos `pending` + `confirmed` e inserção imediata de `pending` antes do `COMMIT`, garantindo que vagas ocupadas nunca excedam a lotação mesmo sob 30+ requisições simultâneas.
- **Gateway Simulado Assíncrono (R06, R08, R11):** Após o `COMMIT` da compra `pending`, um timer assíncrono simula o gateway conforme o final do cartão (`0001`–`0004`, com atrasos padrão de 2–5s e 30–40s). O callback executa `UPDATE tickets SET status = $2 WHERE id = $1 AND status = 'pending'`, impedindo que respostas tardias alterem ingressos já `cancelled` ou `refunded` após cancelamento do evento.
- **Isolamento do Avaliador:** Cada feature foi avaliada contra seu `contract.md` por um subagente independente de contexto isolado (`eval-01.md`), com commit único e imutável por relatório.
