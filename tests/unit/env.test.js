import { afterEach, describe, expect, it } from 'vitest';
import { requireEnv } from '../../api/_lib/env.js';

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
});
