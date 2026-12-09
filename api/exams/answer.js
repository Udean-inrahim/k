import { requireUser } from '../_lib/auth.js';
import { examBank } from '../_lib/exam-bank.js';
import { saveAnswer, loadAttempt } from '../_lib/exam-db.js';
import { json } from '../_lib/http.js';
import { csrfFailure } from '../_lib/csrf.js';
import { vercelHandler } from '../_lib/vercel-handler.js';

async function answer(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
  if (csrfFailure(request)) return json(403, { error: 'Permintaan lintas situs ditolak.' });
  let user;
  try { user = await requireUser(request); }
  catch { return json(503, { error: 'Autentikasi sementara tidak tersedia.' }); }
  if (!user) return json(401, { error: 'Masuk untuk menjawab ujian.' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Jawaban tidak valid.' }); }
  const question = examBank.find(({ id }) => id === body.questionId);
  if (!question || !question.options.some(({ id }) => id === body.optionId)) return json(400, { error: 'Pilihan jawaban tidak valid.' });
  try {
    const attempt = await loadAttempt(user.id, body.attemptId);
    if (!attempt) return json(404, { error: 'Ujian tidak ditemukan.' });
    const ids = Array.isArray(attempt.question_ids) ? attempt.question_ids : JSON.parse(attempt.question_ids);
    if (!ids.includes(body.questionId)) return json(400, { error: 'Soal tidak termasuk ujian ini.' });
    if (attempt.status !== 'in_progress') return json(409, { error: 'Ujian sudah dikunci.' });
    if (Date.now() >= new Date(attempt.deadline_at).getTime()) return json(409, { error: 'Waktu ujian habis.' });
    const saved = await saveAnswer(user.id, body.attemptId, body.questionId, body.optionId);
    return saved ? json(200, { saved: true }) : json(409, { error: 'Jawaban soal ini sudah tersimpan atau ujian berakhir.' });
  } catch { return json(503, { error: 'Jawaban sementara tidak dapat disimpan.' }); }
}

export default vercelHandler(answer);
