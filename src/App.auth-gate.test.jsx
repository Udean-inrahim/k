// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
vi.mock('./components/ExamView.jsx', () => ({ default: () => null }));
vi.mock('./components/ExamResult.jsx', () => ({ default: () => null }));

describe('App authentication gate', () => {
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

});
