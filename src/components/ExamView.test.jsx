import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ExamView from './ExamView.jsx';

// @vitest-environment jsdom

vi.mock('../lib/api.js', () => ({ apiRequest: vi.fn() }));
import { apiRequest } from '../lib/api.js';

describe('ExamView', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); });

  it('saves a selected answer without showing whether it is correct', async () => {
    apiRequest.mockResolvedValue({ saved: true });
    const onComplete = vi.fn();
    render(<ExamView exam={{ attemptId: 'id', deadlineAt: new Date(Date.now() + 60000).toISOString(), questions: [{ id: 'q1', prompt: 'Question', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }] }} onExit={vi.fn()} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: /A/ }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/api/exams/answer', expect.objectContaining({ method: 'POST' })));
    expect(screen.queryByText(/tepat|benar|salah/i)).toBeNull();
    expect(onComplete).not.toHaveBeenCalled();
  });
});
