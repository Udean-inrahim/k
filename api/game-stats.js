import { requireUser } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { createGameStatsHandler } from './_lib/game-stats.js';
import { vercelHandler } from './_lib/vercel-handler.js';

export default vercelHandler(createGameStatsHandler({ requireUser, getDb }));
