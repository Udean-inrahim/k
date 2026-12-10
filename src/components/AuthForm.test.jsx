// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AuthForm from './AuthForm.jsx';

const signInWithPopup = vi.fn();
const getIdToken = vi.fn();
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class GoogleAuthProvider {},
  createUserWithEmailAndPassword: vi.fn(),
  sendEmailVerification: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signOut: vi.fn(),
  signInWithPopup: (...args) => signInWithPopup(...args),
}));
vi.mock('../lib/firebase.js', () => ({ auth: {} }));

describe('AuthForm Google sign-in', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    getIdToken.mockResolvedValue('firebase-token');
    signInWithPopup.mockResolvedValue({ user: { getIdToken } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ user: { id: 'user-1', email: 'learner@example.test', emailVerified: true } }), { status: 200, headers: { 'content-type': 'application/json' } })));
  });

  it('signs in with Google popup and validates backend session', async () => {
    const onAuthenticated = vi.fn();
    render(<AuthForm onClose={vi.fn()} onAuthenticated={onAuthenticated} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan dengan Google' }));

    await waitFor(() => expect(signInWithPopup).toHaveBeenCalledOnce());
    expect(signInWithPopup.mock.calls[0][0]).toEqual({});
    expect(signInWithPopup.mock.calls[0][1]).toBeInstanceOf((await import('firebase/auth')).GoogleAuthProvider);
    expect(fetch).toHaveBeenCalledWith('/api/auth/session', { headers: { authorization: 'Bearer firebase-token' } });
    expect(onAuthenticated).toHaveBeenCalledWith({ id: 'user-1', email: 'learner@example.test', emailVerified: true });
  });

  it('shows an error when redirect sign-in cannot start', async () => {
    signInWithPopup.mockRejectedValueOnce({ code: 'auth/unauthorized-domain' });
    render(<AuthForm onClose={vi.fn()} onAuthenticated={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan dengan Google' }));
    expect((await screen.findByRole('status')).textContent).toBe('Domain ini belum diizinkan di Firebase Authentication.');
  });

  it('enters the app after Google auth when local API is unavailable', async () => {
    const onAuthenticated = vi.fn();
    fetch.mockRejectedValueOnce(new Error('API offline'));
    render(<AuthForm onClose={vi.fn()} onAuthenticated={onAuthenticated} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan dengan Google' }));
    await waitFor(() => expect(onAuthenticated).toHaveBeenCalledWith({ id: undefined, email: undefined, emailVerified: undefined }));
  });

  it('allows existing login passwords shorter than registration minimum', async () => {
    const { signInWithEmailAndPassword } = await import('firebase/auth');
    signInWithEmailAndPassword.mockResolvedValueOnce({ user: { getIdToken } });
    render(<AuthForm onClose={vi.fn()} onAuthenticated={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'learner@example.test' } });
    const password = screen.getByLabelText('Kata sandi');
    expect(password.hasAttribute('minlength')).toBe(false);
    fireEvent.change(password, { target: { value: 'shortpass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Masuk ke akun' }));
    await waitFor(() => expect(signInWithEmailAndPassword).toHaveBeenCalledWith({}, 'learner@example.test', 'shortpass'));
  });

  it('keeps the minimum password length for registration', async () => {
    render(<AuthForm onClose={vi.fn()} onAuthenticated={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Buat akun' }));
    expect(screen.getByLabelText('Kata sandi').getAttribute('minlength')).toBe('12');
  });
});
