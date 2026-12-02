import { pool } from '../db.js';
import { getOrganizerEvent } from './events.js';

export interface EventPanel {
  confirmed: number;
  pending: number;
  checkIns: number;
  availableSeats: number;
  revenueCents: number;
  refunded: number;
}

export async function getEventPanel(eventId: string, capacity: number, eventStatus: string): Promise<EventPanel> {
  const res = await pool.query<{
    confirmed: number;
    pending: number;
    check_ins: number;
    revenue_cents: number;
    refunded: number;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed,
       COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
       COUNT(*) FILTER (WHERE status = 'confirmed' AND checked_in = true)::int AS check_ins,
       COALESCE(SUM(price_cents_at_purchase) FILTER (WHERE status = 'confirmed'), 0)::int AS revenue_cents,
       COUNT(*) FILTER (WHERE status = 'refunded')::int AS refunded
     FROM tickets
     WHERE event_id = $1`,
    [eventId]
  );

  const row = res.rows[0];
  const occupied = row.confirmed + row.pending;
  const availableSeats = eventStatus === 'cancelled' ? 0 : Math.max(0, capacity - occupied);

  return {
    confirmed: row.confirmed,
    pending: row.pending,
    checkIns: row.check_ins,
    availableSeats,
    revenueCents: row.revenue_cents,
    refunded: row.refunded,
  };
}

export async function performCheckin(
  eventId: string,
  organizerId: string,
  rawCode: string
): Promise<string> {
  const event = await getOrganizerEvent(eventId, organizerId);
  if (!event) {
    throw new Error('Evento não encontrado ou acesso negado.');
  }

  const code = rawCode.trim().toUpperCase();
  const ticketRes = await pool.query<{
    id: string;
    event_id: string;
    status: string;
    checked_in: boolean;
  }>(`SELECT id, event_id, status, checked_in FROM tickets WHERE code = $1`, [code]);

  const ticket = ticketRes.rows[0];

  // R10 exact precedence:
  // 1. O código não existe ou é de outro evento
  if (!ticket || ticket.event_id !== event.id) {
    return 'Ingresso inválido para este evento';
  }
  // 2. O evento está cancelado
  if (event.status === 'cancelled') {
    return 'Evento cancelado';
  }
  // 3. O ingresso não está confirmado
  if (ticket.status !== 'confirmed') {
    return 'Ingresso não confirmado';
  }
  // 4. O ingresso já passou pelo check-in
  if (ticket.checked_in) {
    return 'Ingresso já utilizado';
  }
  // 5. Nenhuma das anteriores
  await pool.query(`UPDATE tickets SET checked_in = true WHERE id = $1`, [ticket.id]);
  return 'Entrada liberada';
}
