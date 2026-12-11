import { useState } from 'react';
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendEmailVerification, signInWithEmailAndPassword, sendPasswordResetEmail, signInWithPopup, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase.js';

export default function AuthForm({ onClose, onAuthenticated, persistent = false }) {
  const [view, setView] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setMessage('');
    try {
      if (!auth) throw new Error('Firebase belum dikonfigurasi.');
      if (view === 'forgot') {
        await sendPasswordResetEmail(auth, email);
        setMessage('Jika akun terdaftar, email reset kata sandi akan dikirim.');
      } else if (view === 'register') {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(credential.user);
        await signOut(auth);
        setVerificationPending(true);
        setMessage('Akun dibuat. Periksa email dan verifikasi alamat sebelum mengikuti ujian.');
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        const token = await credential.user.getIdToken();
        const response = await fetch('/api/auth/session', { headers: { authorization: 'Bearer ' + token } });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Login belum dapat diverifikasi.');
        onAuthenticated(result.user || { id: credential.user.uid, email: credential.user.email, emailVerified: credential.user.emailVerified });
        if (onClose) onClose();
      }
    } catch (error) {
      const code = error?.code || '';
      const messages = {
        'auth/email-already-in-use': 'Email sudah digunakan.',
        'auth/invalid-email': 'Format email tidak valid.',
        'auth/weak-password': 'Pilih kata sandi yang lebih kuat.',
        'auth/invalid-credential': 'Email atau kata sandi tidak cocok.',
        'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.',
        'auth/network-request-failed': 'Koneksi gagal. Periksa internet lalu coba lagi.',
      };
      setMessage(error.message === 'Firebase belum dikonfigurasi.' ? error.message : messages[code] || 'Permintaan akun gagal. Periksa koneksi dan konfigurasi Firebase.');
    }
    finally { setPending(false); }
  }

  async function signInWithGoogle() {
    setPending(true);
    setMessage('');
    try {
      if (!auth) throw new Error('Firebase belum dikonfigurasi.');
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      const fallbackUser = { id: credential.user.uid, email: credential.user.email, emailVerified: credential.user.emailVerified };
      onAuthenticated(fallbackUser);
      if (onClose) onClose();
      try {
        const token = await credential.user.getIdToken(true);
        const response = await fetch('/api/auth/session', { headers: { authorization: 'Bearer ' + token } });
        if ((response.headers.get('content-type') || '').includes('application/json') && response.ok) {
          const result = await response.json();
          if (result.user) onAuthenticated(result.user);
        }
      } catch {
        setMessage('Login berhasil. Server API belum tersedia; progres dan fitur ujian akun belum dapat digunakan.');
      }
    } catch (error) {
      if (auth?.currentUser) {
        onAuthenticated({ id: auth.currentUser.uid, email: auth.currentUser.email, emailVerified: auth.currentUser.emailVerified });
        if (onClose) onClose();
        setMessage('Login berhasil. Sebagian fitur akun belum tersedia karena server API tidak dapat dihubungi.');
        return;
      }
      const messages = {
        'auth/unauthorized-domain': 'Domain ini belum diizinkan di Firebase Authentication.',
        'auth/popup-closed-by-user': 'Jendela login Google ditutup sebelum selesai.',
        'auth/popup-blocked': 'Browser memblokir jendela login. Izinkan popup lalu coba lagi.',
        'auth/cancelled-popup-request': 'Permintaan login Google dibatalkan. Coba lagi.',
      };
      setMessage(error.message === 'Firebase belum dikonfigurasi.' ? error.message : messages[error?.code] || error.message || 'Login Google gagal. Coba lagi.');
    } finally { setPending(false); }
  }

  const title = view === 'login' ? 'Masuk ke akun' : view === 'register' ? 'Buat akun' : 'Reset kata sandi';
  return <div className={persistent ? 'auth-backdrop auth-backdrop-persistent' : 'auth-backdrop'} role="presentation" onMouseDown={(event) => { if (!persistent && event.target === event.currentTarget) onClose(); }}>
    <section className="auth-card" role={persistent ? undefined : 'dialog'} aria-modal={persistent ? undefined : true} aria-labelledby="auth-title">
      {!persistent && <button className="auth-close" type="button" onClick={onClose} aria-label="Tutup">×</button>}
      <p className="eyebrow">TECHQUIZ</p><h2 id="auth-title">{title}</h2>
      <form onSubmit={submit}>
        <label htmlFor="auth-email">Email</label><input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        {view !== 'forgot' && <><label htmlFor="auth-password">Kata sandi</label><input id="auth-password" type="password" minLength={view === 'register' ? 12 : undefined} maxLength={128} autoComplete={view === 'register' ? 'new-password' : 'current-password'} required value={password} onChange={(event) => setPassword(event.target.value)} />{view === 'register' && <small>Gunakan sedikitnya 12 karakter.</small>}</>}
        <button className="button-primary auth-submit" type="submit" disabled={pending}>{pending ? 'Memproses…' : title}</button>
      </form>
      {view !== 'forgot' && <><div className="auth-divider"><span>atau</span></div><button className="google-signin" type="button" onClick={signInWithGoogle} disabled={pending}><span className="google-mark" aria-hidden="true">G</span>Lanjutkan dengan Google</button></>}
      {message && <p className="auth-message" role="status">{message}</p>}
      {verificationPending && <button type="button" onClick={async () => {
        setPending(true);
        try {
          if (!auth) throw new Error('Firebase belum dikonfigurasi.');
          const credential = await signInWithEmailAndPassword(auth, email, password);
          await sendEmailVerification(credential.user);
          await signOut(auth);
          setMessage('Email verifikasi dikirim ulang. Periksa kotak masuk.');
        } catch (error) { setMessage(error.message === 'Firebase belum dikonfigurasi.' ? error.message : 'Masuk kembali setelah memverifikasi email.'); }
        finally { setPending(false); }
      }}>Kirim ulang email verifikasi</button>}
      <div className="auth-links">
        {view === 'login' && <><button type="button" onClick={() => setView('register')}>Buat akun</button><button type="button" onClick={() => setView('forgot')}>Lupa kata sandi?</button></>}
        {view !== 'login' && <button type="button" onClick={() => setView('login')}>Kembali ke login</button>}
      </div>
    </section>
  </div>;
}
