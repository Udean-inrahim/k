import { describe, expect, it } from 'vitest';
import { listMigrations, splitMigration } from '../../scripts/migration-files.js';

describe('listMigrations', () => {
  it('returns numbered SQL migrations in lexical order', async () => {
    await expect(listMigrations()).resolves.toEqual(['001_auth.sql', '002_exams.sql']);
  });

  it('splits schema statements for the Neon HTTP driver', () => {
    expect(splitMigration('CREATE TABLE a (id int);\nCREATE INDEX b ON a(id);')).toEqual([
      'CREATE TABLE a (id int)',
      'CREATE INDEX b ON a(id)',
    ]);
  });
});
