import { getDb } from '../_lib/db.js';
import { json } from '../_lib/http.js';
import { clientAddress, allowRateLimit } from '../_lib/rate-limit.js';
import { hashPassword } from '../_lib/password.js';
import { normalizeEmail, tokenHash, validEmail } from '../_lib/auth.js';
import { randomBytes } from 'node:crypto';
import { sendTransactionalEmail } from '../_lib/email.js';

const appOrigin = () => process.env.APP_ORIGIN || 'http://localhost:5173';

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
    const token = randomBytes(32).toString('base64url');
    await getDb()`INSERT INTO email_verification_tokens (token_hash, user_id, expires_at) VALUES (${tokenHash(token)}, ${rows[0].id}, ${new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()})`;
    try {
      await sendTransactionalEmail({ to: email, subject: 'Verifikasi akun TechQuiz', text: `Verifikasi akun: ${appOrigin()}/?verify=${encodeURIComponent(token)}`, html: `<p><a href="${appOrigin()}/?verify=${encodeURIComponent(token)}">Verifikasi akun TechQuiz</a></p>` });
    } catch {
      await getDb()`DELETE FROM users WHERE id = ${rows[0].id}`;
      return json(503, { error: 'Email verifikasi belum dapat dikirim. Coba lagi nanti.' });
    }
    return json(201, { user: rows[0], emailVerificationRequired: true });
  } catch { return json(503, { error: 'Pendaftaran sementara tidak tersedia.' }); }
}
