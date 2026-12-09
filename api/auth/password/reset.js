import { getDb } from '../../_lib/db.js';
import { json } from '../../_lib/http.js';
import { hashPassword } from '../../_lib/password.js';
import { tokenHash } from '../../_lib/auth.js';

export default async function reset(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Permintaan tidak valid.' }); }
  if (typeof body.token !== 'string' || typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 128) return json(400, { error: 'Tautan atau kata sandi tidak valid.' });
  try {
    const rows = await getDb()`DELETE FROM password_reset_tokens WHERE token_hash = ${tokenHash(body.token)} AND expires_at > now() RETURNING user_id`;
    if (!rows.length) return json(400, { error: 'Tautan reset tidak valid atau sudah kedaluwarsa.' });
    await getDb()`UPDATE users SET password_hash = ${await hashPassword(body.password)}, updated_at = now() WHERE id = ${rows[0].user_id}`;
    await getDb()`DELETE FROM sessions WHERE user_id = ${rows[0].user_id}`;
    return json(200, { ok: true });
  } catch { return json(503, { error: 'Reset kata sandi sementara tidak tersedia.' }); }
}
