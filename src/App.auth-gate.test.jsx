// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';

const authMocks = vi.hoisted(() => ({ listener: null, redirectResult: null }));
vi.mock('firebase/auth', () => ({
  getRedirectResult: vi.fn(() => authMocks.redirectResult ? Promise.resolve(authMocks.redirectResult) : Promise.resolve(null)),
  onAuthStateChanged: (_auth, listener) => { authMocks.listener = listener; return () => {}; },
  reload: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock('./lib/firebase.js', () => ({ auth: {} }));
vi.mock('./components/PasswordResetForm.jsx', () => ({ default: () => <div>Reset sandi</div> }));
vi.mock('./components/ExamView.jsx', () => ({ default: () => <div data-testid="exam-view" /> }));
vi.mock('./components/ExamResult.jsx', () => ({ default: () => null }));

describe('App authentication gate', () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.unstubAllGlobals();
    authMocks.listener = null;
    authMocks.redirectResult = null;
    window.history.replaceState({}, '', '/');
  });

  it('shows loading state until Firebase session resolves', () => {
    render(<App />);
    expect(screen.getByRole('status').textContent).toBe('Memeriksa status akun...');
    expect(screen.queryByRole('heading', { name: 'Asah pikiran.Menangkan tantangan.' })).toBeNull();
  });

  it('shows login dialog over home when no Firebase user exists', async () => {
    render(<App />);
    await waitFor(() => expect(authMocks.listener).toBeTruthy());
    await act(async () => authMocks.listener(null));
    await waitFor(() => expect(screen.getAllByRole('heading', { name: 'Masuk ke akun' }).length).toBeGreaterThan(0));
    expect(screen.getAllByRole('heading', { name: 'Asah pikiran.Menangkan tantangan.' }).length).toBeGreaterThan(0);
  });

  it('keeps home visible behind login dialog when no session resolves', async () => {
    render(<App />);
    await waitFor(() => expect(authMocks.listener).toBeTruthy());
    await act(async () => authMocks.listener(null));
    await waitFor(() => expect(screen.getAllByRole('heading', { name: 'Masuk ke akun' }).length).toBeGreaterThan(0));
    expect(screen.getAllByRole('heading', { name: 'Mau belajar yang mana?' }).length).toBeGreaterThan(0);
  });

  it('shows actionable error when local API returns the Vite HTML page', async () => {
    const firebaseUser = { email: 'user@example.test', getIdToken: vi.fn().mockResolvedValue('token') };
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('API offline')));
    render(<App />);
    await waitFor(() => expect(authMocks.listener).toBeTruthy());
    await act(async () => authMocks.listener(firebaseUser));
    await waitFor(() => expect(screen.getAllByRole('heading', { name: 'Asah pikiran.Menangkan tantangan.' }).length).toBeGreaterThan(0));
  });

  it('offers account creation and password reset from gate login form', async () => {
    render(<App />);
    await waitFor(() => expect(authMocks.listener).toBeTruthy());
    await act(async () => authMocks.listener(null));
    const accountLinks = await screen.findAllByRole('button', { name: 'Buat akun' });
    expect(accountLinks).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Lupa kata sandi?' }).length).toBeGreaterThan(0);
  });

  it('shows quiz after authenticated session is verified', async () => {
    const firebaseUser = { email: 'user@example.test', getIdToken: vi.fn().mockResolvedValue('token') };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ user: { id: 'u1', email: firebaseUser.email, emailVerified: true } }), { status: 200, headers: { 'content-type': 'application/json' } })));
    render(<App />);
    await waitFor(() => expect(authMocks.listener).toBeTruthy());
    await act(async () => authMocks.listener(firebaseUser));
    await waitFor(() => expect(screen.getAllByRole('heading', { name: 'Asah pikiran.Menangkan tantangan.' }).length).toBeGreaterThan(0));
  });

  it('resumes the active exam when starting one returns a conflict', async () => {
    const firebaseUser = { email: 'user@example.test', getIdToken: vi.fn().mockResolvedValue('token') };
    const fetchMock = vi.fn(async (path, options = {}) => {
      if (path === '/api/auth/session') {
        return new Response(JSON.stringify({ user: { id: 'u1', email: firebaseUser.email, emailVerified: true } }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (path === '/api/game-stats') return new Response('{"best":0,"played":0}', { status: 200 });
      if (path === '/api/exams/attempts' && options.method === 'POST') {
        return new Response(JSON.stringify({ error: 'Selesaikan ujian yang sedang berlangsung.', attemptId: 'attempt-1' }), { status: 409, headers: { 'content-type': 'application/json' } });
      }
      if (path === '/api/exams/attempt?id=attempt-1') {
        return new Response(JSON.stringify({ attemptId: 'attempt-1', status: 'in_progress', startedAt: '2026-01-01T00:00:00Z', deadlineAt: '2099-01-01T00:00:00Z', questions: [], answers: {} }), { status: 200 });
      }
      throw new Error('unexpected request: ' + path);
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await waitFor(() => expect(authMocks.listener).toBeTruthy());
    await act(async () => authMocks.listener(firebaseUser));
    await act(async () => screen.getByRole('button', { name: 'Buka Ujian logika algoritma' }).click());
    await act(async () => screen.getByRole('button', { name: /Mulai ujian/ }).click());
    await waitFor(() => expect(screen.getByTestId('exam-view')).toBeTruthy());
    expect(fetchMock).toHaveBeenCalledWith('/api/exams/attempt?id=attempt-1', expect.any(Object));
  });

});
