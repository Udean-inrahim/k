import { apiRequest } from './api.js';

export function loadGameStats() {
  return apiRequest('/api/game-stats');
}

export function saveGameScore(score) {
  return apiRequest('/api/game-stats', { method: 'POST', body: { score } });
}

export function resetGameStats() {
  return apiRequest('/api/game-stats', { method: 'DELETE' });
}
