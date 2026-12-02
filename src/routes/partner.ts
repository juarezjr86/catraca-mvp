import { Router, type Request, type Response, type NextFunction } from 'express';
import { pool } from '../db.js';
import { purchaseTicket, PurchaseError } from '../services/purchase.js';

export const partnerRouter = Router();

function getPartnerKey(): string {
  return process.env.PARTNER_API_KEY ?? 'catraca-partner-key-2026';
}

function requireApiKey(req: Request, res: Response, next: NextFunction): void {
  const key = req.header('X-Api-Key');
  if (!key || key !== getPartnerKey()) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  next();
}

partnerRouter.use(requireApiKey);

partnerRouter.get('/events', async (_req, res) => {
  const result = await pool.query<{
    id: string;
    name: string;
    starts_at: Date;
    price_cents: number;
    capacity: number;
    occupied: number;
  }>(`
    SELECT e.id, e.name, e.starts_at, e.price_cents, e.capacity,
           COALESCE((
             SELECT COUNT(*)::int FROM tickets t
             WHERE t.event_id = e.id AND t.status IN ('pending', 'confirmed')
           ), 0) AS occupied
    FROM events e
    WHERE e.status = 'published'
    ORDER BY e.starts_at ASC
  `);

  res.json(
    result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      startsAt: r.starts_at.toISOString(),
      priceCents: r.price_cents,
      availableSeats: Math.max(0, r.capacity - r.occupied),
    }))
  );
});

partnerRouter.post('/events/:eventId/purchases', async (req, res) => {
  const buyerEmail = typeof req.body?.buyerEmail === 'string' ? req.body.buyerEmail.trim() : '';
  const cardNumber = typeof req.body?.cardNumber === 'string' ? req.body.cardNumber.trim() : '';

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(buyerEmail) || !/^\d{16}$/.test(cardNumber)) {
    res.status(422).json({ error: 'invalid_request' });
    return;
  }

  try {
    const result = await purchaseTicket({
      eventId: req.params.eventId,
      buyerEmail,
      cardNumber,
    });
    res.status(202).json(result);
  } catch (err: unknown) {
    if (err instanceof PurchaseError) {
      if (err.code === 'invalid_request') {
        res.status(422).json({ error: 'invalid_request' });
        return;
      }
      if (err.code === 'event_not_available') {
        res.status(404).json({ error: 'event_not_available' });
        return;
      }
      if (err.code === 'sold_out') {
        res.status(409).json({ error: 'sold_out' });
        return;
      }
    }
    console.error('Partner purchase error:', err);
    res.status(500).json({ error: 'internal_error' });
  }
});

partnerRouter.get('/tickets/:ticketId', async (req, res) => {
  const result = await pool.query<{
    id: string;
    code: string;
    event_id: string;
    status: string;
    checked_in: boolean;
  }>(
    `SELECT id, code, event_id, status, checked_in FROM tickets WHERE id = $1`,
    [req.params.ticketId]
  );

  const ticket = result.rows[0];
  if (!ticket) {
    res.status(404).json({ error: 'ticket_not_found' });
    return;
  }

  res.json({
    ticketId: ticket.id,
    code: ticket.code,
    eventId: ticket.event_id,
    status: ticket.status,
    checkedIn: ticket.checked_in,
  });
});
