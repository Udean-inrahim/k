import { describe, expect, it } from 'vitest';
import { listMigrations, splitMigration } from '../../scripts/migration-files.js';
import { readFile } from 'node:fs/promises';

describe('listMigrations', () => {
  it('includes forward-only Firebase identity migration', async () => {
    await expect(listMigrations()).resolves.toContain('003_firebase_identity.sql');
    const migration = await readFile(new URL('../../migrations/003_firebase_identity.sql', import.meta.url), 'utf8');
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS firebase_uid TEXT/);
    expect(migration).toMatch(/DROP CONSTRAINT IF EXISTS users_email_normalized_key/);
    expect(migration).toMatch(/users_firebase_uid_unique ON users\(firebase_uid\)/);
    expect(migration).not.toMatch(/DELETE\s+FROM\s+users/i);
    expect(migration).not.toMatch(/DROP\s+TABLE\s+users/i);
  });

  it('returns numbered SQL migrations in lexical order', async () => {
    await expect(listMigrations()).resolves.toEqual(['001_auth.sql', '002_exams.sql', '003_firebase_identity.sql', '004_game_stats.sql']);
  });

  it('splits schema statements for the Neon HTTP driver', () => {
    expect(splitMigration('CREATE TABLE a (id int);\nCREATE INDEX b ON a(id);')).toEqual([
      'CREATE TABLE a (id int)',
      'CREATE INDEX b ON a(id)',
    ]);
  });
});
