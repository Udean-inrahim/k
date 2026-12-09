import { describe, expect, it } from 'vitest';
import { tokenHash } from '../../api/_lib/auth.js';

describe('tokenHash', () => {
  it('returns a deterministic SHA-256 hex digest', () => {
    expect(tokenHash('token')).toMatch(/^[a-f0-9]{64}$/);
    expect(tokenHash('token')).toBe(tokenHash('token'));
    expect(tokenHash('token')).not.toBe(tokenHash('other'));
  });
});
