import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../src/lib/api.js';
import { modes } from '../../src/modes.js';
import { getAuth } from 'firebase/auth';

vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'firebase-id-token' } }) }));
vi.mock('../../src/lib/firebase.js', () => ({ auth: { currentUser: { getIdToken: async () => 'firebase-id-token' } } }));

describe('apiRequest', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('omits ambient credentials and serializes request bodies', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiRequest('/api/test', { method: 'POST', body: { value: 1 } })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith('/api/test', expect.objectContaining({ credentials: 'omit', body: '{"value":1}' }));
  });

  it('attaches Firebase bearer token and does not send cookies', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await apiRequest('/api/private');
    const options = fetchMock.mock.calls[0][1];
    expect(options.headers.authorization).toBe('Bearer firebase-id-token');
    expect(options.credentials).toBe('omit');
  });

  it('exposes safe API errors to caller', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"error":"No access"}', { status: 403 })));
    await expect(apiRequest('/api/test')).rejects.toThrow('No access');
  });

  it('keeps the response payload so callers can resume an active exam', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"error":"Selesaikan ujian.","attemptId":"attempt-1"}', { status: 409 })));
    await expect(apiRequest('/api/test')).rejects.toMatchObject({ status: 409, data: { attemptId: 'attempt-1' } });
  });

  it('labels algorithm as exam and technology/terms as practice', () => {
    expect(modes.map(({ id, kind }) => [id, kind])).toEqual([
      ['quiz', 'practice'], ['algorithm', 'exam'], ['word', 'practice'],
    ]);
  });
});
