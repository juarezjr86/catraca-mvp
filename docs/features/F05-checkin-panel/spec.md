# Spec — F05-checkin-panel

## Decisões Técnicas
- **Check-in (`POST /organizer/events/:id/checkin`):**
  - Recebe `code` (trim/uppercase).
  - Verifica ownership do evento (`R13`).
  - Aplica ordem exata de `R10`:
    1. Código não existe ou `ticket.event_id !== event.id` -> `Ingresso inválido para este evento`
    2. `event.status === 'cancelled'` -> `Evento cancelado`
    3. `ticket.status !== 'confirmed'` -> `Ingresso não confirmado`
    4. `ticket.checked_in === true` -> `Ingresso já utilizado`
    5. Caso contrário: `UPDATE tickets SET checked_in = true WHERE id = $1` -> `Entrada liberada`
- **Painel (`R12`):**
  - Calculado em `GET /organizer/events/:id` agregando `tickets` do evento (vitrine + API):
    - `confirmed`: `status = 'confirmed'` (inclui `checked_in = true`)
    - `pending`: `status = 'pending'`
    - `checkIns`: `status = 'confirmed' AND checked_in = true`
    - `availableSeats`: `event.status === 'cancelled' ? 0 : event.capacity - (confirmed + pending)`
    - `revenueCents`: `SUM(price_cents_at_purchase)` onde `status = 'confirmed'`
    - `refunded`: `status = 'refunded'`
