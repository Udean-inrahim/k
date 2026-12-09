import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getDb } from '../api/_lib/db.js';
import { listMigrations, splitMigration } from './migration-files.js';

const sql = getDb();
await sql`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`;

for (const name of await listMigrations()) {
  const applied = await sql`SELECT name FROM schema_migrations WHERE name = ${name}`;
  if (applied.length) continue;
  const contents = await readFile(fileURLToPath(new URL(`../migrations/${name}`, import.meta.url)), 'utf8');
  for (const statement of splitMigration(contents)) await sql.query(statement);
  await sql`INSERT INTO schema_migrations(name) VALUES (${name})`;
  process.stdout.write(`Applied ${name}\n`);
}
