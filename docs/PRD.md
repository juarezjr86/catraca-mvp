# PRD — Catraca MVP

## 1. Visão Geral
A Catraca é uma plataforma de venda de ingressos para eventos pequenos (shows em bar, workshops, meetups). Este PRD define as features, dependências, waves de entrega e critérios de aceite rastreáveis às regras `R01`–`R13` do brief.

## 2. Features, Provides e Consumes

| ID | Feature | Provê (Provides) | Consome (Consumes) |
|---|---|---|---|
| `F01-auth-seed` | Autenticação, Sessões, Seed e Controle de Acesso | Usuários seed (`Organizador A`, `Organizador B`, `Participante`), cadastro/login/logout de participante, middleware `requireOrganizer` / `requireParticipant`, chave de parceiro `PARTNER_API_KEY`, schema base `users` e `sessions` | — |
| `F02-events-lifecycle` | Gestão de Eventos (CRUD, Publicação e Propriedade) | Tabela `events`, criação/edição/publicação de eventos, página de gestão `/organizer/events/:id`, validação de data futura (`R01`), lotação >= vagas ocupadas (`R03`), isolamento por organizador (`R13`) | `F01-auth-seed` (usuário autenticado, `requireOrganizer`) |
| `F03-storefront-purchase` | Vitrine, Compra Participante, Gateway Simulado e Meus Ingressos | Tabela `tickets`, vitrine pública `/`, compra transacional com lock `FOR UPDATE` (`R07`), gateway simulado assíncrono (`R06`, `R08`), página `/my-tickets` (`R09`), cálculo de vagas disponíveis (`R05`) | `F01-auth-seed` (`requireParticipant`), `F02-events-lifecycle` (`events` publicados e não cancelados) |
| `F04-partner-api` | API de Parceiros (Contrato Fixo) | Rotas `GET /api/partner/events`, `POST /api/partner/events/:eventId/purchases`, `GET /api/partner/tickets/:ticketId` com autenticação `X-Api-Key`, validação 422/404/409 e mesmo lock/gateway da vitrine | `F01-auth-seed` (`PARTNER_API_KEY`), `F02-events-lifecycle` (`events`), `F03-storefront-purchase` (serviço de compra transacional + `tickets` + gateway) |
| `F05-checkin-panel` | Check-in e Painel do Organizador | Endpoint/UI de check-in com ordem de precedência `R10`, atualização `checked_in = true`, painel do evento com métricas em tempo real de leitura `R12` | `F02-events-lifecycle` (página de gestão `/organizer/events/:id` e ownership `R13`), `F03-storefront-purchase` e `F04-partner-api` (`tickets` de ambos os canais) |
| `F06-event-cancellation` | Cancelamento Irreversível de Eventos | Ação de cancelamento irreversível na página de gestão (`R11`), bloqueio de edição/publicação/venda, conversão em lote (`confirmed -> refunded`, `pending -> cancelled`), proteção contra resposta tardia do gateway | `F02-events-lifecycle` (`events` e página de gestão), `F03-storefront-purchase` / `F04-partner-api` (`tickets` e callback do gateway), `F05-checkin-panel` (estado cancelado no check-in e painel) |

## 3. Grafo de Dependências

```mermaid
flowchart TD
  F01[F01-auth-seed] --> F02[F02-events-lifecycle]
  F01 --> F03[F03-storefront-purchase]
  F01 --> F04[F04-partner-api]
  F02 --> F03
  F02 --> F04
  F03 --> F04
  F02 --> F05[F05-checkin-panel]
  F03 --> F05
  F04 --> F05
  F02 --> F06[F06-event-cancellation]
  F03 --> F06
  F05 --> F06
```

## 4. Waves de Entrega

- **Wave 1:** `F01-auth-seed`
- **Wave 2:** `F02-events-lifecycle`
- **Wave 3 (Paralela — 2 branches/worktrees + 2 PRs):** `F03-storefront-purchase` + `F04-partner-api`
- **Wave 4:** `F05-checkin-panel`, `F06-event-cancellation`

## 5. Critérios de Aceite por Feature e Cross-Feature

### F01-auth-seed
- **AC-F01-01:** Seed idempotente cria `Organizador A`, `Organizador B` e `Participante` sem erro ao rodar múltiplas vezes.
- **AC-F01-02:** Visitante consegue cadastrar conta de participante (nome, e-mail, senha), entrar e sair.
- **AC-F01-03 (R13):** Visitante e participante não acessam rotas `/organizer/*` (recebem 401/403 ou redirecionamento para login).

### F02-events-lifecycle
- **AC-F02-01 (R01):** Criar/editar evento exige nome, data/hora futura, local, lotação inteiro >= 1 e preço > 0; data no passado é rejeitada.
- **AC-F02-02 (R02):** Todo evento nasce `draft` (rascunho); apenas evento `published` e não cancelado é elegível para vitrine/API.
- **AC-F02-03 (R03):** Alteração de preço vale apenas para compras futuras; reduzir lotação abaixo das vagas ocupadas é rejeitado.
- **AC-F02-04 (R04, R13):** Cada evento tem página de gestão `/organizer/events/:id`; apenas o organizador dono vê e opera o evento (outro organizador não vê dados nem na lista nem na URL direta).
- **AC-F02-XF01 (Cross `F01 -> F02`, R13):** Sessão autenticada de `F01` (Organizador A vs B) controla acesso em `F02`.

### F03-storefront-purchase
- **AC-F03-01 (R02, R05):** Vitrine pública exibe apenas eventos publicados e não cancelados com vagas disponíveis (`lotação - (pending + confirmed)`).
- **AC-F03-02 (R06, R08, R09):** Compra na vitrine nasce `pending`, ocupa vaga imediatamente, responde sem esperar o gateway e aparece em "Meus ingressos" com evento, status e código único; cartão final `0001` confirma em 2–5s; `0002` recusa em 2–5s e libera vaga; `0003`/`0004` levam 30–40s.
- **AC-F03-03 (R07):** Sem vaga disponível, vitrine exibe `Ingressos esgotados` e recusa compra; sob concorrência, vagas ocupadas nunca excedem lotação.
- **AC-F03-XF01 (Cross `F01 -> F03`):** Participante autenticado via `F01` realiza compra e visualiza seus ingressos em `/my-tickets`.
- **AC-F03-XF02 (Cross `F02 -> F03`, R02, R03):** Publicação em `F02` torna evento visível em `F03`; preço vigente em `F02` é gravado no ingresso em `F03`; redução de lotação em `F02` respeita ingressos criados em `F03`.

### F04-partner-api
- **AC-F04-01:** Todas as 3 rotas exigem `X-Api-Key`; ausência ou chave inválida retorna `401 {"error":"unauthorized"}`.
- **AC-F04-02 (R02, R05):** `GET /api/partner/events` retorna apenas eventos publicados e não cancelados com `availableSeats` conforme `R05`.
- **AC-F04-03 (R06, R07, R08):** `POST /api/partner/events/:eventId/purchases` valida na ordem: `422 invalid_request` -> `404 event_not_available` -> `409 sold_out` -> `202 pending`. Sob 30 compras simultâneas para lotação 5, retorna exatamente 5x `202` e 25x `409`.
- **AC-F04-04:** `GET /api/partner/tickets/:ticketId` retorna ingresso de qualquer canal (`200`) ou `404 {"error":"ticket_not_found"}`.
- **AC-F04-XF01 (Cross `F01 -> F04`):** `PARTNER_API_KEY` de `F01` autentica requisições em `F04`.
- **AC-F04-XF02 (Cross `F02 -> F04`):** Eventos publicados em `F02` aparecem em `GET /api/partner/events`.
- **AC-F04-XF03 (Cross `F03 -> F04`, R07):** Compras da API (`F04`) e da vitrine (`F03`) compartilham o mesmo pool de vagas e lock transacional.

### F05-checkin-panel
- **AC-F05-01 (R10):** Check-in na página de gestão aplica estritamente a ordem: código inexistente/outro evento (`Ingresso inválido para este evento`) -> evento cancelado (`Evento cancelado`) -> não confirmado (`Ingresso não confirmado`) -> já utilizado (`Ingresso já utilizado`) -> `Entrada liberada`.
- **AC-F05-02 (R12):** Painel exibe Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita (soma do preço vigente na compra dos confirmados) e Estornados, contando vitrine e API.
- **AC-F05-XF01 (Cross `F02 -> F05`, R04, R13):** Check-in e painel operam dentro da página de gestão de `F02` protegida por `R13`.
- **AC-F05-XF02 (Cross `F03/F04 -> F05`, R12):** Ingressos comprados na vitrine (`F03`) e na API (`F04`) aparecem no painel e são aceitos no check-in (`F05`).

### F06-event-cancellation
- **AC-F06-01 (R11):** Organizador dono pode cancelar evento publicado; ação é irreversível (sai da vitrine/API, não aceita compras `404 event_not_available`, não pode ser editado nem republicado).
- **AC-F06-02 (R11):** Em até 10s, ingressos `confirmed` viram `refunded` e `pending` viram `cancelled`; respostas tardias do gateway não alteram esses status.
- **AC-F06-XF01 (Cross `F02 -> F06`):** Cancelamento bloqueia edição em `F02` e remove evento de vitrine/API.
- **AC-F06-XF02 (Cross `F03 -> F06`, R11):** Resposta tardia do gateway (`F03`) após cancelamento (`F06`) não altera ingresso `cancelled`/`refunded`.
- **AC-F06-XF03 (Cross `F05 -> F06`, R10, R12):** Evento cancelado reflete `Evento cancelado` no check-in (`F05`) e `Estornados`/`Vagas disponíveis = 0`/`Receita` correta no painel (`F05`).

## 6. Fora de Escopo
- Deploy e qualquer ambiente além do local.
- Gateway de pagamento real, e-mail e notificações.
- App mobile e qualidade visual (design).
- Cadastro de organizador pelo produto.
- Mais de um ingresso por compra, mapa de assentos, cancelamento ou transferência pelo participante.
- Atualização em tempo real (recarregar a página basta).
- Configuração avançada de fuso horário.
