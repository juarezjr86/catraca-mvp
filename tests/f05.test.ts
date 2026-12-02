import test from 'node:test';
import assert from 'node:assert/strict';
import { runMigrations, pool } from '../src/db.js';
import { runSeed } from '../src/seed.js';
import { createEvent, publishEvent, updateEvent } from '../src/services/events.js';
import { purchaseTicket } from '../src/services/purchase.js';
import { performCheckin, getEventPanel } from '../src/services/checkin.js';

test('F05: check-in precedence R10 and panel metrics R12 with price changes', async () => {
  await runMigrations();
  await runSeed();

  const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString();
  const ev1 = await createEvent('usr_org_a', {
    name: 'Checkin Event 1',
    startsAt: futureDate,
    location: 'Bar',
    capacity: 3,
    priceCents: 10000,
  });
  await publishEvent(ev1.id, 'usr_org_a');

  const ev2 = await createEvent('usr_org_b', {
    name: 'Other Event',
    startsAt: futureDate,
    location: 'Sala',
    capacity: 1,
    priceCents: 2000,
  });
  await publishEvent(ev2.id, 'usr_org_b');

  const t1 = await purchaseTicket({
    eventId: ev1.id,
    buyerEmail: 'a@example.com',
    cardNumber: '4000000000000001',
  });
  const tPending = await purchaseTicket({
    eventId: ev1.id,
    buyerEmail: 'b@example.com',
    cardNumber: '4000000000000004',
  });
  const tOther = await purchaseTicket({
    eventId: ev2.id,
    buyerEmail: 'c@example.com',
    cardNumber: '4000000000000001',
  });

  // Confirm t1
  await pool.query(`UPDATE tickets SET status = 'confirmed' WHERE id = $1`, [t1.ticketId]);

  // Update price and buy another
  await updateEvent(ev1.id, 'usr_org_a', {
    name: 'Checkin Event 1',
    startsAt: futureDate,
    location: 'Bar',
    capacity: 3,
    priceCents: 15000,
  });
  const t3 = await purchaseTicket({
    eventId: ev1.id,
    buyerEmail: 'd@example.com',
    cardNumber: '4000000000000001',
  });
  await pool.query(`UPDATE tickets SET status = 'confirmed' WHERE id = $1`, [t3.ticketId]);

  // R10 checks
  assert.equal(await performCheckin(ev1.id, 'usr_org_a', 'ZZZZZZZZ'), 'Ingresso inválido para este evento');
  assert.equal(await performCheckin(ev1.id, 'usr_org_a', tOther.code), 'Ingresso inválido para este evento');
  assert.equal(await performCheckin(ev1.id, 'usr_org_a', tPending.code), 'Ingresso não confirmado');
  assert.equal(await performCheckin(ev1.id, 'usr_org_a', t1.code), 'Entrada liberada');
  assert.equal(await performCheckin(ev1.id, 'usr_org_a', t1.code), 'Ingresso já utilizado');

  // R12 panel
  const panel = await getEventPanel(ev1.id, 3, 'published');
  assert.equal(panel.confirmed, 2);
  assert.equal(panel.pending, 1);
  assert.equal(panel.checkIns, 1);
  assert.equal(panel.availableSeats, 0);
  assert.equal(panel.revenueCents, 25000);
  assert.equal(panel.refunded, 0);
});
