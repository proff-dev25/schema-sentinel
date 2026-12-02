# SchemaSentinel

Pre-production **database design auditor** for projects using:

| Source | CLI |
| --- | --- |
| Auto-detect | `--detect` (Prisma / Drizzle / Laravel / TypeORM / SQLite / `.env` URL) |
| SQLite | `--sqlite ./file.db` |
| MySQL / MariaDB | `--mysql mysql://…/db` |
| PostgreSQL | `--postgres postgres://…/db --schemas public,app` |
| Prisma | `--prisma ./prisma/schema.prisma` |
| Drizzle | `--drizzle ./src/db/schema.ts` |
| Laravel migrations | `--laravel ./database/migrations` |
| TypeORM entities | `--typeorm ./src/entities` |
| MongoDB (live) | `--mongo mongodb://… --db app` |
| MongoDB (dump) | `--mongo-dump ./dump.json` |

Hosted URLs work (Neon, Supabase, PlanetScale, Atlas, …). Offline parsers need no DB. Same engine in **CLI + Workspace UI**.

**Not in scope (yet):** DynamoDB, Cassandra, Firestore, SQL Server, Oracle.

## Features

- Deploy gate · score · fix plan · inventory
- Rule packs: `default` · `strict` · `prisma-app` · `mongo`
- `schema-sentinel.json` — ignore rules/findings/tables + severity overrides
- Disk baseline allowlist (`.schema-sentinel-baseline.json`)
- Auto-detect + multi-schema Postgres
- SARIF export + GitHub composite Action (`action/`)
- Credential redaction in UI JSON / detect

## Requirements

- Node.js **≥ 18**
- `sqlite3` CLI on `PATH` for `--sqlite`
- Network only for live MySQL / Postgres / Mongo

## Install

```bash
cd schema-sentinel
npm install && npm run build && npm run fixtures:sqlite
cp schema-sentinel.example.json schema-sentinel.json   # optional
```

## UI

```bash
npm run ui
# Workspace http://127.0.0.1:8787/
# Docs      http://127.0.0.1:8787/docs
# Creator   footer → About creator only
```

Adapters, packs, baseline checkboxes, Postgres schemas, Auto-detect, Export MD/SARIF — match the CLI. Passwords are never shown for detected env URLs.

## CLI

```bash
node dist/cli.js doctor
node dist/cli.js detect
node dist/cli.js audit --detect --pack prisma-app --fail
node dist/cli.js audit --postgres "$DATABASE_URL" --schemas public
node dist/cli.js audit --prisma ./schema.prisma --baseline --update-baseline
node dist/cli.js audit --detect --format sarif --out report.sarif --fail
node dist/cli.js plan --laravel ./database/migrations
node dist/cli.js ui
```

| Command | Purpose |
| --- | --- |
| `audit` | Findings + gate (`terminal` / `json` / `md` / `html` / `sarif`) |
| `plan` | Ordered fix plan |
| `report` | Write report file |
| `detect` | Print auto-detected source |
| `ui` | Workspace + Docs |
| `doctor` | Environment check |

## CI

Repo workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`ubuntu-24.04` → `npm ci` / typecheck / build / fixtures / test / demo / doctor).

Composite Action for other repos:

```yaml
# uses: ./schema-sentinel/action
# with:
#   source: prisma
#   target: prisma/schema.prisma
#   pack: prisma-app
#   fail: true
```

## Test

```bash
npm test
```

## Docs

- In-app: `/docs` after `npm run ui`
- [docs/USAGE.md](docs/USAGE.md)
