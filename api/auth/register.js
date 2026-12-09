import { getDb } from '../_lib/db.js';
import { json } from '../_lib/http.js';
import { clientAddress, allowRateLimit } from '../_lib/rate-limit.js';
import { hashPassword } from '../_lib/password.js';
import { createSession, sessionCookie } from '../_lib/session.js';
import { normalizeEmail, validEmail } from '../_lib/auth.js';

export default async function register(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
  if (!await allowRateLimit(`register:${clientAddress(request)}`, 5, 3600)) return json(429, { error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Permintaan tidak valid.' }); }
  const email = normalizeEmail(body.email);
  if (!validEmail(email) || typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 128) return json(400, { error: 'Masukkan email valid dan kata sandi 12–128 karakter.' });
  try {
    const rows = await getDb()`INSERT INTO users (email, email_normalized, password_hash) VALUES (${email}, ${email}, ${await hashPassword(body.password)}) ON CONFLICT (email_normalized) DO NOTHING RETURNING id, email, email_verified_at`;
    if (!rows.length) return json(409, { error: 'Akun dengan email ini sudah ada.' });
    const session = await createSession(rows[0].id);
    return json(201, { user: rows[0], emailVerificationRequired: true }, { 'set-cookie': sessionCookie(session.token) });
  } catch { return json(503, { error: 'Pendaftaran sementara tidak tersedia.' }); }
}
