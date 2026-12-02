import test from 'node:test';
import assert from 'node:assert/strict';
import { runMigrations, pool } from '../src/db.js';
import { runSeed } from '../src/seed.js';
import { createEvent, publishEvent } from '../src/services/events.js';
import { purchaseTicket, PurchaseError } from '../src/services/purchase.js';

test('F03: purchase creates pending ticket, occupies seat, and rejects when sold_out', async () => {
  await runMigrations();
  await runSeed();

  const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString();
  const ev = await createEvent('usr_org_a', {
    name: 'Storefront Test',
    startsAt: futureDate,
    location: 'Bar',
    capacity: 1,
    priceCents: 5000,
  });
  await publishEvent(ev.id, 'usr_org_a');

  const p1 = await purchaseTicket({
    eventId: ev.id,
    userId: 'usr_part_1',
    buyerEmail: 'participante@catraca.local',
    cardNumber: '4000000000000001',
  });
  assert.equal(p1.status, 'pending');
  assert.equal(p1.code.length, 8);

  await assert.rejects(
    () =>
      purchaseTicket({
        eventId: ev.id,
        userId: 'usr_part_1',
        buyerEmail: 'participante@catraca.local',
        cardNumber: '4000000000000001',
      }),
    (err: unknown) => err instanceof PurchaseError && err.code === 'sold_out'
  );

  const tkt = await pool.query(`SELECT price_cents_at_purchase FROM tickets WHERE id = $1`, [p1.ticketId]);
  assert.equal(tkt.rows[0].price_cents_at_purchase, 5000);
});
