import { json } from '../_lib/http.js';
import { protectMutation } from '../_lib/csrf.js';
import { deleteSession, parseCookies, SESSION_COOKIE, clearSessionCookie } from '../_lib/session.js';

export default async function logout(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
  if (!protectMutation(request)) return json(403, { error: 'Permintaan lintas situs ditolak.' });
  try { await deleteSession(parseCookies(request.headers.get('cookie'))[SESSION_COOKIE]); }
  catch { return json(503, { error: 'Logout sementara tidak tersedia.' }); }
  return json(200, { ok: true }, { 'set-cookie': clearSessionCookie() });
}
