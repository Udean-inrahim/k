import { json } from '../_lib/http.js';
import { requireUser } from '../_lib/auth.js';

export default async function session(request) {
  if (request.method !== 'GET') return json(405, { error: 'Method not allowed' }, { allow: 'GET' });
  try { return json(200, { user: await requireUser(request) }); }
  catch { return json(503, { error: 'Sesi sementara tidak tersedia.' }); }
}
