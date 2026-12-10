import { describe, expect, it, vi } from 'vitest';

const apiRequest = vi.hoisted(() => vi.fn());
vi.mock('./api.js', () => ({ apiRequest }));

describe('game stats client', () => {
  it('sends completed game score to authenticated stats API', async () => {
    const result = { best: 500, played: 3 };
    apiRequest.mockResolvedValue(result);
    const { saveGameScore } = await import('./game-stats.js');
    await expect(saveGameScore(200)).resolves.toEqual(result);
    expect(apiRequest).toHaveBeenCalledWith('/api/game-stats', { method: 'POST', body: { score: 200 } });
  });
});
