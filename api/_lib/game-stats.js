import { csrfFailure } from './csrf.js';
import { json } from './http.js';

export function createGameStatsHandler({ requireUser, getDb }) {
  return async function gameStats(request) {
    if (!['GET', 'POST', 'DELETE'].includes(request.method)) return json(405, { error: 'Method not allowed' }, { allow: 'GET, POST, DELETE' });
    if (request.method !== 'GET' && csrfFailure(request)) return json(403, { error: 'Permintaan lintas situs ditolak.' });

    let user;
    try { user = await requireUser(request); }
    catch { return json(503, { error: 'Statistik sementara tidak tersedia.' }); }
    if (!user) return json(401, { error: 'Masuk untuk melihat statistik.' });

    try {
      const db = getDb();
      if (request.method === 'GET') {
        const rows = await db`SELECT best_score, rounds_played FROM game_stats WHERE user_id = ${user.id}`;
        return json(200, { best: rows[0]?.best_score ?? 0, played: rows[0]?.rounds_played ?? 0 });
      }
      if (request.method === 'DELETE') {
        await db`DELETE FROM game_stats WHERE user_id = ${user.id}`;
        return json(200, { best: 0, played: 0 });
      }

      let body;
      try { body = await request.json(); } catch { return json(400, { error: 'Skor tidak valid.' }); }
      if (!Number.isSafeInteger(body?.score) || body.score < 0 || body.score > 2500) return json(400, { error: 'Skor tidak valid.' });
      const rows = await db`
        INSERT INTO game_stats (user_id, best_score, rounds_played)
        VALUES (${user.id}, ${body.score}, 1)
        ON CONFLICT (user_id) DO UPDATE SET
          best_score = GREATEST(game_stats.best_score, EXCLUDED.best_score),
          rounds_played = game_stats.rounds_played + 1,
          updated_at = now()
        RETURNING best_score, rounds_played
      `;
      return json(200, { best: rows[0].best_score, played: rows[0].rounds_played });
    } catch { return json(503, { error: 'Statistik sementara tidak tersedia.' }); }
  };
}
