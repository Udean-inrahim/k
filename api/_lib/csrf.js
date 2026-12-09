import { timingSafeEqual } from 'node:crypto';

export function validSameOrigin(request) {
  const origin = request.headers.get?.('origin') || request.headers.origin;
  const host = request.headers.get?.('x-forwarded-host') || request.headers['x-forwarded-host'] || request.headers.get?.('host') || request.headers.host;
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; }
  catch { return false; }
}

export function validCsrf(request) {
  const cookieHeader = request.headers.get?.('cookie') || request.headers.cookie;
  const cookie = cookieHeader?.split(';').map((part) => part.trim()).find((part) => part.startsWith('techquiz_csrf='))?.slice('techquiz_csrf='.length);
  const header = request.headers.get?.('x-csrf-token') || request.headers['x-csrf-token'];
  if (!cookie || !header || cookie.length !== header.length) return false;
  return timingSafeEqual(Buffer.from(cookie), Buffer.from(header));
}

export function protectMutation(request) {
  return validSameOrigin(request) && validCsrf(request);
}

export function csrfFailure(request) {
  if (!validSameOrigin(request)) return true;
  const authorization = request.headers.get?.('authorization') || request.headers.authorization;
  const cookie = request.headers.get?.('cookie') || request.headers.cookie;
  if (authorization) return Boolean(cookie);
  return Boolean(cookie) && !validCsrf(request);
}
