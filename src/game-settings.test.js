import { describe, expect, it } from 'vitest';
import { difficultySettings, PRACTICE_LIVES } from './game-settings.js';

describe('practice lives', () => {
  it('gives five lives at every difficulty', () => {
    expect(PRACTICE_LIVES).toBe(5);
    expect(Object.values(difficultySettings).map(({ lives }) => lives)).toEqual([5, 5, 5]);
  });
});
