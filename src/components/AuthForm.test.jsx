// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AuthForm from './AuthForm.jsx';

const signInWithRedirect = vi.fn();
const getIdToken = vi.fn();
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class GoogleAuthProvider {},
  createUserWithEmailAndPassword: vi.fn(),
  sendEmailVerification: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signOut: vi.fn(),
  signInWithRedirect: (...args) => signInWithRedirect(...args),
}));
vi.mock('../lib/firebase.js', () => ({ auth: {} }));

describe('AuthForm Google sign-in', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    getIdToken.mockResolvedValue('firebase-token');
    signInWithRedirect.mockResolvedValue(undefined);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ user: { id: 'user-1', email: 'learner@example.test', emailVerified: true } }), { status: 200 })));
  });

  it('starts Google sign-in with a full-page redirect', async () => {
    render(<AuthForm onClose={vi.fn()} onAuthenticated={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan dengan Google' }));

    await waitFor(() => expect(signInWithRedirect).toHaveBeenCalledOnce());
    expect(signInWithRedirect.mock.calls[0][0]).toEqual({});
    expect(signInWithRedirect.mock.calls[0][1]).toBeInstanceOf((await import('firebase/auth')).GoogleAuthProvider);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('shows an error when redirect sign-in cannot start', async () => {
    signInWithRedirect.mockRejectedValueOnce({ code: 'auth/unauthorized-domain' });
    render(<AuthForm onClose={vi.fn()} onAuthenticated={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan dengan Google' }));
    expect((await screen.findByRole('status')).textContent).toBe('Domain ini belum diizinkan di Firebase Authentication.');
  });
});
