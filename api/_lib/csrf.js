import { timingSafeEqual } from 'node:crypto';

export function validSameOrigin(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; }
  catch { return false; }
}

export function validCsrf(request) {
  const cookie = request.headers.get('cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith('techquiz_csrf='))?.slice('techquiz_csrf='.length);
  const header = request.headers.get('x-csrf-token');
  if (!cookie || !header || cookie.length !== header.length) return false;
  return timingSafeEqual(Buffer.from(cookie), Buffer.from(header));
}

export function protectMutation(request) {
  return validSameOrigin(request) && validCsrf(request);
}
