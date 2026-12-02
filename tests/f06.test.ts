import test from 'node:test';
import assert from 'node:assert/strict';
import { runMigrations, pool } from '../src/db.js';
import { runSeed } from '../src/seed.js';
import { createEvent, publishEvent, cancelEvent, updateEvent } from '../src/services/events.js';
import { purchaseTicket, PurchaseError } from '../src/services/purchase.js';
import { performCheckin, getEventPanel } from '../src/services/checkin.js';

test('F06: irreversible cancellation, batch refund/cancel, and late gateway protection', async () => {
  await runMigrations();
  await runSeed();

  const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString();
  const ev = await createEvent('usr_org_a', {
    name: 'Cancel Event',
    startsAt: futureDate,
    location: 'Teatro',
    capacity: 5,
    priceCents: 5000,
  });
  await publishEvent(ev.id, 'usr_org_a');

  const tConfirmed = await purchaseTicket({
    eventId: ev.id,
    buyerEmail: 'c1@example.com',
    cardNumber: '4000000000000001',
  });
  const tPending = await purchaseTicket({
    eventId: ev.id,
    buyerEmail: 'c2@example.com',
    cardNumber: '4000000000000003',
  });

  await pool.query(`UPDATE tickets SET status = 'confirmed' WHERE id = $1`, [tConfirmed.ticketId]);

  const cancelled = await cancelEvent(ev.id, 'usr_org_a');
  assert.equal(cancelled.status, 'cancelled');

  // Cannot edit or buy
  await assert.rejects(
    () =>
      updateEvent(ev.id, 'usr_org_a', {
        name: 'Edited',
        startsAt: futureDate,
        location: 'Teatro',
        capacity: 5,
        priceCents: 5000,
      }),
    /cancelado/
  );
  await assert.rejects(
    () =>
      purchaseTicket({
        eventId: ev.id,
        buyerEmail: 'c3@example.com',
        cardNumber: '4000000000000001',
      }),
    (err: unknown) => err instanceof PurchaseError && err.code === 'event_not_available'
  );

  // Check statuses
  const resC = await pool.query(`SELECT status FROM tickets WHERE id = $1`, [tConfirmed.ticketId]);
  const resP = await pool.query(`SELECT status FROM tickets WHERE id = $1`, [tPending.ticketId]);
  assert.equal(resC.rows[0].status, 'refunded');
  assert.equal(resP.rows[0].status, 'cancelled');

  // Simulate late gateway update (R11)
  await pool.query(`UPDATE tickets SET status = 'confirmed' WHERE id = $1 AND status = 'pending'`, [
    tPending.ticketId,
  ]);
  const resPAfter = await pool.query(`SELECT status FROM tickets WHERE id = $1`, [tPending.ticketId]);
  assert.equal(resPAfter.rows[0].status, 'cancelled');

  // Check-in & panel
  assert.equal(await performCheckin(ev.id, 'usr_org_a', tConfirmed.code), 'Evento cancelado');
  const panel = await getEventPanel(ev.id, 5, 'cancelled');
  assert.equal(panel.confirmed, 0);
  assert.equal(panel.pending, 0);
  assert.equal(panel.availableSeats, 0);
  assert.equal(panel.revenueCents, 0);
  assert.equal(panel.refunded, 1);
});
