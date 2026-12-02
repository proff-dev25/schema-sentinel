# SchemaSentinel usage

In-app docs: run `npm run ui` → **http://127.0.0.1:8787/docs**

## Why

Catch structural database design risks before production. Works for projects using **MySQL, SQLite, PostgreSQL, Prisma, Drizzle, Laravel migrations, TypeORM, and MongoDB** (live or dump). Not for DynamoDB / Cassandra / Firestore / SQL Server (yet).

## Install & run

```bash
cd schema-sentinel
npm install && npm run build && npm run fixtures:sqlite
npm test
node dist/cli.js doctor
npm run ui
# Workspace http://127.0.0.1:8787/
# Docs      http://127.0.0.1:8787/docs
# Creator   footer → About creator (not in navbar)
```

Copy `schema-sentinel.example.json` → `schema-sentinel.json` in your app for pack / ignore / severity / schemas.

## Adapters

| Source | CLI | UI |
| --- | --- | --- |
| Auto-detect | `--detect` | Auto-detect button |
| SQLite | `--sqlite file.db` | SQLite file |
| MySQL | `--mysql URL` | MySQL URL |
| PostgreSQL | `--postgres URL --schemas public,app` | Postgres URL + schemas |
| Prisma | `--prisma schema.prisma` | Prisma schema |
| Drizzle | `--drizzle schema.ts` | Drizzle schema |
| Laravel | `--laravel database/migrations` | Laravel migrations |
| TypeORM | `--typeorm src/entities` | TypeORM entities |
| MongoDB live | `--mongo URI --db name` | Mongo URI |
| MongoDB dump | `--mongo-dump dump.json` | Mongo JSON dump |

## Features (CLI + UI)

- **Rule packs** — `default` · `strict` · `prisma-app` · `mongo`  
  Why: same rules score differently per stack (e.g. Prisma cuid TEXT PKs). New users: Default or Prisma app.
- **Config ignore / severity** — `schema-sentinel.json`
- **Disk baseline** — optional `.schema-sentinel-baseline.json`  
  - Hide known findings (`--baseline` / UI checkbox)  
  - Save this run into the file (`--update-baseline` / UI checkbox)  
  Beginners: leave both unchecked.
- **Auto-detect** — schema files + `.env` `DATABASE_URL` (UI never shows passwords)
- **Multi-schema Postgres** — `--schemas` / UI field
- **SARIF** — `--format sarif` · UI Export SARIF · `action/action.yml`
- **Deploy gate + fix plan + inventory + session diff**
- **Credential redaction** in UI JSON / detect responses

Full walkthrough: open **Docs** in the UI (`/docs`) — sections for packs, baseline, detect, CI.

## CLI examples

```bash
node dist/cli.js detect
node dist/cli.js audit --detect --pack prisma-app --fail
node dist/cli.js audit --postgres "$DATABASE_URL" --schemas public --format sarif --out report.sarif
node dist/cli.js audit --prisma ./schema.prisma --baseline --update-baseline
node dist/cli.js plan --laravel ./database/migrations
node dist/cli.js ui
```
