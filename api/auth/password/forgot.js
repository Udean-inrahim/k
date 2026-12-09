import { randomBytes } from 'node:crypto';
import { getDb } from '../../_lib/db.js';
import { json } from '../../_lib/http.js';
import { normalizeEmail, tokenHash } from '../../_lib/auth.js';
import { sendTransactionalEmail } from '../../_lib/email.js';
import { allowRateLimit, clientAddress } from '../../_lib/rate-limit.js';

export default async function forgot(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
  if (!await allowRateLimit(`forgot:${clientAddress(request)}`, 5, 3600)) return json(200, { message: 'Jika email terdaftar, tautan reset akan dikirim.' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Permintaan tidak valid.' }); }
  if (typeof body.email !== 'string') return json(400, { error: 'Email tidak valid.' });
  const message = { message: 'Jika email terdaftar, tautan reset akan dikirim.' };
  try {
    const rows = await getDb()`SELECT id, email FROM users WHERE email_normalized = ${normalizeEmail(body.email)}`;
    if (rows[0]) {
      const token = randomBytes(32).toString('base64url');
      await getDb()`INSERT INTO password_reset_tokens (token_hash, user_id, expires_at) VALUES (${tokenHash(token)}, ${rows[0].id}, ${new Date(Date.now() + 30 * 60 * 1000).toISOString()})`;
      const origin = process.env.APP_ORIGIN || 'http://localhost:5173';
      try { await sendTransactionalEmail({ to: rows[0].email, subject: 'Reset kata sandi TechQuiz', text: `Reset kata sandi: ${origin}/?reset=${encodeURIComponent(token)}` }); }
      catch { return json(503, { error: 'Layanan email belum dikonfigurasi.' }); }
    }
    return json(200, message);
  } catch { return json(503, { error: 'Reset kata sandi sementara tidak tersedia.' }); }
}
