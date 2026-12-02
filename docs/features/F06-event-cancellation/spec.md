# Spec — F06-event-cancellation

## Decisões Técnicas
- **Cancelamento (`POST /organizer/events/:id/cancel`):**
  - Verifica ownership (`R13`) e que `event.status === 'published'`.
  - Dentro de uma transação PostgreSQL:
    1. `UPDATE events SET status = 'cancelled' WHERE id = $1 AND status = 'published'`
    2. `UPDATE tickets SET status = 'refunded' WHERE event_id = $1 AND status = 'confirmed'`
    3. `UPDATE tickets SET status = 'cancelled' WHERE event_id = $1 AND status = 'pending'`
  - Tudo ocorre atomicamente em < 1s (muito abaixo do limite de 10s de `R11`).
- **Irreversibilidade e Proteção contra Gateway:**
  - Eventos `cancelled` são bloqueados para edição, republicação, vitrine e API (`404 event_not_available`).
  - Como o gateway usa `UPDATE tickets SET status = $2 WHERE id = $1 AND status = 'pending'`, respostas tardias após o cancelamento não encontram `status = 'pending'` e não alteram nenhum ingresso.
