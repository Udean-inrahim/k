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
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ user: { id: 'user-1', email: 'learner@example.test', emailVerified: true } }), { status: 200 })));
  });

  it('signs in with Google and passes verified identity to app', async () => {
    const onAuthenticated = vi.fn();
    render(<AuthForm onClose={vi.fn()} onAuthenticated={onAuthenticated} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan dengan Google' }));

    await waitFor(() => expect(onAuthenticated).toHaveBeenCalledWith({ id: 'user-1', email: 'learner@example.test', emailVerified: true }));
    expect(signInWithPopup).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith('/api/auth/session', { headers: { authorization: 'Bearer firebase-token' } });
  });

  it('shows a useful message when Google popup is cancelled or blocked', async () => {
    signInWithPopup.mockRejectedValueOnce({ code: 'auth/popup-blocked' });
    render(<AuthForm onClose={vi.fn()} onAuthenticated={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan dengan Google' }));
    expect((await screen.findByRole('status')).textContent).toBe('Jendela login Google diblokir. Izinkan popup lalu coba lagi.');
  });
});
