---
id: TASK-25.4
title: migrate.js --check reports the applied migration count and changes nothing
status: Done
assignee: []
created_date: '2026-12-10T23:08:56Z'
updated_date: '2026-12-10T23:51:18Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 102000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 3 (TASK-25). Spec 4.2 'Deployment hardening', row 'Connection check'. Criterion L9 (and L10's Delivery part). Files: shared/src/db/migrate.ts, shared/src/db/client.ts; tests: a new shared/tests/integration/migrate-check.spec.ts. Depends on Task 3 (same pool options). appliedMigrationCount already answers 0 when the migrations table does not exist.
Way: Contract First. Way Signals: 1 yes (a command and its output lines that the owner runs in Pre-launch and the runbook names); 2 no; 3 yes (what a failed connection prints: only the error class); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 --check on an empty database prints connected and 0 applied, and exits 0. Proof: shared/tests/integration/migrate-check.spec.ts
- [x] #2 --check on a database with pending migrations applies none: the schema and the migrations table are unchanged, inside a read-only transaction. Proof: the same spec
- [x] #3 --check uses the same pool options as the service (Task 3). Proof: the same spec, a production run against the plaintext test server fails on TLS
- [x] #4 A failed connection exits 1 and prints only the error's class, never the URL, a credential or the server's message. Proof: the same spec, marker strings in the URL and a refused port
- [x] #5 Without --check the entry point still runs the migrations as today. Proof: the same spec
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-25.4, `shared/src/db/migrate.ts`, new `shared/src/db/check.ts`, `shared/src/db/client.ts` if needed), approved by the Team lead on 2026-12-10

**Cited, not restated (context only, no new test):**
- TASK-25.3 C1, C2: `databasePoolOptions(config: DatabaseConnectionConfig): pg.PoolConfig`, and when the TLS rule applies.
- TASK-25.3 C4: `loadMigrationConfig` carries `nodeEnv`, `databaseUrl`, `databasePoolMax`, `databaseAllowPlaintext`, `databaseCaCert`.
- TASK-25.3 C5: `connectDatabase(config)` builds its pool from `databasePoolOptions(config)`.
- TASK-25.3 C6: `databasePoolOptions` throws `config_invalid` without echoing the URL.
- TASK-25.1 interface, **Errors**: `AppError`, code `config_invalid`, status 500, message names variables, never values.
- `appliedMigrationCount(db)` in `client.ts` (0 when `drizzle.__drizzle_migrations` does not exist), as it is today.

**Interface**

New module `shared/src/db/check.ts`. It is separate so the check can be tested in-process.

```ts
export type ConnectionCheckFailure =
  | 'config_invalid' | 'tls_certificate' | 'tls_not_supported' | 'tls_failed'
  | 'authentication_failed' | 'database_not_found' | 'host_not_found'
  | 'connection_refused' | 'timeout' | 'unexpected_error';

/** Connects with connectDatabase(config), reads the applied count inside one read-only transaction, always closes its pool. Throws the raw error on failure. */
export function readAppliedMigrationCount(config: DatabaseConnectionConfig): Promise<number>;

/** Pure. C6. */
export function classifyConnectionError(error: unknown): ConnectionCheckFailure;

export interface ConnectionCheckOutput {
  stdout(text: string): void;
  stderr(text: string): void;
}

/** loadMigrationConfig(env), then readAppliedMigrationCount, then writes C2 or C3's text. Never throws. */
export function runConnectionCheck(env: Record<string, string | undefined>, output: ConnectionCheckOutput): Promise<0 | 1>;
```

- `shared/src/db/migrate.ts`: when `process.argv.slice(2)` contains the exact string `--check`, it sets `process.exitCode = await runConnectionCheck(process.env, { stdout: (t) => process.stdout.write(t), stderr: (t) => process.stderr.write(t) })` and does nothing else. It does not call `process.exit`, so the output is flushed. Otherwise it runs today's path (C5). Other arguments are ignored, as today.
- `client.ts` may change only so that `appliedMigrationCount` (or a helper beside it) accepts a transaction as well as a `Database`. Its result and the readiness check do not change.

Output is plain text, not pino: the owner reads the lines in the Northflank job log and copies them into `docs/DEPLOY.md` (TASK-25.8, L10's Delivery part). Check mode writes nothing except C2's or C3's text: no logger line, no stack, no warning of its own.

**Terms**
- **Run**: the entry point started as a child process: `execFile(process.execPath, ['src/db/migrate.ts', '--check'], { cwd: <the shared/ folder>, env, timeout: 20_000 })`. Node 26 runs the TypeScript directly, as `pnpm run db:migrate:dev` does, but without `--env-file-if-exists`. `env` is given in full and does not inherit `process.env`: `{ PATH: process.env.PATH, NODE_ENV, DATABASE_URL }` (plus `SYSTEMROOT` when the parent has it, for Windows) plus any flag a clause names. A run without `--check` drops that argument.
- **Success env**: `NODE_ENV=test` and `DATABASE_URL` naming a scratch database, no `DATABASE_ALLOW_PLAINTEXT` (TASK-25.3 C2(a): the URL is used as it is, plaintext).
- **Scratch database**: one made through `TEST_DATABASE_URL` and dropped after, as `createTestDatabase()` in `tests/integration/helpers.ts` does. The Tester adds `url: string` (the scratch database's URL) to that helper's result; nothing else in it changes. The test may assume what CI's `postgres:18` service gives (`.github/workflows/ci.yml`): the `TEST_DATABASE_URL` user may `create database` and `drop database ... with (force)`, and the server has no TLS (the image's default). Integration files run one at a time.
- **Pending database**: a scratch database on which the first `k` migrations are applied and at least one is not. The test copies `migrationsFolder` to a temp folder, keeps the first `k = entries.length - 1` entries of `meta/_journal.json` (`k >= 1`), and runs `migrate(db, { migrationsFolder: <copy>, migrationsSchema: 'drizzle', migrationsTable: '__drizzle_migrations' })` from `drizzle-orm/node-postgres/migrator` on it.
- **Catalog snapshot** of a database, read by its own connection: the sorted list of non-system schema names (`pg_namespace`, excluding `pg_catalog`, `information_schema`, `pg_toast*`, `pg_temp*`); the sorted `(schema, relation, relkind)` of `pg_class` in those schemas; the sorted `(table_schema, table_name, column_name, data_type)` of `information_schema.columns` in those schemas; and, when `drizzle.__drizzle_migrations` exists, its rows `(id, hash, created_at)` ordered by `id`.

**C1. Check mode changes nothing.**
- (a) Empty scratch database: a Run with the success env exits 0. The catalog snapshot after equals the one before; in particular `to_regnamespace('drizzle')` is still null and no `__drizzle_migrations` table exists.
- (b) Pending database: a Run with the success env exits 0, stdout is `connected\n<k> applied\n`, and the catalog snapshot after equals the one before: the migrations table has the same `k` rows, and the pending migration's objects are still absent (today the last migration adds the column `uploads.storage_namespace` and the index `uploads_target_cleanup_idx`, which the snapshot's columns and relations cover).
- (c) Read-only transaction, in-process: with `vi.spyOn(pg.Client.prototype, 'query')` recording each call's client (`this`) and statement text (the first argument when it is a string, else its `text`), `readAppliedMigrationCount({ nodeEnv: 'test', databaseUrl: <the pending database's url>, databasePoolMax: 1, databaseAllowPlaintext: false, databaseCaCert: null })` returns `k`, and the recorded statements:
  - are all on one client;
  - begin with a statement whose text, lowercased, whitespace collapsed and a trailing `;` removed, matches `/^(begin|start transaction)\b.*\bread only$/`;
  - end with `commit` or `rollback` (same normalization);
  - contain no statement matching `/\b(create|insert|update|delete|alter|drop|truncate)\b/i`.
  - The spy is restored after the test.

**C2. Success output.** When the count is read, `runConnectionCheck` writes exactly `connected\n<n> applied\n` to stdout, `<n>` the decimal count, nothing to stderr, and resolves 0. So a Run exits 0 with stdout `connected\n0 applied\n` on an empty scratch database (C1(a)) and stderr empty.

**C3. Failure output.** On any failure (config, connection, TLS, query) `runConnectionCheck` writes nothing to stdout, writes exactly `connection check failed: <class>\n` to stderr, `<class>` being `classifyConnectionError(error)`, and resolves 1. It closes any pool it opened. Nothing of the error other than its class is written: no URL, host, port, user, password, database name, server message, error message, code or stack.

Cases a Run proves, each with markers in the URL, and each asserting stdout `''`, the exact stderr line, exit 1, and that neither stream contains any marker:
- (a) Refused: success env with `DATABASE_URL=postgres://mkuser_7f3a:mkpass_9c1e@127.0.0.1:1/mkdb_4b2d` → `connection check failed: connection_refused`.
- (b) Missing database: `TEST_DATABASE_URL` with its path replaced by `/mkdb_missing_4b2d` (a database that does not exist), success env → `connection check failed: database_not_found`. The server's message names the database, so this proves no server message is written.
- (c) Invalid config: `NODE_ENV=test`, `DATABASE_URL=not a url mkpass_9c1e` → `connection check failed: config_invalid`. The same with `DATABASE_URL` absent.

**C4. Same pool options as the service.** `readAppliedMigrationCount(config)` connects through `connectDatabase(config)` (TASK-25.3 C5), with `config` from `loadMigrationConfig(env)` (TASK-25.3 C4), and adds or changes no pool option.
- (a) A Run with `NODE_ENV=production` and `DATABASE_URL` naming an empty scratch database, no `DATABASE_ALLOW_PLAINTEXT`, exits 1, stdout `''`, and stderr is `connection check failed: tls_not_supported\n` (the plaintext test server refuses TLS; a server with a self-signed certificate would give `tls_certificate`, which the test also accepts). Its URL carries `sslmode=disable` and the failure still happens (TASK-25.3 C1).
- (b) The same Run with `DATABASE_ALLOW_PLAINTEXT=true` exits 0 with stdout `connected\n0 applied\n`.

**C5. Without `--check`, as today.** A Run without `--check`, success env, on an empty scratch database:
- exits 0; the database then has `expectedMigrationCount()` rows in `drizzle.__drizzle_migrations`;
- stdout has a pino JSON line with `msg: 'migrations applied'` and `applied` equal to `expectedMigrationCount()`.

The same Run with the refused URL of C3(a) exits 1 and stdout has a JSON line with `msg: 'migration failed'` and `level: 60`. The text of today's failure line is not otherwise pinned.

**C6. `classifyConnectionError`.** Pure, never throws.
- **Links**: the error, then each `.cause` in turn, at most 10 links in all. For a link that is an `AggregateError`, each entry of its `errors` is a link too, one level deep. A link's `code` counts only when it is a string; its `message` only when the link is an `Error`.
- The result is the first class in this list that any link matches:

| # | Class | A link matches when |
|---|---|---|
| 1 | `config_invalid` | it is an `AppError` with code `config_invalid` |
| 2 | `tls_certificate` | its `code` contains `CERT` (for example `SELF_SIGNED_CERT_IN_CHAIN`, `DEPTH_ZERO_SELF_SIGNED_CERT`, `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`, `CERT_HAS_EXPIRED`, `ERR_TLS_CERT_ALTNAME_INVALID`) or is `UNABLE_TO_VERIFY_LEAF_SIGNATURE` |
| 3 | `tls_not_supported` | its `message` is exactly `The server does not support SSL connections` (pg 8.23.1 `connection.js`) |
| 4 | `tls_failed` | its `code` starts with `ERR_SSL_` or `ERR_TLS_` |
| 5 | `authentication_failed` | its `code` matches `/^28[0-9A-Z]{3}$/` (SQLSTATE class 28, for example `28P01`, `28000`) |
| 6 | `database_not_found` | its `code` is `3D000` |
| 7 | `host_not_found` | its `code` is `ENOTFOUND` or `EAI_AGAIN` |
| 8 | `connection_refused` | its `code` is `ECONNREFUSED` |
| 9 | `timeout` | its `code` is `ETIMEDOUT`, or its `message` is exactly `Connection terminated due to connection timeout` (pg-pool 3.14.0) or `timeout exceeded when trying to connect` |
| 10 | `unexpected_error` | nothing above matched, a non-`Error` value included |

- Tested in-process with synthetic errors: one case for each code and message the table names; a matching error wrapped as the `cause` of an `Error` (as drizzle's `DrizzleQueryError` wraps pg's); an `AggregateError` whose `errors` hold an `ECONNREFUSED` error; precedence, an error with code `ECONNRESET` whose cause has code `SELF_SIGNED_CERT_IN_CHAIN` gives `tls_certificate`; a chain of 11 links whose only match is the 11th gives `unexpected_error`; `'a string'`, `null` and `new Error('x')` give `unexpected_error`.

**Criteria to clauses**
- #1: C2, C1(a)
- #2: C1(b), C1(c)
- #3: C4
- #4: C3, C6
- #5: C5
- L10's Delivery part: C2's and C3's lines are the text TASK-25.8 copies into `docs/DEPLOY.md`.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit f27e04e67e083d6bf8b1550681edfe987c7dd78b, 2026-12-10T23:36Z (UTC).

Referee Rounds: 1 (green, joined at 4fc6125; integration twice, no scratch database left). Tests shown failing at f27e04e: the unit file on the missing module, 12 of 14 integration tests; the 2 C5 tests pin today's path. Team lead's C6 clarifications (string codes on any link; AggregateError entries one level deep) given to both sides.
<!-- SECTION:NOTES:END -->
