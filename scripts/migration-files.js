import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const migrationsDirectory = new URL('../migrations/', import.meta.url);

export async function listMigrations() {
  return (await readdir(fileURLToPath(migrationsDirectory)))
    .filter((name) => /^\d{3}_[a-z0-9_]+\.sql$/.test(name))
    .sort();
}

export function splitMigration(contents) {
  return contents.split(';').map((statement) => statement.trim()).filter(Boolean);
}
