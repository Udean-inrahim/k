import { useState } from 'react';
import { confirmPasswordReset } from 'firebase/auth';
import { auth } from '../lib/firebase.js';

export default function PasswordResetForm({ token, onDone }) {
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    try {
      if (!auth) throw new Error('Firebase belum dikonfigurasi.');
      await confirmPasswordReset(auth, token, password);
      setMessage('Kata sandi diperbarui. Silakan masuk kembali.');
    } catch (error) { setMessage(error.message === 'Firebase belum dikonfigurasi.' ? error.message : error?.code === 'auth/expired-action-code' ? 'Tautan reset sudah kedaluwarsa. Minta tautan baru.' : 'Tautan reset tidak valid atau kata sandi ditolak.'); }
    finally { setPending(false); }
  }

  return <div className="auth-backdrop"><section className="auth-card" role="dialog" aria-modal="true" aria-labelledby="reset-title">
    <p className="eyebrow">TECHQUIZ</p><h2 id="reset-title">Buat kata sandi baru</h2>
    <form onSubmit={submit}><label htmlFor="reset-password">Kata sandi baru</label><input id="reset-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /><button className="button-primary auth-submit" type="submit" disabled={pending}>{pending ? 'Memproses…' : 'Simpan kata sandi'}</button></form>
    {message && <p className="auth-message" role="status">{message}</p>}{message.startsWith('Kata sandi diperbarui') && <button className="button-secondary" onClick={onDone}>Masuk</button>}
  </section></div>;
}
