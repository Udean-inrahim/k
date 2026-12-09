import { describe, expect, it } from 'vitest';
import { scoreExam, selectQuestions, isExpired, publicQuestion } from '../../api/_lib/exam-service.js';

describe('exam service', () => {
  it('selects exactly 25 questions', () => {
    const questions = Array.from({ length: 30 }, (_, i) => ({ id: `q${i}`, prompt: `Q${i}`, options: ['a', 'b'], answer: 'a' }));
    expect(selectQuestions(questions, () => 0.5)).toHaveLength(25);
  });

  it('scores only submitted valid option IDs and returns score from 0 to 100', () => {
    const questions = [{ id: 'q1', options: [{ id: 'a' }, { id: 'b' }], answer: 'a' }];
    expect(scoreExam(questions, { q1: 'a' })).toEqual({ score: 100, correctCount: 1, passed: true });
    expect(scoreExam(questions, { q1: 'b' })).toEqual({ score: 0, correctCount: 0, passed: false });
  });

  it('treats deadline as expired at the exact deadline', () => {
    expect(isExpired('2026-12-09T12:00:00.000Z', Date.parse('2026-12-09T12:00:00.000Z'))).toBe(true);
  });

  it('does not expose answer keys in public questions', () => {
    expect(publicQuestion({ id: 'q1', prompt: 'Prompt', options: [{ id: 'a', label: 'A' }], answer: 'a' }))
      .toEqual({ id: 'q1', prompt: 'Prompt', options: [{ id: 'a', label: 'A' }] });
  });
});
