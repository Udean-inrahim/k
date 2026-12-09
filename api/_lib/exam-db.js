import { getDb } from './db.js';
import { randomUUID } from 'node:crypto';

export async function createExamAttempt(userId, questions) {
  const db = getDb();
  const ids = questions.map(({ id }) => id);
  const attemptId = randomUUID();
  const rows = await db`INSERT INTO exam_attempts (id, user_id, question_ids, deadline_at) VALUES (${attemptId}, ${userId}, ${JSON.stringify(ids)}::jsonb, now() + interval '30 minutes') RETURNING id, started_at, deadline_at, status`;
  return { ...rows[0], questionIds: ids };
}

export async function loadAttempt(userId, attemptId) {
  const db = getDb();
  const rows = await db`SELECT id, question_ids, status, started_at, deadline_at, finished_at, score, correct_count, passed, elapsed_seconds FROM exam_attempts WHERE id = ${attemptId} AND user_id = ${userId}`;
  return rows[0] || null;
}

export async function saveAnswer(userId, attemptId, questionId, optionId) {
  const db = getDb();
  const rows = await db`INSERT INTO exam_attempt_answers (attempt_id, question_id, option_id) SELECT a.id, ${questionId}, ${optionId} FROM exam_attempts a JOIN users u ON u.id = a.user_id WHERE a.id = ${attemptId} AND a.user_id = ${userId} AND a.status = 'in_progress' AND a.deadline_at > now() AND u.firebase_uid IS NOT NULL AND u.email_verified_at IS NOT NULL ON CONFLICT (attempt_id, question_id) DO NOTHING RETURNING question_id`;
  return rows.length > 0;
}

export async function finalizeStoredAttempt(userId, attemptId, result, timedOut = false) {
  const db = getDb();
  const rows = await db`UPDATE exam_attempts SET status = CASE WHEN ${timedOut} OR deadline_at <= now() THEN 'timed_out' ELSE 'submitted' END, finished_at = now(), score = ${result.score}, correct_count = ${result.correctCount}, passed = ${result.passed}, elapsed_seconds = GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (now() - started_at))))::integer WHERE id = ${attemptId} AND user_id = ${userId} AND status = 'in_progress' RETURNING id, status, score, correct_count, passed, elapsed_seconds, started_at, deadline_at, finished_at`;
  return rows[0] || loadAttempt(userId, attemptId);
}

export async function listAnswers(attemptId) {
  return getDb()`SELECT question_id, option_id FROM exam_attempt_answers WHERE attempt_id = ${attemptId}`;
}
