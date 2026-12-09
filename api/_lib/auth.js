import { createHash } from 'node:crypto';
import { findSessionUser, parseCookies, SESSION_COOKIE } from './session.js';

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function requireUser(request) {
  return findSessionUser(parseCookies(request.headers.get('cookie'))[SESSION_COOKIE]);
}
