import test from 'node:test';
import assert from 'node:assert/strict';
import { runMigrations } from '../src/db.js';
import { runSeed } from '../src/seed.js';
import { createEvent, getOrganizerEvent, publishEvent, updateEvent } from '../src/services/events.js';

test('F02: event lifecycle, past date rejection, draft->published, and ownership isolation', async () => {
  await runMigrations();
  await runSeed();

  const pastDate = new Date(Date.now() - 86400_000).toISOString();
  await assert.rejects(
    () =>
      createEvent('usr_org_a', {
        name: 'Past Event',
        startsAt: pastDate,
        location: 'Bar',
        capacity: 10,
        priceCents: 5000,
      }),
    /futuro/
  );

  const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString();
  const ev = await createEvent('usr_org_a', {
    name: 'Jazz Test',
    startsAt: futureDate,
    location: 'Porão',
    capacity: 2,
    priceCents: 10000,
  });
  assert.equal(ev.status, 'draft');

  // Ownership isolation (R13)
  const otherView = await getOrganizerEvent(ev.id, 'usr_org_b');
  assert.equal(otherView, null);

  const published = await publishEvent(ev.id, 'usr_org_a');
  assert.equal(published.status, 'published');

  const updated = await updateEvent(ev.id, 'usr_org_a', {
    name: 'Jazz Test Updated',
    startsAt: futureDate,
    location: 'Porão',
    capacity: 3,
    priceCents: 15000,
  });
  assert.equal(updated.capacity, 3);
  assert.equal(updated.price_cents, 15000);
});
