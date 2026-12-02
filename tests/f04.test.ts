import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { runMigrations } from '../src/db.js';
import { runSeed } from '../src/seed.js';
import { createEvent, publishEvent } from '../src/services/events.js';
import { createApp } from '../src/server.js';

const KEY = process.env.PARTNER_API_KEY ?? 'catraca-partner-key-2026';

test('F04: partner API auth, validation, and 30 concurrent purchases for capacity 5 (2 rounds)', async () => {
  await runMigrations();
  await runSeed();

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 401 without key
    const unauth = await fetch(`${baseUrl}/api/partner/events`);
    assert.equal(unauth.status, 401);
    assert.deepEqual(await unauth.json(), { error: 'unauthorized' });

    // 422 invalid_request
    const badBody = await fetch(`${baseUrl}/api/partner/events/evt_none/purchases`, {
      method: 'POST',
      headers: { 'X-Api-Key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ buyerEmail: 'a@b.com', cardNumber: '123' }),
    });
    assert.equal(badBody.status, 422);
    assert.deepEqual(await badBody.json(), { error: 'invalid_request' });

    // 404 event_not_available
    const noEv = await fetch(`${baseUrl}/api/partner/events/evt_none/purchases`, {
      method: 'POST',
      headers: { 'X-Api-Key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ buyerEmail: 'a@b.com', cardNumber: '4000000000000001' }),
    });
    assert.equal(noEv.status, 404);
    assert.deepEqual(await noEv.json(), { error: 'event_not_available' });

    // 2 rounds of 30 concurrent purchases for capacity 5
    const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString();
    for (let round = 1; round <= 2; round++) {
      const ev = await createEvent('usr_org_a', {
        name: `Concurrency Round ${round}`,
        startsAt: futureDate,
        location: 'Arena',
        capacity: 5,
        priceCents: 1000,
      });
      await publishEvent(ev.id, 'usr_org_a');

      const responses = await Promise.all(
        Array.from({ length: 30 }, (_, i) =>
          fetch(`${baseUrl}/api/partner/events/${ev.id}/purchases`, {
            method: 'POST',
            headers: { 'X-Api-Key': KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              buyerEmail: `carga${i}@example.com`,
              cardNumber: '4000000000000001',
            }),
          }).then((r) => r.status)
        )
      );

      const ok202 = responses.filter((s) => s === 202).length;
      const err409 = responses.filter((s) => s === 409).length;
      assert.equal(ok202, 5, `Round ${round}: expected 5x 202, got ${ok202}`);
      assert.equal(err409, 25, `Round ${round}: expected 25x 409, got ${err409}`);
    }
  } finally {
    server.close();
  }
});
