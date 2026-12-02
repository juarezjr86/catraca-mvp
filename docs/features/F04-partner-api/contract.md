# Contract — F04-partner-api

## Pré-requisitos de Ambiente
- Stack rodando via `npm run up`, `F01`, `F02` e `F03` integrados.

## Itens Verificáveis
- **IT-F04-01:** Sem `X-Api-Key` ou com chave inválida, as 3 rotas retornam `401 {"error":"unauthorized"}`.
- **IT-F04-02:** `GET /api/partner/events` retorna apenas eventos publicados e não cancelados com `availableSeats` correto.
- **IT-F04-03:** `POST /api/partner/events/:eventId/purchases` retorna `422 invalid_request` para cartão/e-mail inválido, `404 event_not_available` para rascunho/cancelado/inexistente, `409 sold_out` sem vaga e `202 pending` quando há vaga.
- **IT-F04-04:** 30 compras simultâneas em evento de lotação 5 retornam exatamente 5x `202` e 25x `409` (testado em 2 rodadas).
- **IT-F04-05:** `GET /api/partner/tickets/:ticketId` retorna ingresso de vitrine e de API (`200`), e `404 ticket_not_found` se inexistente.

## Mapeamento PRD -> Contrato
| Critério PRD | Item(ns) do Contrato |
|---|---|
| `AC-F04-01` | `IT-F04-01` |
| `AC-F04-02` (R02, R05) | `IT-F04-02` |
| `AC-F04-03` (R06, R07, R08) | `IT-F04-03`, `IT-F04-04` |
| `AC-F04-04` | `IT-F04-05` |
| `AC-F04-XF01` | `IT-F04-01` |
| `AC-F04-XF02` | `IT-F04-02` |
| `AC-F04-XF03` (R07) | `IT-F04-04` |
