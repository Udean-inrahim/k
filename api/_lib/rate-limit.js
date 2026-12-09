import { getDb } from './db.js';

export async function allowRateLimit(key, limit, windowSeconds) {
  const db = getDb();
  await db`CREATE TABLE IF NOT EXISTS auth_rate_limits (key_hash TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at TIMESTAMPTZ NOT NULL)`;
  const rows = await db`INSERT INTO auth_rate_limits (key_hash, count, reset_at) VALUES (${key}, 1, now() + (${windowSeconds} * interval '1 second')) ON CONFLICT (key_hash) DO UPDATE SET count = CASE WHEN auth_rate_limits.reset_at <= now() THEN 1 ELSE auth_rate_limits.count + 1 END, reset_at = CASE WHEN auth_rate_limits.reset_at <= now() THEN now() + (${windowSeconds} * interval '1 second') ELSE auth_rate_limits.reset_at END RETURNING count`;
  return rows[0].count <= limit;
}

export function clientAddress(request) {
  return (request.headers.get?.('x-forwarded-for') || request.headers['x-forwarded-for'])?.split(',')[0]?.trim() || 'unknown';
}
