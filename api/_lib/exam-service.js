export function selectQuestions(bank, random = Math.random) {
  const questions = [...bank];
  for (let i = questions.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  return questions.slice(0, 25);
}

export function scoreExam(questions, answers) {
  const correctCount = questions.reduce((total, question) => total + (answers[question.id] === question.answer ? 1 : 0), 0);
  const score = Math.round((correctCount / questions.length) * 100);
  return { score, correctCount, passed: score >= 70 };
}

export function isExpired(deadline, now = Date.now()) {
  return now >= new Date(deadline).getTime();
}

export function publicQuestion(question) {
  return { id: question.id, prompt: question.prompt, options: question.options };
}
