import { pool } from '../db.js';

export function isValidCardNumber(cardNumber: string): boolean {
  return /^\d{16}$/.test(cardNumber);
}

function getGatewayDecision(cardNumber: string): { approved: boolean; minMs: number; maxMs: number } {
  const fastMin = Number(process.env.GATEWAY_FAST_MIN_MS ?? 2000);
  const fastMax = Number(process.env.GATEWAY_FAST_MAX_MS ?? 5000);
  const slowMin = Number(process.env.GATEWAY_SLOW_MIN_MS ?? 30000);
  const slowMax = Number(process.env.GATEWAY_SLOW_MAX_MS ?? 40000);

  const last4 = cardNumber.slice(-4);
  if (last4 === '0001') return { approved: true, minMs: fastMin, maxMs: fastMax };
  if (last4 === '0002') return { approved: false, minMs: fastMin, maxMs: fastMax };
  if (last4 === '0003') return { approved: true, minMs: slowMin, maxMs: slowMax };
  if (last4 === '0004') return { approved: false, minMs: slowMin, maxMs: slowMax };
  return { approved: false, minMs: fastMin, maxMs: fastMax };
}

export function scheduleGatewayPayment(ticketId: string, cardNumber: string): void {
  const { approved, minMs, maxMs } = getGatewayDecision(cardNumber);
  const delayMs = minMs + Math.floor(Math.random() * Math.max(1, maxMs - minMs + 1));

  setTimeout(async () => {
    try {
      const nextStatus = approved ? 'confirmed' : 'declined';
      await pool.query(
        `UPDATE tickets SET status = $2 WHERE id = $1 AND status = 'pending'`,
        [ticketId, nextStatus]
      );
    } catch (err) {
      console.error(`Gateway callback failed for ticket ${ticketId}:`, err);
    }
  }, delayMs);
}
