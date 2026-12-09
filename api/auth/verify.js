import { getDb } from '../_lib/db.js';
import { json } from '../_lib/http.js';
import { tokenHash } from '../_lib/auth.js';

export default async function verify(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Token tidak valid.' }); }
  if (typeof body.token !== 'string') return json(400, { error: 'Token tidak valid.' });
  try {
    const rows = await getDb()`DELETE FROM email_verification_tokens WHERE token_hash = ${tokenHash(body.token)} AND expires_at > now() RETURNING user_id`;
    if (!rows.length) return json(400, { error: 'Tautan verifikasi tidak valid atau sudah kedaluwarsa.' });
    const result = await getDb()`UPDATE users SET email_verified_at = now(), updated_at = now() WHERE id = ${rows[0].user_id} RETURNING id, email, email_verified_at`;
    return json(200, { user: result[0] });
  } catch { return json(503, { error: 'Verifikasi sementara tidak tersedia.' }); }
}
