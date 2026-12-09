import { createHash, randomBytes } from 'node:crypto';
import { getDb } from './db.js';

const SESSION_COOKIE = 'techquiz_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 14;

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function sessionCookie(token, development = process.env.NODE_ENV === 'development') {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${SESSION_DURATION_SECONDS}; HttpOnly;${development ? '' : ' Secure;'} SameSite=Lax`;
}

export function clearSessionCookie(development = process.env.NODE_ENV === 'development') {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly;${development ? '' : ' Secure;'} SameSite=Lax`;
}

export function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map((part) => {
    const separator = part.indexOf('=');
    if (separator < 0) return ['', ''];
    const key = part.slice(0, separator).trim();
    try { return [key, decodeURIComponent(part.slice(separator + 1).trim())]; }
    catch { return [key, '']; }
  }).filter(([key]) => key));
}

export async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);
  await getDb()`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (${tokenHash}, ${userId}, ${expiresAt.toISOString()})`;
  return { token, tokenHash, expiresAt };
}

export async function deleteSession(token) {
  if (!token) return;
  await getDb()`DELETE FROM sessions WHERE token_hash = ${hashToken(token)}`;
}

export async function findSessionUser(token) {
  if (!token) return null;
  const rows = await getDb()`SELECT u.id, u.email, u.email_verified_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ${hashToken(token)} AND s.expires_at > now()`;
  return rows[0] || null;
}

export { SESSION_COOKIE };
