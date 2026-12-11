import { requireUserOrNull } from '../_lib/auth.js';
import { authorizationHeader } from '../_lib/firebase-admin.js';
import { json } from '../_lib/http.js';
import { vercelHandler } from '../_lib/vercel-handler.js';

async function session(request) {
  if (request.method !== 'GET') return json(405, { error: 'Method not allowed' }, { allow: 'GET' });
  if (!authorizationHeader(request)) return json(200, { user: null });
  try {
    const user = await requireUserOrNull(request);
    if (!user) return json(401, { error: 'Token Firebase tidak valid atau kedaluwarsa.' });
    return json(200, { user: { id: user.id, email: user.email, emailVerified: user.emailVerified } });
  } catch {
    return json(503, { error: 'Sesi sementara tidak tersedia.' });
  }
}

export default vercelHandler(session);
