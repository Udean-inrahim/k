import { requireUser } from '../_lib/auth.js';
import { examBank } from '../_lib/exam-bank.js';
import { selectQuestions, publicQuestion } from '../_lib/exam-service.js';
import { createExamAttempt } from '../_lib/exam-db.js';
import { json } from '../_lib/http.js';
import { getDb } from '../_lib/db.js';
import { csrfFailure } from '../_lib/csrf.js';
import { vercelHandler } from '../_lib/vercel-handler.js';

async function attempts(request) {
  let user;
  try { user = await requireUser(request); }
  catch { return json(503, { error: 'Autentikasi sementara tidak tersedia.' }); }
  if (!user) return json(401, { error: 'Masuk untuk mengikuti ujian.' });
  try {
    if (request.method === 'GET') {
      const rows = await getDb()`SELECT id, status, score, correct_count, passed, elapsed_seconds, started_at, deadline_at, finished_at FROM exam_attempts WHERE user_id = ${user.id} ORDER BY created_at DESC LIMIT 50`;
      return json(200, { attempts: rows });
    }
    if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'GET, POST' });
    if (csrfFailure(request)) return json(403, { error: 'Permintaan lintas situs ditolak.' });
    if (!user.firebase_uid || !user.emailVerified) return json(403, { error: 'Verifikasi email sebelum memulai ujian.' });
    const active = await getDb()`SELECT id FROM exam_attempts WHERE user_id = ${user.id} AND status = 'in_progress' AND deadline_at > now() LIMIT 1`;
    if (active[0]) return json(409, { error: 'Selesaikan ujian yang sedang berlangsung.', attemptId: active[0].id });
    const questions = selectQuestions(examBank);
    const attempt = await createExamAttempt(user.id, questions);
    return json(201, { attemptId: attempt.id, startedAt: attempt.started_at, deadlineAt: attempt.deadline_at, questions: questions.map(publicQuestion) });
  } catch { return json(503, { error: 'Ujian sementara tidak tersedia.' }); }
}

export default vercelHandler(attempts);
