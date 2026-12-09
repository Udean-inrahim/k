import { afterEach, describe, expect, it } from 'vitest';
import { firebaseAdminConfig, requireEnv } from '../../api/_lib/env.js';

describe('requireEnv', () => {
  afterEach(() => {
    delete process.env.DATABASE_URL;
  });

  it('rejects missing required environment variables without disclosing values', () => {
    expect(() => requireEnv('DATABASE_URL')).toThrow('Missing required environment variable: DATABASE_URL');
  });

  it('returns configured server environment variables', () => {
    process.env.DATABASE_URL = 'postgres://test';
    expect(requireEnv('DATABASE_URL')).toBe('postgres://test');
  });

  it('validates Firebase Admin config without exposing secret values', () => {
    expect(() => firebaseAdminConfig({})).toThrow('FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY');
    expect(firebaseAdminConfig({ FIREBASE_PROJECT_ID: 'p', FIREBASE_CLIENT_EMAIL: 'e', FIREBASE_PRIVATE_KEY: 'line1\\nline2' }).privateKey).toBe('line1\nline2');
  });

});
