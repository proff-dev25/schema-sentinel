import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'fixtures/sqlite/bad.db');
const sqlPath = resolve(root, 'fixtures/sqlite/bad.sql');
mkdirSync(dirname(out), { recursive: true });

const ddl = `
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT
);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author_id INTEGER NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (author_id) REFERENCES users(id)
);

CREATE TABLE events (
  name TEXT,
  payload TEXT
);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);
`;

writeFileSync(sqlPath, ddl, 'utf8');
try {
  unlinkSync(out);
} catch {
  // fresh
}
execFileSync('sqlite3', [out], { input: ddl, encoding: 'utf8' });
console.log('Wrote', out);
