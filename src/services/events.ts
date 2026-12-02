import crypto from 'node:crypto';
import { pool } from '../db.js';

export interface EventRecord {
  id: string;
  organizer_id: string;
  name: string;
  starts_at: Date;
  location: string;
  capacity: number;
  price_cents: number;
  status: 'draft' | 'published' | 'cancelled';
  created_at: Date;
}

export interface EventInput {
  name: string;
  startsAt: string;
  location: string;
  capacity: number;
  priceCents: number;
}

export async function getOccupiedSeats(eventId: string): Promise<number> {
  try {
    const res = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM tickets WHERE event_id = $1 AND status IN ('pending', 'confirmed')`,
      [eventId]
    );
    return res.rows[0]?.cnt ?? 0;
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === '42P01') {
      return 0;
    }
    throw err;
  }
}

export function validateEventInput(input: EventInput): string | null {
  if (!input.name.trim()) return 'Nome é obrigatório.';
  if (!input.location.trim()) return 'Local é obrigatório.';
  const startsAtDate = new Date(input.startsAt);
  if (Number.isNaN(startsAtDate.getTime()) || startsAtDate.getTime() <= Date.now()) {
    return 'A data de início deve estar no futuro.';
  }
  if (!Number.isInteger(input.capacity) || input.capacity < 1) {
    return 'Lotação deve ser um número inteiro maior ou igual a 1.';
  }
  if (!Number.isInteger(input.priceCents) || input.priceCents <= 0) {
    return 'Preço deve ser maior que zero.';
  }
  return null;
}

export async function createEvent(organizerId: string, input: EventInput): Promise<EventRecord> {
  const err = validateEventInput(input);
  if (err) throw new Error(err);

  const id = `evt_${crypto.randomBytes(4).toString('hex')}`;
  const res = await pool.query<EventRecord>(
    `INSERT INTO events (id, organizer_id, name, starts_at, location, capacity, price_cents, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft')
     RETURNING *`,
    [id, organizerId, input.name.trim(), new Date(input.startsAt), input.location.trim(), input.capacity, input.priceCents]
  );
  return res.rows[0];
}

export async function listOrganizerEvents(organizerId: string): Promise<EventRecord[]> {
  const res = await pool.query<EventRecord>(
    `SELECT * FROM events WHERE organizer_id = $1 ORDER BY created_at DESC`,
    [organizerId]
  );
  return res.rows;
}

export async function getOrganizerEvent(eventId: string, organizerId: string): Promise<EventRecord | null> {
  const res = await pool.query<EventRecord>(
    `SELECT * FROM events WHERE id = $1 AND organizer_id = $2`,
    [eventId, organizerId]
  );
  return res.rows[0] ?? null;
}

export async function updateEvent(eventId: string, organizerId: string, input: EventInput): Promise<EventRecord> {
  const event = await getOrganizerEvent(eventId, organizerId);
  if (!event) throw new Error('Evento não encontrado.');
  if (event.status === 'cancelled') throw new Error('Evento cancelado não pode ser editado.');

  const err = validateEventInput(input);
  if (err) throw new Error(err);

  const occupied = await getOccupiedSeats(eventId);
  if (input.capacity < occupied) {
    throw new Error(`Lotação não pode ser menor que as vagas ocupadas (${occupied}).`);
  }

  const res = await pool.query<EventRecord>(
    `UPDATE events
     SET name = $1, starts_at = $2, location = $3, capacity = $4, price_cents = $5
     WHERE id = $6 AND organizer_id = $7
     RETURNING *`,
    [input.name.trim(), new Date(input.startsAt), input.location.trim(), input.capacity, input.priceCents, eventId, organizerId]
  );
  return res.rows[0];
}

export async function publishEvent(eventId: string, organizerId: string): Promise<EventRecord> {
  const event = await getOrganizerEvent(eventId, organizerId);
  if (!event) throw new Error('Evento não encontrado.');
  if (event.status === 'cancelled') throw new Error('Evento cancelado não pode ser publicado.');

  const res = await pool.query<EventRecord>(
    `UPDATE events SET status = 'published' WHERE id = $1 AND organizer_id = $2 RETURNING *`,
    [eventId, organizerId]
  );
  return res.rows[0];
}

export async function cancelEvent(eventId: string, organizerId: string): Promise<EventRecord> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const evRes = await client.query<EventRecord>(
      `SELECT * FROM events WHERE id = $1 AND organizer_id = $2 FOR UPDATE`,
      [eventId, organizerId]
    );
    const event = evRes.rows[0];
    if (!event) throw new Error('Evento não encontrado.');
    if (event.status !== 'published') {
      throw new Error('Apenas eventos publicados podem ser cancelados.');
    }

    const updated = await client.query<EventRecord>(
      `UPDATE events SET status = 'cancelled' WHERE id = $1 RETURNING *`,
      [eventId]
    );
    await client.query(
      `UPDATE tickets SET status = 'refunded' WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );
    await client.query(
      `UPDATE tickets SET status = 'cancelled' WHERE event_id = $1 AND status = 'pending'`,
      [eventId]
    );

    await client.query('COMMIT');
    return updated.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
