import { getDb } from '../_lib/db.js';
import { json } from '../_lib/http.js';
import { clientAddress, allowRateLimit } from '../_lib/rate-limit.js';
import { verifyPassword } from '../_lib/password.js';
import { createSession, sessionCookie } from '../_lib/session.js';
import { normalizeEmail } from '../_lib/auth.js';

export default async function login(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
  if (!await allowRateLimit(`login:${clientAddress(request)}`, 10, 900)) return json(429, { error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Permintaan tidak valid.' }); }
  if (typeof body.email !== 'string' || typeof body.password !== 'string') return json(400, { error: 'Email dan kata sandi wajib diisi.' });
  try {
    const rows = await getDb()`SELECT id, email, password_hash, email_verified_at FROM users WHERE email_normalized = ${normalizeEmail(body.email)}`;
    if (!rows[0] || !await verifyPassword(rows[0].password_hash, body.password)) return json(401, { error: 'Email atau kata sandi tidak cocok.' });
    const session = await createSession(rows[0].id);
    return json(200, { user: { id: rows[0].id, email: rows[0].email, email_verified_at: rows[0].email_verified_at } }, { 'set-cookie': sessionCookie(session.token) });
  } catch { return json(503, { error: 'Login sementara tidak tersedia.' }); }
}
