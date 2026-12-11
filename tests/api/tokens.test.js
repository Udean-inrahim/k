import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../api/_lib/firebase-admin.js', () => ({
  verifyFirebaseRequest: vi.fn(),
  authorizationHeader: (request) => request.headers.get?.('authorization') || request.headers.authorization || '',
}));
vi.mock('../../api/_lib/firebase-users.js', () => ({ resolveFirebaseUser: vi.fn() }));

import { requireUser } from '../../api/_lib/auth.js';
import { verifyFirebaseRequest } from '../../api/_lib/firebase-admin.js';
import { resolveFirebaseUser } from '../../api/_lib/firebase-users.js';
import session from '../../api/auth/session.js';

describe('Firebase API authentication', () => {
  afterEach(() => vi.clearAllMocks());

  it('rejects missing or invalid bearer identity', async () => {
    verifyFirebaseRequest.mockResolvedValue(null);
    await expect(requireUser(new Request('http://localhost/api'))).resolves.toBeNull();
  });

  it('resolves verified Firebase identity to internal user ID', async () => {
    verifyFirebaseRequest.mockResolvedValue({ uid: 'firebase-uid', email: 'user@example.test', emailVerified: true });
    resolveFirebaseUser.mockResolvedValue({ id: 'neon-user-id', firebase_uid: 'firebase-uid', email: 'user@example.test' });
    await expect(requireUser(new Request('http://localhost/api', { headers: { authorization: 'Bearer valid' } })))
      .resolves.toMatchObject({ id: 'neon-user-id', emailVerified: true });
  });

  it('keeps unverified status from verified token claims', async () => {
    verifyFirebaseRequest.mockResolvedValue({ uid: 'firebase-uid', email: 'user@example.test', emailVerified: false });
    resolveFirebaseUser.mockResolvedValue({ id: 'neon-user-id', firebase_uid: 'firebase-uid' });
    await expect(requireUser(new Request('http://localhost/api', { headers: { authorization: 'Bearer valid' } })))
      .resolves.toMatchObject({ emailVerified: false });
  });

  it('session endpoint accepts Vercel Node request headers', async () => {
    const res = { headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } };
    await session({ method: 'GET', url: '/api/auth/session', headers: { host: 'localhost:3000' }, async *[Symbol.asyncIterator]() {} }, res);
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body.toString())).toEqual({ user: null });
  });

  it('session endpoint reads a bearer token from the wrapped request', async () => {
    verifyFirebaseRequest.mockResolvedValue({ uid: 'firebase-uid', email: 'user@example.test', emailVerified: true });
    resolveFirebaseUser.mockResolvedValue({ id: 'neon-user-id', firebase_uid: 'firebase-uid', email: 'user@example.test' });
    const res = { headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } };
    await session({
      method: 'GET',
      url: '/api/auth/session',
      headers: { host: 'localhost:3000', authorization: 'Bearer valid' },
      async *[Symbol.asyncIterator]() {},
    }, res);
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body.toString())).toEqual({ user: { id: 'neon-user-id', email: 'user@example.test', emailVerified: true } });
  });
});
