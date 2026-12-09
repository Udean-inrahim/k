import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../../api/_lib/password.js';
import { parseCookies, sessionCookie } from '../../api/_lib/session.js';
import { normalizeEmail } from '../../api/_lib/auth.js';

describe('password hashing', () => {
  it('verifies correct password and rejects incorrect password', async () => {
    const hash = await hashPassword('correct horse battery staple');
    await expect(verifyPassword(hash, 'correct horse battery staple')).resolves.toBe(true);
    await expect(verifyPassword(hash, 'wrong password')).resolves.toBe(false);
  });
});

describe('session cookies', () => {
  it('uses secure cookie attributes outside development', () => {
    expect(sessionCookie('token', false)).toContain('HttpOnly; Secure; SameSite=Lax');
  });

  it('parses a named cookie without matching a substring', () => {
    expect(parseCookies('not_session=x; techquiz_session=abc').techquiz_session).toBe('abc');
  });
});

describe('normalizeEmail', () => {
  it('trims and lowercases email', () => {
    expect(normalizeEmail('  Student@Example.com ')).toBe('student@example.com');
  });
});
