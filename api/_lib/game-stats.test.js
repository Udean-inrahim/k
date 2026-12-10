import { describe, expect, it, vi } from 'vitest';
import { createGameStatsHandler } from './game-stats.js';

function request(method, body) {
  return new Request('http://localhost/api/game-stats', {
    method,
    headers: { 'content-type': 'application/json', origin: 'http://localhost', host: 'localhost' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe('game stats endpoint', () => {
  it('returns stats only for authenticated user', async () => {
    const query = vi.fn().mockResolvedValue([{ best_score: 250, rounds_played: 4 }]);
    const handler = createGameStatsHandler({ requireUser: async () => ({ id: 'user-1' }), getDb: () => query });
    const response = await handler(request('GET'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ best: 250, played: 4 });
    expect(query.mock.calls[0]).toContain('user-1');
  });

  it('saves monotonic best score and increments completed rounds atomically', async () => {
    const query = vi.fn().mockResolvedValue([{ best_score: 400, rounds_played: 5 }]);
    const handler = createGameStatsHandler({ requireUser: async () => ({ id: 'user-1' }), getDb: () => query });
    const response = await handler(request('POST', { score: 100 }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ best: 400, played: 5 });
    expect(query.mock.calls[0]).toContain(100);
  });

  it('rejects unauthenticated requests', async () => {
    const handler = createGameStatsHandler({ requireUser: async () => null, getDb: vi.fn() });
    expect((await handler(request('GET'))).status).toBe(401);
  });

  it('returns 503 when database lookup fails', async () => {
    const handler = createGameStatsHandler({ requireUser: async () => ({ id: 'user-1' }), getDb: () => { throw new Error('database down'); } });
    expect((await handler(request('GET'))).status).toBe(503);
  });

  it('rejects invalid scores', async () => {
    const handler = createGameStatsHandler({ requireUser: async () => ({ id: 'user-1' }), getDb: vi.fn() });
    expect((await handler(request('POST', { score: -1 }))).status).toBe(400);
  });

  it('rejects values beyond maximum practice score', async () => {
    const handler = createGameStatsHandler({ requireUser: async () => ({ id: 'user-1' }), getDb: vi.fn() });
    expect((await handler(request('POST', { score: 2501 }))).status).toBe(400);
  });

  it('resets only the authenticated user stats', async () => {
    const query = vi.fn().mockResolvedValue([]);
    const handler = createGameStatsHandler({ requireUser: async () => ({ id: 'user-1' }), getDb: () => query });
    const response = await handler(request('DELETE'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ best: 0, played: 0 });
    expect(query.mock.calls[0]).toContain('user-1');
  });
});
