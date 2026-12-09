import { describe, expect, it } from 'vitest';
import { json } from '../../api/_lib/http.js';

describe('json', () => {
  it('returns JSON response with status and content type', async () => {
    const response = json(201, { ok: true });
    expect(response.status).toBe(201);
    expect(response.headers.get('content-type')).toContain('application/json');
    await expect(response.json()).resolves.toEqual({ ok: true });
  });
});
