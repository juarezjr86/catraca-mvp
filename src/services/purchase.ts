import crypto from 'node:crypto';
import { pool } from '../db.js';
import { isValidCardNumber, scheduleGatewayPayment } from './gateway.js';

export class PurchaseError extends Error {
  constructor(
    public readonly code: 'invalid_request' | 'event_not_available' | 'sold_out',
    message: string
  ) {
    super(message);
  }
}

export interface PurchaseResult {
  ticketId: string;
  code: string;
  status: 'pending';
}

function generateTicketCode(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

export async function purchaseTicket(params: {
  eventId: string;
  userId?: string | null;
  buyerEmail: string;
  cardNumber: string;
}): Promise<PurchaseResult> {
  if (!isValidCardNumber(params.cardNumber)) {
    throw new PurchaseError('invalid_request', 'Número do cartão deve ter 16 dígitos.');
  }

  const client = await pool.connect();
  let ticketId = '';
  let code = '';

  try {
    await client.query('BEGIN');

    const evRes = await client.query<{
      id: string;
      capacity: number;
      status: string;
      price_cents: number;
    }>(
      `SELECT id, capacity, status, price_cents FROM events WHERE id = $1 FOR UPDATE`,
      [params.eventId]
    );

    const event = evRes.rows[0];
    if (!event || event.status !== 'published') {
      throw new PurchaseError('event_not_available', 'Evento não disponível para venda.');
    }

    const occRes = await client.query<{ occupied: number }>(
      `SELECT COUNT(*)::int AS occupied FROM tickets WHERE event_id = $1 AND status IN ('pending', 'confirmed')`,
      [params.eventId]
    );

    const occupied = occRes.rows[0]?.occupied ?? 0;
    if (occupied >= event.capacity) {
      throw new PurchaseError('sold_out', 'Ingressos esgotados.');
    }

    ticketId = `tkt_${crypto.randomBytes(4).toString('hex')}`;
    code = generateTicketCode();

    await client.query(
      `INSERT INTO tickets (id, event_id, user_id, buyer_email, code, status, price_cents_at_purchase)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6)`,
      [ticketId, params.eventId, params.userId ?? null, params.buyerEmail, code, event.price_cents]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  scheduleGatewayPayment(ticketId, params.cardNumber);
  return { ticketId, code, status: 'pending' };
}
