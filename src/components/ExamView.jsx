import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock3 } from 'lucide-react';
import { apiRequest } from '../lib/api.js';

function remaining(deadline) {
  return Math.max(0, Math.ceil((new Date(deadline).getTime() - Date.now()) / 1000));
}

export default function ExamView({ exam, onExit, onComplete }) {
  const [answers, setAnswers] = useState(exam.answers || {});
  const [index, setIndex] = useState(0);
  const [seconds, setSeconds] = useState(() => remaining(exam.deadlineAt));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const question = exam.questions[index];
  const selectedCount = useMemo(() => Object.keys(answers).length, [answers]);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds(remaining(exam.deadlineAt)), 1000);
    return () => window.clearInterval(timer);
  }, [exam.deadlineAt]);

  async function submit() {
    setPending(true);
    setError('');
    try {
      const result = await apiRequest('/api/exams/submit', { method: 'POST', body: { attemptId: exam.attemptId } });
      onComplete(result);
    } catch (submitError) { setError(submitError.message); }
    finally { setPending(false); }
  }

  useEffect(() => {
    if (!seconds) submit();
  }, [seconds]); // eslint-disable-line react-hooks/exhaustive-deps

  async function choose(optionId) {
    if (answers[question.id] || pending) return;
    setPending(true);
    setError('');
    try {
      await apiRequest('/api/exams/answer', { method: 'POST', body: { attemptId: exam.attemptId, questionId: question.id, optionId } });
      setAnswers((current) => ({ ...current, [question.id]: optionId }));
    } catch (answerError) { setError(answerError.message); }
    finally { setPending(false); }
  }

  return <section className="play-area wrap exam-view">
    <button className="back-link" onClick={onExit}><ArrowLeft size={17} /> Keluar ujian</button>
    <div className="game-panel">
      <div className="game-head"><div><p className="eyebrow">UJIAN ALGORITMA</p><h1>Ujian logika algoritma</h1></div><span className="exam-clock" aria-live="polite"><Clock3 size={18} /> {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</span></div>
      <div className="question-progress"><span>Soal {index + 1} dari {exam.questions.length} · {selectedCount} tersimpan</span><div><i style={{ width: `${((index + 1) / exam.questions.length) * 100}%` }} /></div></div>
      <div className="question-card"><div className="question-number">{String(index + 1).padStart(2, '0')}</div><h2>{question.prompt}</h2><div className="answer-list">{question.options.map((option) => <button key={option.id} className={`answer-option ${answers[question.id] === option.id ? 'answer-selected' : ''}`} disabled={Boolean(answers[question.id]) || pending} aria-pressed={answers[question.id] === option.id} onClick={() => choose(option.id)}><span className="option-letter">{option.id.toUpperCase()}</span><span>{option.label}</span>{answers[question.id] === option.id && <span>Dipilih</span>}</button>)}</div></div>
      {error && <p className="auth-message" role="alert">{error} <button onClick={() => window.location.reload()}>Muat ulang</button></p>}
      <div className="exam-actions"><button className="button-secondary" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>Sebelumnya</button><button className="button-secondary" disabled={index === exam.questions.length - 1} onClick={() => setIndex((value) => value + 1)}>Berikutnya</button><button className="button-primary" disabled={pending} onClick={() => { if (window.confirm('Kumpulkan ujian sekarang? Jawaban tidak bisa diubah.')) submit(); }}>{pending ? 'Menyimpan…' : 'Kumpulkan ujian'}</button></div>
    </div>
  </section>;
}
