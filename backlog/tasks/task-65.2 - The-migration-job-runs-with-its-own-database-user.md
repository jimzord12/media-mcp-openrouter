---
id: TASK-65.2
title: The migration job runs with its own database user
status: Done
assignee: []
created_date: '2026-12-11T19:52:07Z'
updated_date: '2026-12-11T22:22:01Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-65
ordinal: 131000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 1 (TASK-65), spec section 4.4 (DRAFT-16), The migration user and The grants. The migrator connects with MIGRATION_DATABASE_URL when set, DATABASE_URL otherwise; after the migrations, when the two user names differ, it grants the service's user use of the schemas, tables, sequences and the journal in one transaction, again on every run; a failed grant prints only migration grants failed and exits 1. Files: shared/src/config.ts, shared/src/db/migrate.ts, shared/src/db/client.ts, at most one new file under shared/src/db/; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a new environment variable the deployment and Task 3 use, and the grants are what Milestone 2's V22 rests on. 2 yes: it grants database permissions. 3 yes: M5's failed grant is what the job's run shows. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 M1 (spec 5): with a migration role that owns the database and a restricted role with only CONNECT, the migrations apply as the migration role; the service on the restricted role is ready, has SELECT, INSERT, UPDATE, DELETE on every table in public, writes and reads a user and an upload, and cannot CREATE TABLE (42501). Proof: a new integration test file against PostgreSQL 18
- [x] #2 M2 (spec 5), the migrator's half: without MIGRATION_DATABASE_URL, or with the same user in both, the migrator behaves as today and no GRANT runs. Proof: the existing migration-run integration tests pass unchanged; a test asserts no GRANT ran
- [x] #3 M5 (spec 5): the grants run again on a second run and cover a table added since; a failed grant prints only migration grants failed, exits 1, leaves the migrations applied, and the next run applies nothing, grants and exits 0. Proof: integration test with a test-only migration folder and a dropped service role
- [x] #4 M6 (spec 5): MIGRATION_DATABASE_URL is validated as DATABASE_URL is, and its value never appears in output. Proof: unit tests in shared/tests/unit: the DATABASE_URL config cases repeated for it; a malformed value gives config_invalid naming the variable, not its value
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 6399859 on task-65-release-path-holds, 2026-12-11T20:16:23Z.

The approved Task Contract (approved by the Team lead on 2026-12-11, as drafted. Two readings the Team lead took: a URL whose user name cannot be read with certainty is refused as config_invalid when MIGRATION_DATABASE_URL is set, so that the grant never runs on a doubtful name; and the failed grant is one pino line whose msg is migration grants failed, with no field of its own, after the migrations applied line, which stays true):

TASK CONTRACT (TASK-65.2, `shared/src/config.ts`, `shared/src/db/client.ts`, `shared/src/db/migrate.ts`, `shared/src/db/check.ts` (which URL only), new `shared/src/db/grants.ts`; tests under `shared/tests/`), draft

Spec: `docs/specs/v1-video-submissions/spec.md` 4.4, "The migration user" and "The grants"; criteria M1, M2 (the migrator's half), M5, M6.

**Cited, not restated (context only, no new test):**
- TASK-25.3 C1, C2: `databasePoolOptions` and when the TLS rule applies. Its URL is `config.databaseUrl`, whichever variable that came from.
- TASK-25.3 C3: `DATABASE_CA_CERT`. TASK-25.3 C2's reading of `DATABASE_ALLOW_PLAINTEXT`. Both apply unchanged to the migration URL through G3.
- TASK-25.3 C4, C5: both loaders carry the five connection settings; `connectDatabase(config)` builds its pool from `databasePoolOptions(config)` and adds no key.
- TASK-25.3 C6, first two bullets (config errors name variables, never values).
- TASK-25.4 C1 to C3, C6: `--check` changes nothing, its two output forms, `classifyConnectionError`. Unchanged: `--check` still prints exactly `connected\n<n> applied\n` or `connection check failed: <class>\n`. Its third line and the class `migration_rights` are TASK-65.3.
- TASK-25.1 Errors: `AppError`, code `config_invalid`, status 500, message `Invalid configuration (<NAME>: <code>; ...)`.

**Changed earlier clauses, written out below in their new form:**
- TASK-25.3 C6, third bullet (the `invalid_url` message): G3(c).
- TASK-25.4 C4, first sentence (which config the check connects with): G7.
- TASK-25.4 C5 (the run without `--check`): G6.

Existing tests stay as they are and must pass unchanged: `tests/unit/config.spec.ts`, `tests/unit/config-storage.spec.ts`, `tests/unit/database-tls.spec.ts`, `tests/integration/migrate-check.spec.ts`, `tests/integration/database-tls-handshake.spec.ts`.

---

## Interface

**`shared/src/config.ts`**
- `MigrationConfig` gains one field: `migrationDatabaseUrl: string | null`. `loadMigrationConfig` reads `MIGRATION_DATABASE_URL`; `loadConfig` neither reads, validates nor returns it (G1).
- New export: `databaseUserName(url: string): string | null` (G2).

**`shared/src/db/client.ts`**
- `export type DatabaseUrlVariable = 'DATABASE_URL' | 'MIGRATION_DATABASE_URL';`
- `DatabaseConnectionConfig` becomes `Pick<MigrationConfig, 'nodeEnv' | 'databaseUrl' | 'databasePoolMax' | 'databaseAllowPlaintext' | 'databaseCaCert'> & { databaseUrlVariable?: DatabaseUrlVariable }`. Absent means `'DATABASE_URL'`. A `Config` and every existing caller still type-check unchanged.
- New: `export function migratorConnectionConfig(config: MigrationConfig): DatabaseConnectionConfig` (G3).
- `databasePoolOptions`: only its `invalid_url` message changes (G3(c)). `connectDatabase`, `runMigrations`, `appliedMigrationCount`, `createReadinessCheck` unchanged.

**`shared/src/db/grants.ts`** (new)
- `export function serviceGrantee(config: Pick<MigrationConfig, 'databaseUrl' | 'migrationDatabaseUrl'>): string | null` (G4).
- `export function grantServiceAccess(db: Database, role: string): Promise<void>` (G5).

**`shared/src/db/migrate.ts`**: G6 and G7. **`shared/src/db/check.ts`**: in `runConnectionCheck`, only the config passed to `readAppliedMigrationCount` changes (G7).

**Test support** (G8): new `shared/tests/support/database-roles.ts`.

**Test files:** unit, a new `shared/tests/unit/migration-database-url.spec.ts` (G1 to G4); integration, a new `shared/tests/integration/migration-grants.spec.ts` (G5 to G7, G9 to G11). If the unit file needs a fixture that `database-tls.spec.ts` defines locally (for example `strictOptions`, `plainOptions`, the CA text), it moves into `shared/tests/support/` and both files import it, as Build's rules say.

---

## Clauses

**G1. `MIGRATION_DATABASE_URL` in the migration config.** (M6)
- `loadMigrationConfig(env)` returns `migrationDatabaseUrl`:
  - `null` when `MIGRATION_DATABASE_URL` is unset or exactly `''` (as `DATABASE_CA_CERT` and the default-model variables treat `''`).
  - Otherwise the value validated by the same schema as `DATABASE_URL` (`z.url` with protocol `postgres` or `postgresql`), returned as that schema returns it. Whitespace only (`'  '`) is not "unset": it is validated, and refused.
- A refused value throws `AppError` `config_invalid`, status 500; the message names `MIGRATION_DATABASE_URL` and never contains the value or any part of it. Alone, the message is exactly `Invalid configuration (MIGRATION_DATABASE_URL: invalid_format)`.
- `DATABASE_URL` stays required and validated as today whether or not `MIGRATION_DATABASE_URL` is set. Beside an invalid `DATABASE_URL` or another invalid variable, one message names both.
- `loadConfig(env)` with a malformed `MIGRATION_DATABASE_URL` (and the service variables valid) succeeds, and its result has no property `migrationDatabaseUrl`.
- The config stays frozen.

Cases (unit), with a marker string in each refused value's password, asserting the marker is in none of the error's message, stack and `inspect(error, { depth: 5 })`:
- (a) unset → `null`; `''` → `null`; `postgres://mig:pw@db.example.test:5432/media` → that string; the `postgresql://` form accepted.
- (b) `not a url <marker>` → exactly `Invalid configuration (MIGRATION_DATABASE_URL: invalid_format)`. `https://mig:<marker>@db.example.test/media` (wrong protocol) → the same message. `'  '` → the same message.
- (c) a malformed `MIGRATION_DATABASE_URL` beside `DATABASE_POOL_MAX: '0'` → one `config_invalid` naming both, no marker.
- (d) `loadConfig({ ...required, MIGRATION_DATABASE_URL: 'not a url <marker>' })` succeeds and has no `migrationDatabaseUrl`.
- (e) With `MIGRATION_DATABASE_URL` valid and `DATABASE_URL` unset → `config_invalid` naming `DATABASE_URL`.

**G2. The user name of a URL.** At full depth: the grant never runs on a name read with doubt.
- `databaseUserName(url)` is pure and never throws. It returns the user a connection with that URL logs in as, or `null` when that cannot be read with certainty:
  - `null` when `URL.canParse(url)` is false;
  - `null` when the URL has a query parameter named exactly `user` (any value): pg-connection-string 2.14.1 copies every query parameter into the config and uses `user` before the URL's user name;
  - `null` when the URL matches `/ |%[^a-f0-9]|%[a-f0-9][^a-f0-9]/i` (a space, or a `%` not followed by two hex digits): pg-connection-string then re-encodes the whole string before reading it, so its user name could differ from ours;
  - `null` when `decodeURIComponent(new URL(url).username)` throws (for example `%C3%28`, invalid UTF-8);
  - `null` when that decoded name is `''` (pg would then take `PGUSER` or the operating system's user, which the migrator cannot know);
  - otherwise the decoded name, exactly: case kept, no trimming.
- Two user names are the same when they are equal strings (exact, case-sensitive): PostgreSQL does not fold the case of a login name.
- **When `MIGRATION_DATABASE_URL` is set**, `loadMigrationConfig` also requires `databaseUserName` to be non-null for both URLs. For each URL that passed its format check and whose name is `null`, it adds an issue on that variable, so the message names it: exactly `Invalid configuration (MIGRATION_DATABASE_URL: custom)`, or `Invalid configuration (DATABASE_URL: custom)`, or both in one message. The value never appears. A URL that already failed its format check gets no second issue.
- **Without `MIGRATION_DATABASE_URL`** no user-name rule applies: a `DATABASE_URL` with no user name loads as today.

Cases (unit):
- (a) `databaseUserName`: `postgres://svc:pw@db.example.test/media` → `svc`; `postgres://Svc%22Q:pw@db.example.test/media` → `Svc"Q`; `postgres://svc@db.example.test/media` → `svc`.
- (b) `null` for: `postgres://db.example.test/media`; `postgres://:pw@db.example.test/media`; `postgres://svc:pw@db.example.test/media?user=other`; `postgres://svc:p w@db.example.test/media`; `postgres://sv%zz:pw@db.example.test/media`; `postgres://%C3%28:pw@db.example.test/media`; `not a url`.
- (c) Config, `MIGRATION_DATABASE_URL` set: a migration URL with no user name → exactly `Invalid configuration (MIGRATION_DATABASE_URL: custom)`; a `DATABASE_URL` with `?user=other` → exactly `Invalid configuration (DATABASE_URL: custom)`; each with a marker password absent from the error.
- (d) Config, `MIGRATION_DATABASE_URL` unset: `DATABASE_URL=postgres://db.example.test/media` loads, `migrationDatabaseUrl` `null`.

**G3. Which URL the migrator connects with.** (M6; "follows every rule `DATABASE_URL` follows")
- (a) `migratorConnectionConfig(config)` returns exactly these keys: `nodeEnv`, `databasePoolMax`, `databaseAllowPlaintext`, `databaseCaCert` from `config`, and
  - with `migrationDatabaseUrl` set: `databaseUrl: config.migrationDatabaseUrl`, `databaseUrlVariable: 'MIGRATION_DATABASE_URL'`;
  - with it `null`: `databaseUrl: config.databaseUrl`, `databaseUrlVariable: 'DATABASE_URL'`.
  The service's `DATABASE_URL`, its password included, is never in the result when the migration URL is set.
- (b) So the TLS rule, `DATABASE_CA_CERT` and `DATABASE_ALLOW_PLAINTEXT` apply to the migration URL exactly as TASK-25.3 C1 and C2 apply them to `DATABASE_URL`. Cases (unit), through `databasePoolOptions(migratorConnectionConfig(loadMigrationConfig(env)))` with `DATABASE_URL` and `MIGRATION_DATABASE_URL` naming different hosts:
  - production, a CA set, the migration URL with `?sslmode=disable`: TASK-25.3 C1's options built from the migration URL with `sslmode` removed, and `ssl: { rejectUnauthorized: true, ca: <the CA> }`;
  - production with `DATABASE_ALLOW_PLAINTEXT=true`: TASK-25.3 C2's options with the migration URL unchanged;
  - `MIGRATION_DATABASE_URL` unset: the options built from `DATABASE_URL`, as today.
  No case of TASK-25.3's TLS matrix is repeated beyond these.
- (c) **New form of TASK-25.3 C6's third bullet.** `databasePoolOptions(config)`, with the TLS rule applying and a `databaseUrl` that `URL.canParse` refuses, throws `AppError` `config_invalid`, status 500, with exactly the message `Invalid configuration (<V>: invalid_url)`, `<V>` being `config.databaseUrlVariable ?? 'DATABASE_URL'`. It never throws `new URL`'s `TypeError`; neither its message, stack nor `cause` contains the URL. Cases (unit): `databaseUrlVariable: 'MIGRATION_DATABASE_URL'` with `not a url <marker>` → exactly `Invalid configuration (MIGRATION_DATABASE_URL: invalid_url)`, no marker. (Without the key, TASK-25.3's existing case still gives `DATABASE_URL`; it is not tested again.)

**G4. Who is granted.** (M2, the migrator's half)
- `serviceGrantee(config)` returns:
  - `null` when `migrationDatabaseUrl` is `null`;
  - `null` when `databaseUserName(migrationDatabaseUrl) === databaseUserName(databaseUrl)`;
  - otherwise `databaseUserName(databaseUrl)`, the service's user.
- It reads only the two user names: never a password, host or anything else.
- It never returns a name read with doubt: when `migrationDatabaseUrl` is set and either name is `null` (only possible on a config not made by `loadMigrationConfig`), it throws `AppError` `config_invalid`, status 500, whose message names the variable and not its value.

Cases (unit), on configs from `loadMigrationConfig`:
- (a) `MIGRATION_DATABASE_URL` unset → `null`.
- (b) the same user in both, different passwords and hosts → `null`.
- (c) `mig` and `svc` → `'svc'`; `mig` and `Svc%22Q` → `'Svc"Q'`; `svc` and `Svc` → `'Svc'` (case counts).
- (d) direct call with `{ migrationDatabaseUrl: 'postgres://mig:pw@h/db', databaseUrl: 'postgres://h/db' }` → throws `config_invalid`.

**G5. The grant statements.** (M1, M5; at full depth: exactly these privileges, never `CREATE`, ownership, `ALL` or `WITH GRANT OPTION`)
- `grantServiceAccess(db, role)` runs, in one transaction opened by `db.transaction` (so one client, `begin` … `commit`), exactly these four statements, in this order, and no other statement:
  1. `grant usage on schema "public", "drizzle" to <R>`
  2. `grant select, insert, update, delete on all tables in schema "public" to <R>`
  3. `grant usage, select on all sequences in schema "public" to <R>`
  4. `grant select on table "drizzle"."__drizzle_migrations" to <R>`
- `<R>` is `role` quoted as an identifier: `"` + `role` with each `"` doubled + `"`, which is what drizzle 0.45.4's `sql.identifier(role)` (and pg 8.23.1's `escapeIdentifier`) produce. The role is never spliced as text and never a bound parameter (PostgreSQL takes no parameter for an identifier). The schema and table names go through `sql.identifier` too.
- On any failure the transaction is rolled back and the database's error is thrown unchanged; `grantServiceAccess` logs nothing.
- Running it again is harmless: a privilege already held is not added twice (probe below).

Case (integration, in-process, on a G8 database after the migrations ran as the migration role, with a service role named `Media_Svc"Q_<hex>` from G8's `servicePrefix` option): with `vi.spyOn(pg.Client.prototype, 'query')` recording each call's client and statement text (the first argument when a string, else its `text`), `grantServiceAccess(<a handle on the migration URL>.db, serviceRole)` resolves, and the recorded statements, whitespace collapsed to one space, trimmed, a trailing `;` removed:
- are all on one client;
- are exactly: `begin`, the four statements above with `<R>` = `"Media_Svc""Q_<hex>"`, `commit` (the keyword case of `begin`/`commit` compared case-insensitively; the four statements exactly);
- and the role then holds the G9(b) privileges. The spy is restored after the test.

**G6. The migration run. New form of TASK-25.4 C5.** (M1, M2, M5)
A run of the entry point without `--check` (`runMigrateEntry(variables, [])`):
1. `loadMigrationConfig()`; a config error throws as today (before any connection).
2. Connects with `connectDatabase(migratorConnectionConfig(config))`. With `MIGRATION_DATABASE_URL` set, no connection is ever opened with `DATABASE_URL`.
3. Runs the migrations, reads the applied count, and logs, as today, the pino line `msg: 'migrations applied'` with `applied: <n>`. If anything in this step fails: as today, it logs `msg: 'migration failed'` at level 60 with the error as `err`, sets exit code 1, and **runs no grant**.
4. Then, when `serviceGrantee(config)` is not `null`, `grantServiceAccess(handle.db, grantee)` on the same connection pool:
   - success: logs the pino line `msg: 'migration grants applied'`, at level 30, with no field of its own;
   - failure: logs the pino line `msg: 'migration grants failed'`, at level 60, with no field of its own (no `err`, no role, no server message, no code), and sets exit code 1. The migrations committed in step 3 stay applied.
   When `serviceGrantee` is `null`, nothing is run or logged for grants.
5. Closes its pool, as today.

Output, exact enough to assert whole (the logger is today's `createLogger`: each line is JSON with `level`, `time`, `service: 'media-mcp-shared'`, `msg`, plus the line's own fields):
- Grants applied: stdout is exactly two JSON lines; the first has `msg: 'migrations applied'`, `level: 30`, `applied: <n>`; the second has exactly the keys `level`, `time`, `service`, `msg`, with `level: 30`, `msg: 'migration grants applied'`. stderr is `''`. Exit 0.
- No grantee: stdout is exactly one JSON line, `migrations applied`, as today. Exit 0.
- Grant failed: stdout is exactly two JSON lines; the first `migrations applied` with `applied: <n>`; the second has exactly the keys `level`, `time`, `service`, `msg`, with `level: 60`, `msg: 'migration grants failed'`. stderr is `''`. Exit 1.
- In every case neither stream contains either URL's password, the service role's name, the migration role's name, or (on a failed grant) the server's message (`does not exist`) or its code (`42704`).

**G7. `--check` connects as the migrator. New form of TASK-25.4 C4's first sentence.** `runConnectionCheck(env, output)` reads the count with `readAppliedMigrationCount(migratorConnectionConfig(loadMigrationConfig(env)))`: with `MIGRATION_DATABASE_URL` set it connects with that URL and never with `DATABASE_URL`, which it still validates (G1, G2). It adds or changes no pool option. Its output is unchanged: exactly TASK-25.4 C2's two lines or C3's one line; it runs no grant and changes nothing (TASK-25.4 C1). Cases (integration, G8 database, migrations applied):
- (a) `MIGRATION_DATABASE_URL` = the migration URL, `DATABASE_URL` = the service role's name with a marker password at `127.0.0.1:1` (a refused port): exit 0, stdout exactly `connected\n<expectedMigrationCount()> applied\n`, stderr `''`, no marker. Every `relacl` in `public` and `drizzle` and both schemas' `nspacl` are the same after the run as before it (no grant ran).
- (b) `MIGRATION_DATABASE_URL` = `postgres://mkuser_7f3a:<marker>@127.0.0.1:1/mkdb_4b2d`, `DATABASE_URL` = the migration URL: exit 1, stdout `''`, stderr exactly `connection check failed: connection_refused\n`, no marker, user or database name in either stream.

**G8. Test support: `shared/tests/support/database-roles.ts`.** Used by the integration file; written by the Tester.
```ts
export interface RoleDatabase {
  /** The scratch database's name, unique per call. */
  name: string;
  /** Owns the database. LOGIN, NOSUPERUSER, NOCREATEDB, NOCREATEROLE. */
  migrationRole: string;
  /** LOGIN; CONNECT on this database only. */
  serviceRole: string;
  /** TEST_DATABASE_URL's host and port, this database, the role's percent-encoded name and its password. */
  migrationUrl: string;
  serviceUrl: string;
  /** One statement as TEST_DATABASE_URL's user, connected to this database. */
  adminQuery<Row extends pg.QueryResultRow = pg.QueryResultRow>(text: string, values?: unknown[]): Promise<pg.QueryResult<Row>>;
  /** `drop owned by` the service role in this database, then `drop role`. */
  dropServiceRole(): Promise<void>;
  /** The service role again: same name and password, LOGIN, CONNECT on this database. */
  createServiceRole(): Promise<void>;
  /** Drops the database (with force), then both roles if they exist. Safe after a failed test. */
  drop(): Promise<void>;
}
export function createRoleDatabase(options?: { servicePrefix?: string }): Promise<RoleDatabase>;
```
- Role names are `media_migrator_<12 hex>` and `<servicePrefix><12 hex>` (default prefix `media_service_`), random per call, because roles are cluster-wide and the integration files share one server. Passwords are random hex. Every role name in SQL goes through `pg.escapeIdentifier`; in a URL through `encodeURIComponent`.
- Creation, as `TEST_DATABASE_URL`'s superuser: both roles; `create database <name> owner <migrationRole>`; `revoke all on database <name> from public`; `grant connect on database <name> to <serviceRole>`. The service role is given nothing else.
- A role is dropped only after its database, or with `drop owned by` first (a role holding privileges cannot be dropped, `2BP01`).

**G9. M1: the service on a restricted role.** Integration, one G8 database. The run: `runMigrateEntry({ NODE_ENV: 'test', MIGRATION_DATABASE_URL: migrationUrl, DATABASE_URL: <the service role's name, a marker password, 127.0.0.1:1> }, [])` (the service's password and host are never used: G6 step 2). It exits 0 with G6's "grants applied" output and no marker. Then, with a handle `connectDatabase(testConnectionConfig(serviceUrl, 2))`:
- (a) `createReadinessCheck(handle.db, await expectedMigrationCount())()` gives `{ ready: true }`.
- (b) Privileges, read from the catalog by `adminQuery`, naming no table (the list is read, so it holds whatever migrations exist; the test asserts it is not empty):
  - for every table in `public` (`pg_class` relkind `r` or `p`), `has_table_privilege(<service role oid>, <table oid>, p)` is true for each of `SELECT`, `INSERT`, `UPDATE`, `DELETE`; and the service role's own ACL entries on it (`aclexplode(relacl)`) are exactly those four, none grantable (so no `TRUNCATE`, `REFERENCES`, `TRIGGER`, `MAINTAIN`);
  - on `drizzle.__drizzle_migrations` its entries are exactly `SELECT`, not grantable;
  - on the schemas `public` and `drizzle` its entries are exactly `USAGE`; `has_schema_privilege(<oid>, 'public', 'CREATE')` and the same for `drizzle` are false;
  - it owns nothing in the database (`pg_class` and `pg_namespace` have no row owned by it).
- (c) A user and an upload, written and read through the services on `handle.db`: `createUserService(handle.db).create(<label>)`, then `authenticate(token)` finds it; `createUploadService(handle.db, createFakeUploadObjectStore(), { now })`: `issueGrant(user.id, hashToken(token))`, `saveUpload(grant, 'reference', <a synthetic PNG validated by validateUploadImage>)`, then `inspect(user.id, reference)` returns it.
- (d) `create table <any name> (a int)` on the service handle rejects with an error whose `code` (or its `cause`'s, as drizzle wraps it) is `42501`.
- (e) Quoting: the same run on a G8 database made with `servicePrefix: 'Media_Svc"Q_'` exits 0, and that role has (b)'s `SELECT` on every table in `public`. (G5's in-process case may share this database.)

**G10. M2, the migrator's half: no `GRANT` ran.** Integration. The observable, from the public surface: no line `migration grants applied` or `migration grants failed` on stdout, and in the catalog (`adminQuery`) every relation in `public` and `drizzle` has `relacl` null, `drizzle`'s `nspacl` is null, and `public`'s `nspacl` has no entry for any grantee but `pg_database_owner` and PUBLIC (grantee oid 0). (Probe: right after the migrations every `relacl` is null and `drizzle`'s `nspacl` is null; any grant makes them non-null.)
- (a) Without `MIGRATION_DATABASE_URL`: `runMigrateEntry({ NODE_ENV: 'test', DATABASE_URL: migrationUrl }, [])` on a G8 database exits 0, stdout exactly one JSON line `migrations applied` with `applied: expectedMigrationCount()`, and the catalog shows no grant.
- (b) The same user in both: `MIGRATION_DATABASE_URL: migrationUrl`, `DATABASE_URL` = the migration role's name with a marker password at `127.0.0.1:1`: exit 0, the same single line, no marker, no grant in the catalog.
- The existing `migrate-check.spec.ts` C5 tests pass unchanged (they set no `MIGRATION_DATABASE_URL`).

**G11. M5: again on every run; a failed grant, then the repair.** Integration, one G8 database, in this order:
- (a) First run as in G9 (with the real `serviceUrl` as `DATABASE_URL`): exit 0, grants applied.
- (b) A table added since: the test copies `migrationsFolder` to a temp folder, adds one migration that creates one table in `public` (its SQL file and its journal entry with a `when` later than every other), and applies it with drizzle's `migrate(db, { migrationsFolder: <copy>, migrationsSchema: 'drizzle', migrationsTable: '__drizzle_migrations' })` on a handle on `migrationUrl`, as `createPendingDatabase` in `migrate-check.spec.ts` does with a copy. The temp folder is removed after. The service role then has no `SELECT` on the new table (the precondition).
- (c) Second run, same variables: exit 0; stdout's `migrations applied` has `applied` equal to `expectedMigrationCount() + 1` (nothing new applied: the journal row count is unchanged by the run), then `migration grants applied`; the service role has `SELECT`, `INSERT`, `UPDATE`, `DELETE` on the new table and a `select count(*)` from it on the service handle succeeds.
- (d) A failed grant: `dropServiceRole()`, then a run with the same variables: exit 1, G6's "grant failed" output exactly (two lines, stderr `''`), neither stream containing the service role's name, `does not exist` or `42704`; the journal still has `expectedMigrationCount() + 1` rows.
- (e) The repair: `createServiceRole()`, then a run with the same variables: exit 0, G6's "grants applied" output, `applied` unchanged, and the service role reads `drizzle.__drizzle_migrations` and the new table on a fresh service handle.

---

## Criteria to clauses

| Criterion | Clauses |
|---|---|
| M1 (#1) | G9 (a) to (e), on G5, G6, G8 |
| M2, the migrator's half (#2) | G4, G10; the existing `migrate-check.spec.ts` C5 tests unchanged |
| M5 (#3) | G11, on G5, G6 |
| M6 (#4) | G1, G2, G3, G7 (and the no-marker assertions of G6, G9, G10) |

## Left out on purpose

- `--check`'s third line, the class `migration_rights`, any change to `check.ts`'s output, the two-line tests moving to three, and `docs/DEPLOY.md`: TASK-65.3.
- A setting that points the migrator at another migrations folder: none; G11 makes its added table with drizzle's `migrate` on a copy.
- Privileges on `drizzle`'s sequence `__drizzle_migrations_id_seq` and on any schema other than `public` and `drizzle`: the service needs none, and spec 4.4 lists none.
- Default privileges (`alter default privileges`): spec 4.4 grants again on every run instead.
- Revoking anything: a grant only adds; nothing is revoked from the service role or from PUBLIC (PUBLIC keeps the `USAGE` on `public` it has by default).
- A check that the two URLs name the same host and database: spec 4.4 does not ask for it (see the report's NOTICED).
- Role names over 63 bytes (PostgreSQL truncates identifiers): not a case of the addon's users; not pinned.
- The text of today's `migration failed` line beyond `msg` and `level`, as TASK-25.4 C5 left it.
- TASK-25.3's TLS matrix and config-validation matrix: pinned once there; G1 and G3 ask only for the cases that show the same rules reach `MIGRATION_DATABASE_URL`.

## Probe notes (PostgreSQL 18.7, the disposable test server, scratch roles `probe_652_*`, all dropped)

- `create database probe_652_db owner probe_652_mig` (`probe_652_mig`: LOGIN, NOSUPERUSER, NOCREATEDB, NOCREATEROLE). The entry point run with `DATABASE_URL` = that role applied all 6 migrations, exit 0: a non-superuser owner can create the `drizzle` schema and the tables (as a member of `pg_database_owner` it has `CREATE` on `public`). Every table and the `drizzle` schema were owned by it; every `relacl` and `drizzle`'s `nspacl` were null; `public`'s `nspacl` was `{pg_database_owner=UC/pg_database_owner,=U/pg_database_owner}`.
- A role with only `CONNECT` (PUBLIC's database privileges revoked): `create table` → `42501` `permission denied for schema public`; `select from users` → `42501`. After the four grants: reads `users` and the journal; `create table` still `42501`; `has_table_privilege` on `users` true for SELECT, INSERT, UPDATE, DELETE, false for TRUNCATE and REFERENCES; `CREATE` on `public` and `drizzle` false; INSERT on the journal false.
- Quoting: a role `probe_652_Up"Q` (upper case and a quote) created and granted with `"probe_652_Up""Q"`: works; ACL entries show the role. `grant usage on schema "public" to "x""; drop table users; --"` → `42704` `role "x"; drop table users; --" does not exist`, and nothing else ran.
- A role that does not exist: `42704`, message `role "<name>" does not exist` (it names the role: G6 never prints it).
- `grant ... on all tables in schema "public"` and `... all sequences ...` on a database whose `public` has no table: success, no error. (`grant usage on schema "drizzle"` before the schema exists → `3F000`; G6 grants only after the migrations, which create it.)
- Granting the same four statements twice: success; each ACL holds one entry per role (`probe_652_svc=arwd/probe_652_mig`, journal `=r/`, schemas `=U/`).
- `drop role` of a role holding privileges → `2BP01` (`privileges for database ...`); `drop owned by <role>` in that database, then `drop role`, works.
- `has_table_privilege(role oid, table oid, priv)` and `aclexplode(relacl)` both work for the quoted role name.
- The test server enforces passwords on `127.0.0.1` (a wrong password → `password authentication failed`).
- Library checks: zod 4.6.7 `z.url` refuses `not a url`, `''`, `'  '` and the `https:` protocol with `invalid_format`, accepts `postgres://a b:pw@h/db` and `postgres://a%zz:pw@h/db`; an object's `superRefine` still runs when a field failed its format check. pg-connection-string 2.14.1 `parse`: copies every query parameter into the config, `config.user = config.user || decodeURIComponent(result.username)`, and re-encodes the string when it matches `/ |%[^a-f0-9]|%[a-f0-9][^a-f0-9]/i`. drizzle-orm 0.45.4 `escapeName` and pg 8.23.1 `escapeIdentifier` both give `"` + name with `"` doubled + `"`.

Referee Rounds: 1. Round 1: green, joined work at bce8080 (Implementer 5506dad, Tester 9074cdf). Proofs run by the Team lead on the Task's commit, in shared/: pnpm run lint passed; pnpm run typecheck passed; pnpm test 974 of 974 in 23 files; pnpm run test:integration 217 of 217 in 17 files, on PostgreSQL 18.7.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Done in pull request #111. The migration job connects with MIGRATION_DATABASE_URL when it is set and grants the service's user its rights after the migrations; without it nothing changes. A doubtful user name, and the name public, are refused before any connection. Proof: docs/specs/v1-video-submissions/milestone-1-evidence.md, criteria M1, M2, M5, M6.
<!-- SECTION:FINAL_SUMMARY:END -->
