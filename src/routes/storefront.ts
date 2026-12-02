import { Router } from 'express';
import { pool } from '../db.js';
import { requireParticipant } from '../auth.js';
import { purchaseTicket, PurchaseError } from '../services/purchase.js';

export const storefrontRouter = Router();

const STATUS_LABELS: Record<string, string> = {
  pending: 'pendente',
  confirmed: 'confirmado',
  declined: 'recusado',
  cancelled: 'cancelado',
  refunded: 'estornado',
};

async function getPublishedEvents() {
  const res = await pool.query<{
    id: string;
    name: string;
    starts_at: Date;
    location: string;
    capacity: number;
    price_cents: number;
    occupied: number;
  }>(`
    SELECT e.id, e.name, e.starts_at, e.location, e.capacity, e.price_cents,
           COALESCE((
             SELECT COUNT(*)::int FROM tickets t
             WHERE t.event_id = e.id AND t.status IN ('pending', 'confirmed')
           ), 0) AS occupied
    FROM events e
    WHERE e.status = 'published'
    ORDER BY e.starts_at ASC
  `);
  return res.rows.map((r) => ({
    ...r,
    availableSeats: Math.max(0, r.capacity - r.occupied),
  }));
}

storefrontRouter.get('/', async (_req, res) => {
  const events = await getPublishedEvents();
  res.render('storefront', { events, error: null });
});

storefrontRouter.post('/events/:id/buy', requireParticipant, async (req, res) => {
  const cardNumber = String(req.body.cardNumber ?? '').trim();
  try {
    await purchaseTicket({
      eventId: String(req.params.id),
      userId: req.user!.id,
      buyerEmail: req.user!.email,
      cardNumber,
    });
    res.redirect('/my-tickets');
  } catch (err: unknown) {
    const events = await getPublishedEvents();
    const message =
      err instanceof PurchaseError
        ? err.message
        : 'Erro ao processar compra.';
    const status = err instanceof PurchaseError && err.code === 'sold_out' ? 409 : 422;
    res.status(status).render('storefront', { events, error: message });
  }
});

storefrontRouter.get('/my-tickets', requireParticipant, async (req, res) => {
  const resTickets = await pool.query<{
    id: string;
    code: string;
    status: string;
    checked_in: boolean;
    event_name: string;
    starts_at: Date;
  }>(
    `SELECT t.id, t.code, t.status, t.checked_in, e.name AS event_name, e.starts_at
     FROM tickets t
     JOIN events e ON e.id = t.event_id
     WHERE t.user_id = $1
     ORDER BY t.created_at DESC`,
    [req.user!.id]
  );

  const tickets = resTickets.rows.map((t) => ({
    ...t,
    statusLabel: STATUS_LABELS[t.status] ?? t.status,
  }));

  res.render('my-tickets', { tickets });
});
