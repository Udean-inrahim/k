import { requireUser } from '../_lib/auth.js';
import { examBank } from '../_lib/exam-bank.js';
import { finalizeStoredAttempt, listAnswers, loadAttempt } from '../_lib/exam-db.js';
import { json } from '../_lib/http.js';
import { isExpired, scoreExam } from '../_lib/exam-service.js';
import { csrfFailure } from '../_lib/csrf.js';
import { vercelHandler } from '../_lib/vercel-handler.js';

async function submit(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
  if (csrfFailure(request)) return json(403, { error: 'Permintaan lintas situs ditolak.' });
  let user;
  try { user = await requireUser(request); }
  catch { return json(503, { error: 'Autentikasi sementara tidak tersedia.' }); }
  if (!user) return json(401, { error: 'Masuk untuk mengumpulkan ujian.' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Permintaan tidak valid.' }); }
  try {
    const attempt = await loadAttempt(user.id, body.attemptId);
    if (!attempt) return json(404, { error: 'Ujian tidak ditemukan.' });
    if (attempt.status !== 'in_progress') return json(200, { attemptId: attempt.id, status: attempt.status, score: attempt.score, correctCount: attempt.correct_count, passed: attempt.passed, elapsedSeconds: attempt.elapsed_seconds });
    const ids = Array.isArray(attempt.question_ids) ? attempt.question_ids : JSON.parse(attempt.question_ids);
    const questions = ids.map((id) => examBank.find((question) => question.id === id));
    const answers = await listAnswers(attempt.id);
    const result = scoreExam(questions, Object.fromEntries(answers.map((answer) => [answer.question_id, answer.option_id])));
    const timedOut = isExpired(attempt.deadline_at);
    const saved = await finalizeStoredAttempt(user.id, attempt.id, result, timedOut);
    return json(200, { attemptId: saved.id, status: saved.status, score: saved.score, correctCount: saved.correct_count, passed: saved.passed, elapsedSeconds: saved.elapsed_seconds });
  } catch { return json(503, { error: 'Hasil ujian sementara tidak dapat disimpan.' }); }
}

export default vercelHandler(submit);
