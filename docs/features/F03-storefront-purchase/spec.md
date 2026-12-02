# Spec — F03-storefront-purchase

## Decisões Técnicas
- **Tabela `tickets`:** `id` (`tkt_...`), `event_id` (FK `events.id`), `user_id` (nullable FK `users.id`), `buyer_email`, `code` (8 chars único, ex: `K7Q2M9XA`), `status` (`pending | confirmed | declined | cancelled | refunded`), `checked_in` (`BOOLEAN DEFAULT false`), `price_cents_at_purchase` (`INT`), `created_at`.
- **Concorrência (R07):** `purchaseTicket()` executa transação `BEGIN`:
  1. `SELECT id, capacity, status, price_cents FROM events WHERE id = $1 FOR UPDATE`
  2. Se não existe ou `status !== 'published'`, rollback e erro `event_not_available`.
  3. `SELECT COUNT(*)::int AS occupied FROM tickets WHERE event_id = $1 AND status IN ('pending', 'confirmed')`
  4. Se `occupied >= capacity`, rollback e erro `sold_out`.
  5. Insere ingresso `pending` com `price_cents_at_purchase = event.price_cents` e `COMMIT`.
- **Gateway Simulado Assíncrono (R06, R08):**
  - Valida `cardNumber` com `/^\d{16}$/` antes de abrir transação.
  - Após `COMMIT`, agenda `setTimeout` com atraso conforme final do cartão (`0001`: 2–5s approve, `0002`: 2–5s decline, `0003`: 30–40s approve, `0004`: 30–40s decline, outro: 2–5s decline).
  - Callback executa `UPDATE tickets SET status = $2 WHERE id = $1 AND status = 'pending'`.
- **Rotas Web:**
  - `GET /`: vitrine com eventos `published`, mostrando `availableSeats` ou `Ingressos esgotados` quando `0`.
  - `POST /events/:id/buy`: exige participante autenticado (`requireParticipant`), chama `purchaseTicket()`, redireciona para `/my-tickets`.
  - `GET /my-tickets`: lista ingressos do participante com nome do evento, status em português (`pendente`, `confirmado`, `recusado`, `cancelado`, `estornado`) e código.
