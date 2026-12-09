import { randomUUID } from 'node:crypto';
import { requireUser } from '../_lib/auth.js';
import { examBank } from '../_lib/exam-bank.js';
import { loadAttempt } from '../_lib/exam-db.js';
import { json } from '../_lib/http.js';
import { publicQuestion } from '../_lib/exam-service.js';
import { getDb } from '../_lib/db.js';
import { vercelHandler } from '../_lib/vercel-handler.js';

async function attempt(request) {
  if (request.method !== 'GET') return json(405, { error: 'Method not allowed' }, { allow: 'GET' });
  let user;
  try { user = await requireUser(request); }
  catch { return json(503, { error: 'Autentikasi sementara tidak tersedia.' }); }
  if (!user) return json(401, { error: 'Masuk untuk melihat ujian.' });
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json(400, { error: 'ID ujian tidak valid.' });
  try {
    const stored = await loadAttempt(user.id, id);
    if (!stored) return json(404, { error: 'Ujian tidak ditemukan.' });
    const questionIds = Array.isArray(stored.question_ids) ? stored.question_ids : JSON.parse(stored.question_ids);
    const questions = questionIds.map((qid) => examBank.find(({ id: questionId }) => questionId === qid)).filter(Boolean);
    const answers = await getDb()`SELECT question_id, option_id FROM exam_attempt_answers WHERE attempt_id = ${id}`;
    return json(200, { attemptId: stored.id, status: stored.status, startedAt: stored.started_at, deadlineAt: stored.deadline_at, questions: questions.map(publicQuestion), answers: Object.fromEntries(answers.map((answer) => [answer.question_id, answer.option_id])), result: stored.status === 'in_progress' ? null : { score: stored.score, correctCount: stored.correct_count, passed: stored.passed, elapsedSeconds: stored.elapsed_seconds } });
  } catch { return json(503, { error: 'Ujian sementara tidak tersedia.' }); }
}

export default vercelHandler(attempt);
