import { describe, expect, it } from 'vitest';
import { vi } from 'vitest';
const db = vi.fn();
vi.mock('../../api/_lib/db.js', () => ({ getDb: () => db }));
import { normalizeEmail } from '../../api/_lib/auth.js';
import { resolveFirebaseUser } from '../../api/_lib/firebase-users.js';

describe('normalizeEmail', () => {
  it('trims and lowercases email', () => {
    expect(normalizeEmail('  Student@Example.com ')).toBe('student@example.com');
  });
});

describe('resolveFirebaseUser', () => {
  it('creates distinct Firebase identities and never resolves identity by matching email', async () => {
    db.mockResolvedValueOnce([{ id: 'firebase-user-id', firebase_uid: 'firebase-uid', email: 'legacy@example.com', email_verified_at: null }]);
    db.mockClear();
    await expect(resolveFirebaseUser({ uid: 'firebase-uid', email: 'legacy@example.com', emailVerified: false }))
      .resolves.toMatchObject({ id: 'firebase-user-id', firebase_uid: 'firebase-uid' });
    const query = db.mock.calls[0][0].join('?');
    expect(query).toContain('ON CONFLICT (firebase_uid)');
    expect(query).not.toContain('ON CONFLICT (email_normalized)');
  });

  it('uses Firebase UID as the only upsert identity key', async () => {
    db.mockResolvedValueOnce([{ id: 'firebase-user-id', firebase_uid: 'firebase-uid' }]);
    await resolveFirebaseUser({ uid: 'firebase-uid', email: 'user@example.test', emailVerified: false });
    const sql = db.mock.calls.at(-1)[0].join('?');
    expect(sql).toContain('ON CONFLICT (firebase_uid)');
    expect(sql).not.toMatch(/ON CONFLICT\s*\(\s*email_normalized/i);
  });

  it('inserts one value per Firebase user column', async () => {
    db.mockResolvedValueOnce([{ id: 'firebase-user-id', firebase_uid: 'firebase-uid' }]);
    await resolveFirebaseUser({ uid: 'firebase-uid', email: 'user@example.test', emailVerified: false });
    const sql = db.mock.calls.at(-1)[0].join('?');
    expect(sql).toMatch(/INSERT INTO users \(email, email_normalized, email_verified_at, firebase_uid\)\s+VALUES \(\?, \?, \?, \?\)/);
  });

  it('requires Firebase UID and never resolves identity by matching email', async () => {
    await expect(resolveFirebaseUser({ uid: '', email: 'legacy@example.com', emailVerified: true })).rejects.toThrow('Firebase UID required');
    await expect(resolveFirebaseUser({ uid: 'uid', email: '', emailVerified: true })).rejects.toThrow('Firebase email required');
  });

  it('rejects identity collision errors instead of linking by email', async () => {
    db.mockRejectedValueOnce(new Error('identity unavailable'));
    await expect(resolveFirebaseUser({ uid: 'firebase-uid', email: 'legacy@example.com', emailVerified: true })).rejects.toThrow('identity unavailable');
  });
});
