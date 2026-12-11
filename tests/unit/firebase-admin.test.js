import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const verifyIdToken = vi.fn();
vi.mock('firebase-admin/app', () => ({
  getApps: () => [],
  initializeApp: vi.fn(() => ({})),
  cert: (value) => value,
}));
vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({ verifyIdToken }),
}));

import { verifyFirebaseRequest } from '../../api/_lib/firebase-admin.js';

describe('verifyFirebaseRequest', () => {
  it('loads Firebase Admin auth from a CommonJS runtime', () => {
    expect(() => require('firebase-admin/auth')).not.toThrow();
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.FIREBASE_CLIENT_EMAIL;
    delete process.env.FIREBASE_PRIVATE_KEY;
  });

  it('rejects absent or malformed bearer tokens without initializing Firebase', async () => {
    await expect(verifyFirebaseRequest(new Request('http://localhost/api'))).resolves.toBeNull();
    await expect(verifyFirebaseRequest(new Request('http://localhost/api', { headers: { authorization: 'Basic abc' } }))).resolves.toBeNull();
  });

  it('returns verified claims only after Firebase Admin verifies token', async () => {
    process.env.FIREBASE_PROJECT_ID = 'project-test';
    process.env.FIREBASE_CLIENT_EMAIL = 'admin@example.test';
    process.env.FIREBASE_PRIVATE_KEY = 'private-key';
    verifyIdToken.mockResolvedValue({ uid: 'firebase-uid', email: 'User@example.test', email_verified: true });

    await expect(verifyFirebaseRequest(new Request('http://localhost/api', {
      headers: { authorization: 'Bearer id-token' },
    }))).resolves.toEqual({ uid: 'firebase-uid', email: 'User@example.test', emailVerified: true });
    expect(verifyIdToken).toHaveBeenCalledWith('id-token', true);
  });

  it('fails closed on invalid tokens', async () => {
    process.env.FIREBASE_PROJECT_ID = 'project-test';
    process.env.FIREBASE_CLIENT_EMAIL = 'admin@example.test';
    process.env.FIREBASE_PRIVATE_KEY = 'private-key';
    verifyIdToken.mockRejectedValue(new Error('invalid'));
    await expect(verifyFirebaseRequest(new Request('http://localhost/api', {
      headers: { authorization: 'Bearer bad-token' },
    }))).resolves.toBeNull();
  });

  it('surfaces missing server configuration instead of treating it as an invalid token', async () => {
    await expect(verifyFirebaseRequest(new Request('http://localhost/api', {
      headers: { authorization: 'Bearer id-token' },
    }))).rejects.toThrow('Missing required environment variables');
  });
});
