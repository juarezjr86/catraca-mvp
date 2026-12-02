# Spec — F04-partner-api

## Decisões Técnicas
- **Autenticação:** middleware `requireApiKey` em `/api/partner/*` verifica `req.header('X-Api-Key') === PARTNER_API_KEY`; caso contrário retorna `401 {"error":"unauthorized"}`.
- **Rotas (Contrato Fixo):**
  - `GET /api/partner/events`: retorna `200` com array `{ id, name, startsAt, priceCents, availableSeats }` para eventos `published`.
  - `POST /api/partner/events/:eventId/purchases`: valida na ordem exata:
    1. `buyerEmail` válido + `cardNumber` 16 dígitos -> senão `422 {"error":"invalid_request"}`
    2. Evento inexistente, `draft` ou `cancelled` -> `404 {"error":"event_not_available"}`
    3. Sem vaga -> `409 {"error":"sold_out"}`
    4. Sucesso -> `202 {"ticketId", "code", "status": "pending"}`
  - `GET /api/partner/tickets/:ticketId`: retorna `200 {"ticketId", "code", "eventId", "status", "checkedIn"}` para ingresso de qualquer canal, ou `404 {"error":"ticket_not_found"}`.
