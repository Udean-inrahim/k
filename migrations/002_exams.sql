CREATE TABLE IF NOT EXISTS exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_ids JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'timed_out')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deadline_at TIMESTAMPTZ NOT NULL,
  finished_at TIMESTAMPTZ,
  score INTEGER CHECK (score BETWEEN 0 AND 100),
  correct_count INTEGER CHECK (correct_count BETWEEN 0 AND 25),
  passed BOOLEAN,
  elapsed_seconds INTEGER CHECK (elapsed_seconds >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS exam_attempts_user_created_idx ON exam_attempts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS exam_attempt_answers (
  attempt_id UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  option_id TEXT NOT NULL,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (attempt_id, question_id)
);
