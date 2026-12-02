import test from 'node:test';
import assert from 'node:assert/strict';
import { runMigrations, pool } from '../src/db.js';
import { runSeed } from '../src/seed.js';

test('F01: seed is idempotent and creates 2 organizers and 1 participant', async () => {
  await runMigrations();
  await runSeed();
  await runSeed();
  const res = await pool.query(
    `SELECT email, role FROM users WHERE email IN ('org-a@catraca.local', 'org-b@catraca.local', 'participante@catraca.local') ORDER BY email`
  );
  assert.equal(res.rows.length, 3);
  assert.deepEqual(res.rows.map((r) => r.role), ['organizer', 'organizer', 'participant']);
});
