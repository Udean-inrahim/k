import { neon } from '@neondatabase/serverless';
import { requireEnv } from './env.js';

export function getDb() {
  return neon(requireEnv('DATABASE_URL'));
}
