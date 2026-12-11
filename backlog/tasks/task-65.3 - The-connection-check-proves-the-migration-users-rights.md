---
id: TASK-65.3
title: The connection check proves the migration user's rights
status: Done
assignee: []
created_date: '2026-12-11T19:52:08Z'
updated_date: '2026-12-11T22:22:01Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-65
ordinal: 132000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 1 (TASK-65), spec section 4.4 (The connection check, The runbook's owner step, Connection check text) and the docs/DEPLOY.md text of 4.5. --check connects as the migration user, keeps connected and <n> applied, and adds migration rights: ok when that user has CREATE on the database and on public and DATABASE_URL's user exists as a role; otherwise only connection check failed: migration_rights, exit 1. docs/DEPLOY.md gains the owner step (media-mcp-migrate-admin), the three lines, the migration_rights class, both variables in the config_invalid and authentication_failed rows, and the Release Engineer's per-run override. Not this Task: the smoke user's key sentence and the phone check (Milestone 3). Files: shared/src/db/check.ts, shared/src/db/migrate.ts if needed, docs/DEPLOY.md; tests in shared/tests/integration/migrate-check.spec.ts, database-tls-handshake.spec.ts, a new integration file for the rights cases, tests/deploy-runbook.test.mjs. Depends on Task 2 (the migration user).
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the check's printed lines and failure classes are read by the Release Engineer and compared by the runbook test. 2 yes: it checks database permissions before a deploy. 3 yes: migration_rights is an error shown across the job's boundary. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 M3 (spec 5): on the restricted role alone the migration run exits 1 with nothing applied, --check prints only connection check failed: migration_rights and exits 1, and so does --check with a migration role that may create and a DATABASE_URL naming a missing role. Proof: integration against PostgreSQL 18; the check's test fails on the Batch Branch's commit, which prints two lines and passes
- [x] #2 M4 (spec 5), with M2's other half: the check prints connected, the count and migration rights: ok with a migration user that may create, and changes nothing; the existing two-line connection-check tests move to three lines. Proof: integration on a fresh database, the schema list the same before and after; migrate-check.spec.ts and database-tls-handshake.spec.ts
- [x] #3 M7 (spec 5): the runbook names the owner step's four facts (a separate secret group, only the _ADMIN string, the alias MIGRATION_DATABASE_URL, the job alone) and the third line. Proof: tests/deploy-runbook.test.mjs asserts each, and the classes table still matches check.ts
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit fe79137 on task-65-release-path-holds, 2026-12-11T20:43:40Z.

The approved Task Contract (approved by the Team lead on 2026-12-11, as drafted. Three things the Team lead took with it: the rights are read before the count, because a role with only CONNECT cannot read the count on a migrated database and would be reported as unexpected_error; the one expected string of G7 (a) in shared/tests/integration/migration-grants.spec.ts may change, though the brief's file list did not name that file, since it is one of the two-line tests M2 moves to three; and catalogSnapshot moves unchanged into shared/tests/support/catalog.ts):

TASK CONTRACT (TASK-65.3, `shared/src/db/check.ts`, `shared/src/db/migrate.ts` (one comment), `docs/DEPLOY.md`; tests in `shared/tests/` and `tests/deploy-runbook.test.mjs`), draft

Spec: `docs/specs/v1-video-submissions/spec.md` 4.4 ("The connection check", "The runbook" without its last sub-bullet), 4.5 (the `docs/DEPLOY.md` text); criteria M3, M4 with M2's sentence on the two-line tests, M7.

**Cited, not restated (context only, no new test):**
- TASK-25.4 C1(a), C1(b) (the catalog snapshot is unchanged by a Run), C4 (same pool options; C4(a) unchanged), C5 (the run without `--check`, as TASK-65.2 G6 rewrote it), C6's table of links and classes (the classifier's failure matrix: pinned once there, not again here).
- TASK-65.2 G1, G2 (`MIGRATION_DATABASE_URL` validated; a doubtful user name is `config_invalid` when it is set; the config matrix is pinned there, not again here), G3 (`migratorConnectionConfig`), G4 (`serviceGrantee`), G6 (the run without `--check`), G8 (`createRoleDatabase()`).
- TASK-65.1 Q7, Q8: the runbook text under "The service's image" and "Verify the Release Candidate's image" and its checks stay as they are, but for the one sentence K10(d) rewrites.
- TASK-25.8 criteria #2 and #4 and their checks in `tests/deploy-runbook.test.mjs` (`checkGitHubNames`, `checkInputs`, `checkVerification`, `checkForbidden`, `checkSmokeUserAndImage`, `checkNoIdentifier`, `checkRetention`): unchanged, and must stay green on the new runbook text.

**Changed earlier clauses, written out below in their new form:**
- TASK-25.4 interface (`readAppliedMigrationCount` is replaced; `ConnectionCheckFailure` gains a member): K1.
- TASK-25.4 C1(c) (the statements a spy sees): K2.
- TASK-25.4 C2 (success output) and C3 (failure output): K3.
- TASK-65.2 G7 (what `--check` connects with, and its output): K3.
- TASK-25.4 C6, only its return type's member list (its rules do not change): K4.
- TASK-25.8 criterion #1 and #3 as `tests/deploy-runbook.test.mjs` checks them (`checkSteps`, `checkConnection`): K11.

---

## Interface

**K1. `shared/src/db/check.ts`**

```ts
export type ConnectionCheckFailure =
  | 'config_invalid' | 'tls_certificate' | 'tls_not_supported' | 'tls_failed'
  | 'authentication_failed' | 'database_not_found' | 'host_not_found'
  | 'connection_refused' | 'timeout' | 'migration_rights' | 'unexpected_error';

/** What one connection check read. The count is read only when the rights hold (K2). */
export type ConnectionCheckReading =
  | { migrationRights: true; applied: number }
  | { migrationRights: false };

/**
 * Connects with connectDatabase(config) (the migrator's connection), and in one read-only transaction on one client
 * reads the migration rights and, when they hold, the applied count. Always closes its pool. Throws the raw error on
 * any failure. `serviceUser` is the service's role name, or null when the service's user is the user this
 * connection logs in as.
 */
export function readConnectionCheck(
  config: DatabaseConnectionConfig,
  serviceUser: string | null,
): Promise<ConnectionCheckReading>;

export function classifyConnectionError(error: unknown): ConnectionCheckFailure; // K4: unchanged behaviour
export interface ConnectionCheckOutput { stdout(text: string): void; stderr(text: string): void } // unchanged
export function runConnectionCheck(env: Record<string, string | undefined>, output: ConnectionCheckOutput): Promise<0 | 1>; // K3
```

- `readAppliedMigrationCount` is removed (renamed and reshaped as `readConnectionCheck`); nothing else imports it but `migrate-check.spec.ts`, which K8 updates. Its stale doc comment ("Connects as the service does") goes with it.
- `appliedMigrationCount` in `client.ts`, `migratorConnectionConfig`, `serviceGrantee` and `databaseUserName` are used as they are; `client.ts`, `config.ts` and `grants.ts` do not change.
- `shared/src/db/migrate.ts`: only its comment on `--check` changes (K9).

---

## Clauses

**K2. The reads. New form of TASK-25.4 C1(c).** At full depth: the check changes nothing, and the service's role name is a bound value, never text of a statement.

`readConnectionCheck(config, serviceUser)`:
1. `connectDatabase(config)`, adding or changing no pool option (TASK-25.4 C4).
2. `handle.db.transaction(..., { accessMode: 'read only' })`, so one client, `begin read only` ... `commit`. In it, in this order:
   - (a) **The rights read**, one statement, the service's role name as its one bound parameter. In substance (the Tester does not assert its exact text):
     ```sql
     select
       has_database_privilege(current_user, current_database(), 'CREATE') as database_create,
       coalesce((select has_schema_privilege(current_user, n.oid, 'CREATE')
                 from pg_namespace n where n.nspname = 'public'), false) as public_create,
       exists (select 1 from pg_roles where rolname = coalesce($1::text, current_user)) as service_user_exists
     ```
     `$1` is `serviceUser` as given (`null` included), passed through drizzle's `sql` template as a value, never spliced and never through `sql.raw` or `sql.identifier`. The schema `public` is read by its row in `pg_namespace`, so a database without `public` gives `false`, not an error (probe: `has_schema_privilege(..., 'public', ...)` by name raises `3F000` there).
   - (b) `migrationRights` is true exactly when all three columns are `true`.
   - (c) **Only when `migrationRights` is true**, the applied count, read with `appliedMigrationCount(tx)` as today.
   - (d) Nothing else: no statement that writes, no `set role`, no grant, no temporary object.
3. Returns `{ migrationRights: true, applied: <count> }` or `{ migrationRights: false }`. Closes its pool in every case. On a failure it closes the pool (a failure to close is ignored) and throws the first error unchanged, as today.

Why the rights come before the count: a role with only `CONNECT` on a database whose migrations were applied without grants cannot even run the count's `to_regclass('drizzle.__drizzle_migrations')` (probe: `42501`, `permission denied for schema drizzle`), so count-first would report `unexpected_error` where the cause is the migration user's rights. Rights-first reports `migration_rights` there, and changes nothing in any other case: a connection, TLS or authentication failure still happens before the transaction (K3).

Cases (integration, in-process, each with `vi.spyOn(pg.Client.prototype, 'query')` recording each call's client (`this`), its statement text (`statementText(call[0])` from `tests/support/query-spy.ts`) and its bound values (the call's second argument when it is an array, else its first argument's `values`; drizzle 0.45.4 sends `client.query({ name, text, types }, values)`), and `vi.spyOn(pg.Pool.prototype, 'end')`; both restored after). "Normalized" is TASK-25.4's: lowercased, whitespace collapsed, a trailing `;` removed. "Stripped" is normalized with each single-quoted literal (`/'[^']*'/g`) replaced by `''`, since the rights read names the privilege `'CREATE'` as a literal.
- (a) **Rights hold** (the existing C1(c) test, on the pending database, as `TEST_DATABASE_URL`'s superuser): `readConnectionCheck(testConnectionConfig(url, 1), null)` resolves `{ migrationRights: true, applied: k }`, and the recorded statements are all on one client; the first matches `/^(begin|start transaction)\b.*\bread only$/`; the second contains `has_database_privilege`, `has_schema_privilege` and `pg_roles`; the last is `commit` or `rollback`; no stripped statement matches `/\b(create|insert|update|delete|alter|drop|truncate)\b/i`; `Pool.prototype.end` was called.
- (b) **The role name is bound**, on a G8 database made with `servicePrefix: 'Media_Svc"Q_'` (a quote in the name), connected as the migration role: `readConnectionCheck(testConnectionConfig(migrationUrl, 1), serviceRole)` resolves `{ migrationRights: true, applied: 0 }`; the rights read's bound values are exactly `[serviceRole]`; no recorded statement's text contains `serviceRole` or `Media_Svc`.
- (c) **Rights missing: no count read.** On a fresh G8 database, connected as the service role: `readConnectionCheck(testConnectionConfig(serviceUrl, 1), null)` resolves `{ migrationRights: false }`; the recorded statements are exactly three, on one client: `begin ... read only`, the rights read (bound values `[null]`), then `commit` or `rollback`; `Pool.prototype.end` was called.

**K3. `runConnectionCheck`. New form of TASK-25.4 C2 and C3, and of TASK-65.2 G7.**

In this order:
1. `config = loadMigrationConfig(env)`. A config error is thrown here (TASK-65.2 G1, G2), before any connection.
2. `serviceUser = serviceGrantee(config)` (TASK-65.2 G4): `null` without `MIGRATION_DATABASE_URL` or with the same user name in both URLs, since then the service's user is the user the check logs in as; otherwise `databaseUserName(config.databaseUrl)`. With `MIGRATION_DATABASE_URL` unset, no user-name rule applies to `DATABASE_URL` (G2), so a `DATABASE_URL` whose user name cannot be read is checked against `current_user`, which exists because it logged in: Compose and CI (superuser `media`) print three lines.
3. `reading = await readConnectionCheck(migratorConnectionConfig(config), serviceUser)`. With `MIGRATION_DATABASE_URL` set it connects with that URL and never with `DATABASE_URL`, whose password and host are never used (as G7).
4. Output, and nothing else (no logger line, no stack, no warning):
   - **Rights hold:** stdout exactly `connected\n<n> applied\nmigration rights: ok\n`, `<n>` the decimal count; stderr nothing; resolves `0`.
   - **Rights missing:** stdout nothing (not `connected`, not the count); stderr exactly `connection check failed: migration_rights\n`; resolves `1`.
   - **Any thrown error** in steps 1 to 3 (config, connection, TLS, authentication, query): stdout nothing; stderr exactly `connection check failed: <class>\n`, `<class>` = `classifyConnectionError(error)`; resolves `1`. Unchanged from TASK-25.4 C3.
   - In every case the pool opened is closed, and nothing read is written: no URL, host, port, user or role name, password, database name, server message, code or stack. Of what was read, only the count is printed.
- So `migration_rights` is reported only once the configuration loaded and the connection opened; a connection that fails keeps its class.

Cases: K5, K6, K7, and the in-process case (h) of K5.

**K4. The class list. New form of TASK-25.4 C6's return type only.** `ConnectionCheckFailure` gains `'migration_rights'`, placed before `'unexpected_error'` (K1). `classifyConnectionError` stays pure and its rules do not change: it never returns `migration_rights`, which comes only from a reading (K3), never from an error. Case (unit, `shared/tests/unit/connection-check-classify.spec.ts`, one test): an `Error` with `code: '42501'` (permission denied), alone and as the `cause` of an `Error`, gives `unexpected_error`. TASK-25.4 C6's other cases are not repeated.

**K5. M3: the restricted role is caught.** A new integration file, `shared/tests/integration/migration-rights-check.spec.ts`, on G8 databases (`createRoleDatabase()`), each dropped after. Runs are `runMigrateEntry(variables, args)` from `tests/support/migrate.ts`. A "marker URL" for a role name `R` is `postgres://<encodeURIComponent(R)>:<marker>@127.0.0.1:1/mkdb_4b2d` (its password, host and port are never used).
- (a) **`--check` on the restricted role alone, fresh database:** `{ NODE_ENV: 'test', DATABASE_URL: serviceUrl }` → exit 1, stdout `''`, stderr exactly `connection check failed: migration_rights\n`. The catalog snapshot (TASK-25.4's) is the same after as before. Fails on the Task's start commit, which exits 0 with `connected\n0 applied\n`.
- (b) **The migration run on the restricted role alone, as DRAFT-16:** `runMigrateEntry({ NODE_ENV: 'test', DATABASE_URL: serviceUrl }, [])` on a fresh G8 database → exit 1, a pino line `msg: 'migration failed'` at level 60 (TASK-25.4 C5); nothing applied: `to_regnamespace('drizzle')` is null and `public` holds no relation (read by `adminQuery`). (Probe: `CREATE SCHEMA IF NOT EXISTS "drizzle"` as that role → `42501` `permission denied for database`.) This already holds today; the case pins it beside (a).
- (c) **A `DATABASE_URL` naming a missing role:** `{ NODE_ENV: 'test', MIGRATION_DATABASE_URL: migrationUrl, DATABASE_URL: <marker URL for media_absent_<12 hex>> }` (a role that does not exist), fresh database → exit 1, stdout `''`, stderr exactly `connection check failed: migration_rights\n`.
- (d) **Rights-first:** a G8 database migrated as the migration role without granting (`runMigrateEntry({ NODE_ENV: 'test', DATABASE_URL: migrationUrl }, [])`, exit 0), then `--check` with `{ NODE_ENV: 'test', DATABASE_URL: serviceUrl }` → stderr exactly `connection check failed: migration_rights\n`, exit 1, stdout `''` (not `unexpected_error`: K2's reason).
- (h) **In-process, the pool closed:** `runConnectionCheck({ NODE_ENV: 'test', DATABASE_URL: serviceUrl }, output)` with a collecting output and `vi.spyOn(pg.Pool.prototype, 'end')` resolves `1`, writes `{ stdout: '', stderr: 'connection check failed: migration_rights\n' }`, and `end` was called.

**K6. M4: three lines, nothing changed.** Same file.
- (e) **Fresh database, migration and service roles:** `{ NODE_ENV: 'test', MIGRATION_DATABASE_URL: migrationUrl, DATABASE_URL: serviceUrl }` → exit 0, stdout exactly `connected\n0 applied\nmigration rights: ok\n`, stderr `''`. The catalog snapshot is the same after as before (in particular no `drizzle` schema), and so are the database's `datacl` and `public`'s `nspacl` (read by `adminQuery`): no grant ran.
- (f) **After a migration run:** `runMigrateEntry` without `--check`, same variables (exit 0, grants applied, TASK-65.2 G6), then `--check` with them → exit 0, stdout exactly `connected\n<expectedMigrationCount()> applied\nmigration rights: ok\n`, stderr `''`; the catalog snapshot and every `relacl` in `public` and `drizzle` are the same after the check as before it.
- (g) **No `MIGRATION_DATABASE_URL`, a `DATABASE_URL` with no user name (K3 step 2):** `{ NODE_ENV: 'test', DATABASE_URL: <migrationUrl with its user name removed, password kept>, PGUSER: migrationRole }` on a fresh G8 database → exit 0, stdout exactly `connected\n0 applied\nmigration rights: ok\n`. (Probe: pg 8.23.1 logs in as `PGUSER` when the URL has no user name.)

**K7. No output holds what was read.** At full depth. In every `--check` Run of K5 and K6, and in (h)'s written text, neither stream contains: the migration role's name, the service role's name, either role's password (read from `migrationUrl` and `serviceUrl`), the database's name, (c)'s absent role name and its marker, `mkdb_4b2d`, `127.0.0.1`, `permission denied` or `42501`. (b)'s migration run is not under this clause: TASK-25.4 C5 left the text of `migration failed` unpinned, and it logs the error.

**K8. Existing tests: two lines move to three (M2's sentence).** Only the expected text changes; no case is removed or added beyond K2(a).
- `shared/tests/integration/migrate-check.spec.ts`:
  - "C2: a Run writes `connected` and `0 applied`..." → stdout `connected\n0 applied\nmigration rights: ok\n`;
  - "C1(b)" → stdout `connected\n${applied} applied\nmigration rights: ok\n`;
  - "C1(c)" → K2(a) (the call `readConnectionCheck(testConnectionConfig(url, 1), null)`, its result, the stripped write check, the second statement);
  - "C2: runConnectionCheck writes..." → `{ stdout: \`connected\n${applied} applied\nmigration rights: ok\n\`, stderr: '' }`;
  - "C4(b)" → stdout `connected\n0 applied\nmigration rights: ok\n`;
  - the file's header comment may say "as the migrator would" for "as the service would". The C1(a), C3 and C5 tests are unchanged.
  - The `--check` databases here are made by `TEST_DATABASE_URL`'s superuser (`createTestDatabase()`), who has `CREATE` on the database and on `public` and exists: three lines.
- `shared/tests/integration/database-tls-handshake.spec.ts`: the test "with DATABASE_CA_CERT in %s, --check connects over verified TLS despite sslmode=disable" → `{ code: 0, stdout: 'connected\n0 applied\nmigration rights: ok\n', stderr: '' }`. Nothing else.
- `shared/tests/integration/migration-grants.spec.ts` (**not in the brief's file list; see the report**): "G7 (a)" → stdout `` `connected\n${await expectedMigrationCount()} applied\nmigration rights: ok\n` `` (its `DATABASE_URL` names the existing service role, and the migration role owns the database). Nothing else; G7(b) is unchanged.
- **Support:** `catalogSnapshot` (and `collectingOutput` if K5(h) uses it) are defined in `migrate-check.spec.ts` today; with a second file needing them they move unchanged into a support module, `shared/tests/support/catalog.ts`, which both files import (Build's rule; a move by CLAUDE.md "Editing").

**K9. Comments.**
- `check.ts`: `readConnectionCheck`'s doc comment says it connects with the given config (the migrator's), reads the migration rights and, when they hold, the applied count, in one read-only transaction, and always closes its pool. `runConnectionCheck`'s says it reports whether the migrator can reach the database and migrate as configured, and writes only the result and the failure's class.
- `migrate.ts`, the comment above `--check`, becomes: `// \`--check\` connects as the migrator, reads the applied count and the migration user's rights, and changes nothing, so a deployment's settings can be tested before a deploy.`

---

**K10. The runbook, `docs/DEPLOY.md`.** Exact text, in the runbook's plain style. Nothing in "The users, the smoke token, the phone check and the spend" changes (Milestone 3).

(a) **"The steps, in Release order"**: only the connection check's row changes, its "Who" cell:

```
| Pre-launch Checklist (item 3) | Release Engineer | [Connection check](#connection-check) |
```

The owner's link is part of the existing row "Database and secrets, on both the service and the job"; no row is added; the order is unchanged (the Database row comes before the Connection check row, both before the **last** row).

(b) **"Database and secrets, on both the service and the job"**:
- The **Who** line becomes:
  ```markdown
  **Who:** the owner, Pre-launch Checklist item 3. The job's secret group below comes before the [connection check](#connection-check) and the deploy.
  ```
- New text inserted after the paragraph "Leave `NODE_ENV`, `HOST` and `PORT` as the image sets them." and before the paragraph "**Never set `DATABASE_ALLOW_PLAINTEXT`...**":

```markdown
On **the job only:** the migration user's connection string, in a secret group of its own. The migrator connects with `MIGRATION_DATABASE_URL`, the addon's admin user, which the migrations need to create the schema and the tables (the connection check's third line shows it may), and then grants the service's user what it needs. The service never reads it and keeps the ordinary `DATABASE_URL`. In Northflank, in the project:

1. **Secret groups:** create a new secret group, `media-mcp-migrate-admin`. A new group, so the existing one that gives both workloads `DATABASE_URL` stays as it is.
2. **In it, Linked addons:** the PostgreSQL addon. Tick only the connection string whose name ends in `_ADMIN` (the URI form, as for `DATABASE_URL`), and give it the alias `MIGRATION_DATABASE_URL`. Unedited.
3. **Restrictions:** apply the group to the job `media-mcp-migrate` only. Never to the service `media-mcp`.
4. **Save.** Tell the Manager only that it is done: no value, no name of the string's user.

The exact label of each control follows Northflank's interface on the day; the four facts that must hold are: a separate group, only the `_ADMIN` connection string, the alias `MIGRATION_DATABASE_URL`, the job alone.
```

(c) **"Connection check"**: the section, from its **Who** line down to the classes table's last row, becomes the following. The paragraph after the table changes only in its first sentence. Its last sentence ("If full verification cannot be met ...") stays as it is.

````markdown
**Who:** the Release Engineer, Pre-launch Checklist item 3, after the owner has linked `MIGRATION_DATABASE_URL` to the job ([Database and secrets](#database-and-secrets-on-both-the-service-and-the-job)). It runs once, before the yes (L10).

The Release Engineer starts one run of the job `media-mcp-migrate` with the operator token (the role `media-mcp-operator`, as [Operations agents do on their own](OWNER-PREFERENCES.md#operations-agents-do-on-their-own) says), as a per-run override that changes no setting of the job: the image by the Release Candidate's verified `build-<SHA>` digest, `ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>`, and the command:

```sh
node dist/db/migrate.js --check
```

The job's own image and command stay as they are: the override is for that run only.

It connects as the migrator does, with `MIGRATION_DATABASE_URL` when it is set and `DATABASE_URL` otherwise, and still validates `DATABASE_URL` to find the service's user. It reads how many migrations are applied, whether the migration user may create (`CREATE` on the database and on the schema `public`), and whether the service's user exists, and changes nothing. It must end `SUCCESS` and print exactly these three lines:

```text
connected
0 applied
migration rights: ok
```

The Release Engineer records the digest, the run's status and those three lines, no other log text, and never the token. `connected` with any count but `0` means the database is not empty: it goes to the Manager.

A failure prints only one line, `connection check failed: <class>`. What each class most likely means:

| Class | Most likely |
|---|---|
| `config_invalid` | `DATABASE_URL` is missing on the job; `DATABASE_URL` or `MIGRATION_DATABASE_URL` is not a valid connection string; with `MIGRATION_DATABASE_URL` set, the user name in either one cannot be read with certainty (no user name, or a `user` query parameter); or `DATABASE_CA_CERT` is not PEM |
| `tls_certificate` | The server's certificate does not verify: it does not chain to a public authority or to `DATABASE_CA_CERT`, or it does not name the host in `MIGRATION_DATABASE_URL` (in `DATABASE_URL` when that is unset). Set or fix `DATABASE_CA_CERT` |
| `tls_not_supported` | The database does not accept TLS. Turn TLS on in the addon; never turn verification off |
| `tls_failed` | The TLS handshake failed for another reason, such as a protocol the server and the client do not share |
| `authentication_failed` | The user or the password in `MIGRATION_DATABASE_URL` (in `DATABASE_URL` when that is unset) was refused: link the addon's string again |
| `database_not_found` | The database the string names does not exist |
| `host_not_found` | The host name does not resolve: the job does not reach the addon's private network, or the string is not the addon's |
| `connection_refused` | Nothing answers on that host and port: the addon is stopped, or the port is wrong |
| `timeout` | The database did not answer in time: the addon is starting, or the network path is blocked |
| `migration_rights` | `MIGRATION_DATABASE_URL` is missing on the job, or is not the admin string, or `DATABASE_URL`'s user does not exist |
| `unexpected_error` | Anything else |

Any failure goes to the Manager, with its class only. If full verification cannot be met (the check fails on the certificate and no CA or host name fixes it), the Manager decides; only a connection without encryption would go to the owner.
````

(d) **"Verify the Release Candidate's image"**, one sentence (TASK-65.1's other text there stays): "The connection check runs the Release Candidate's image with `DATABASE_URL`, so the owner gets only a digest that passed `rollback`'s verification." becomes:
> The connection check runs the Release Candidate's image with the job's connection strings, and the owner's Northflank row creates the job and the service from it, so only a digest that passed `rollback`'s verification is used.

(e) **Left as they are, checked:** the intro (the Release Engineer already has a row of its own, the image's verification); "The service's image" ("uses that digest for the connection check" stays true); "Northflank: the role, the token, the job and the service"; the last paragraph's "the connection check, are not repeated" (it is about Releases after the first passing one; this batch's Release is still before it, spec 4.5, and later Releases repeat neither the link nor the check).

**K11. `tests/deploy-runbook.test.mjs` (M7).** Every check stays a function of the runbook's text returning its problems; each new or changed check is shown failing on a broken copy. Phrases are matched on `sectionText(text, heading)` (whitespace collapsed), so a wrapped line still matches.

(a) **`checkConnection` changes** (the test "C3: ..." keeps calling it):
- The two-line block check becomes `/```text\nconnected\n0 applied\nmigration rights: ok\n```/`, problem `the three expected lines are not a block of their own`.
- New, on `sectionText(text, '### Connection check')`, each a problem when missing:
  - `**Who:** the Release Engineer` (and a problem when the section holds `**Who:** the owner`);
  - `per-run override that changes no setting of the job`;
  - `` the Release Candidate's verified `build-<SHA>` digest ``;
  - `` after the owner has linked `MIGRATION_DATABASE_URL` ``;
  - `never the token`.
- New, on the classes table's rows:
  - the `migration_rights` row's second cell equals exactly `` `MIGRATION_DATABASE_URL` is missing on the job, or is not the admin string, or `DATABASE_URL`'s user does not exist ``;
  - the `config_invalid` row's second cell contains `` `DATABASE_URL` ``, `` `MIGRATION_DATABASE_URL` `` and `cannot be read with certainty`;
  - the `authentication_failed` row's second cell contains `` `DATABASE_URL` `` and `` `MIGRATION_DATABASE_URL` ``.
- Unchanged: the command on a line of its own, `` `media-mcp-migrate` ``, `` `SUCCESS` ``, the failure line, and every class of the `ConnectionCheckFailure` union in `check.ts` having a row (so `migration_rights` and its row land together, and M7's "the classes table still matches check.ts" holds).

(b) **`checkSteps` changes:** the expected rows are the v1-shared-service spec's runbook table (as today) with **one delta, from v1-video-submissions spec 4.5**: the row whose third cell starts with `**Connection check` has its Who `Release Engineer`. The check asserts exactly one such spec row exists. Nothing else of the spec's table is overridden.

(c) **New `checkMigrationAdmin(text)`**, and a new test "M7 (TASK-65.3): the owner links the admin string to the job alone, in a group of its own", on `sectionText(text, '### Database and secrets, on both the service and the job')`. A problem for each phrase missing:
  1. separate group: `` create a new secret group, `media-mcp-migrate-admin` ``;
  2. only the admin string: `` Tick only the connection string whose name ends in `_ADMIN` ``;
  3. the alias: `` give it the alias `MIGRATION_DATABASE_URL` ``;
  4. the job alone: `` apply the group to the job `media-mcp-migrate` only `` and `` Never to the service `media-mcp` ``;
  5. the four facts: `` the four facts that must hold are: a separate group, only the `_ADMIN` connection string, the alias `MIGRATION_DATABASE_URL`, the job alone ``;
  6. what the owner tells: `no value, no name of the string's user`.

(d) **Broken copies** (with `broken` or `brokenLoose` as the file has them), each asserting the named check returns a problem:
- `checkConnection`: the third line removed (`'0 applied\nmigration rights: ok\n'` → `'0 applied\n'`); `**Who:** the Release Engineer` → `**Who:** the owner`; `per-run override` → `manual run`; the `migration_rights` row's first cell un-coded (`` | `migration_rights` | `` → `| migration rights |`, problem `failure class missing: migration_rights`); the `config_invalid` row's line replaced by today's (`` | `config_invalid` | `DATABASE_URL` is missing on the job or not a valid connection string, or `DATABASE_CA_CERT` is not PEM | ``), which names `MIGRATION_DATABASE_URL` nowhere; the `authentication_failed` row's line replaced by today's (`` | `authentication_failed` | The user or the password in `DATABASE_URL` was refused: link the addon's string again | ``).
- `checkSteps`: the connection check's row with Who `The owner` (`| Release Engineer | [Connection check](#connection-check) |` → `| The owner | [Connection check](#connection-check) |`).
- `checkMigrationAdmin`, one per fact: `create a new secret group` → `reuse the secret group`; `` ends in `_ADMIN` `` → `` ends in `_URI` ``; `` the alias `MIGRATION_DATABASE_URL` `` → `` the alias `DATABASE_URL` ``; `` to the job `media-mcp-migrate` only `` → `` to the job `media-mcp-migrate` and the service `media-mcp` ``.
- The existing broken copies stay and must still pass (the `'connected\n0 applied'` one still finds that text in the three-line block).

(e) The new text must keep every TASK-25.8 and TASK-65.1 check green: no `gh secret set`/"Environment secret `X`" form for `MIGRATION_DATABASE_URL`, no host, no token-shaped run (none of the new names mixes upper case, lower case and digits over 24 characters), only `<...>` placeholders.

---

## Criteria to clauses

| Criterion | Clauses |
|---|---|
| #1, M3 | K5 (a) to (d), (h); K3; K2 (c); K7 |
| #2, M4 with M2's other half | K6 (e) to (g); K2 (a), (b); K3; K7; K8 (the two-line tests move to three) |
| #3, M7 | K10; K11 (the four facts, the third line, the `migration_rights` row with `check.ts`, both variables, the Release Engineer and the override) |
| (supporting) | K1 interface, K4 class list, K9 comments |

## Left out on purpose

- The smoke user's key sentence and the phone check's three steps (spec 4.4's last runbook sub-bullet): Milestone 3. M8: live Release evidence.
- Trying the rights (a `create` in a rolled-back transaction): the spec says read, never tried; `CREATE` on `drizzle` or on an existing table's schema beyond `public` is not read either (the migrator creates `drizzle` with the database's `CREATE`).
- Whether the service's user can log in, has `CONNECT`, or holds the grants: the migrator grants on each run (TASK-65.2); the check asks only that the role exists, as the spec says.
- Whether `MIGRATION_DATABASE_URL` and `DATABASE_URL` name the same host and database: not asked by the spec (TASK-65.2's Left out).
- A `DATABASE_URL` naming an existing role that is not the addon's: indistinguishable to the check; not pinned.
- The classifier's matrix (TASK-25.4 C6) and the config matrix (TASK-65.2 G1, G2): pinned once there; K4 adds one case, K5/K6 none of theirs.
- Exact SQL text of the rights read: K2 fixes its meaning and the spy asserts its functions and bound values, not its formatting.
- The runbook's intro sentence on who records Pre-launch items, and the last paragraph's "not repeated": still true (K10(e)).
- `docs/RELEASES.md`, `.local/DEPLOYMENT.md`, the spec files: not this Task's.

## Probe notes (PostgreSQL 18.7, the disposable test server, scratch roles and databases `probe_653_*`, all dropped)

Database `probe_653_db` owned by `probe_653_owner` (LOGIN, NOSUPERUSER, NOCREATEDB, NOCREATEROLE), PUBLIC's database rights revoked; `probe_653_conn` with `CONNECT` only; `probe_653_dbcreate` with `CONNECT` and `CREATE` on the database. Each read in `begin read only` ... `commit`:

| Role | `has_database_privilege(current_user, current_database(), 'CREATE')` | `has_schema_privilege(current_user, 'public', 'CREATE')` (by name and by `pg_namespace` oid) | `pg_roles` readable |
|---|---|---|---|
| owner (member of `pg_database_owner`) | t | t | yes |
| `CONNECT` only | f | f | yes (sees other roles; a missing one gives `false`) |
| `CONNECT` + `CREATE` on the database | t | f | yes |
| superuser `media` | t | t | yes |

- `CREATE SCHEMA IF NOT EXISTS "drizzle"` as the `CONNECT`-only role: `42501` `permission denied for database probe_653_db` (DRAFT-16's error).
- With `drizzle.__drizzle_migrations` created by the owner and no grant, the `CONNECT`-only role's `select to_regclass('drizzle.__drizzle_migrations')` fails `42501` `permission denied for schema drizzle` (why K2 reads the rights first).
- `exists (select 1 from pg_roles where rolname = coalesce($1::text, current_user))`: bound `probe_653_Q"x` (an existing quoted role) → t; `null` → t; `probe_653_q"x` (other case) → f; a missing name → f. Through drizzle 0.45.4 `sql` with a value inside `db.transaction(..., { accessMode: 'read only' })`: the statements are `begin read only`, the select with `$1::text`, `commit`; pg 8.23.1 receives `client.query({ name, text, types }, values)`, the role name only in `values`.
- A database whose `public` was dropped: `has_schema_privilege(current_user, 'public', 'CREATE')` → `3F000` `schema "public" does not exist`; the `pg_namespace` form → `false`.
- `postgres://:<password>@host/db` with `PGUSER` set: pg 8.23.1 logs in as `PGUSER` (`current_user` = that role).

Referee Rounds: 1 (Round 1 green). Task Check by the Team lead on the squashed commit 0a9ab3a, 2026-12-11: shared lint passed (106 files), typecheck passed, unit 975 of 975 (23 files), integration 227 of 227 (18 files) on PostgreSQL 18.7; root npm test 2257 of 2257; check-links all resolve; no role or database left on the test server. K9's comments and K1's removal were read by the Referee and the Team lead, since no test covers them.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Done in pull request #111. The connection check reads the migration user's rights and prints a third line, migration rights: ok, or only the class migration_rights; the runbook holds the owner's step and says the Release Engineer starts the check. Proof: docs/specs/v1-video-submissions/milestone-1-evidence.md, criteria M3, M4, M7.
<!-- SECTION:FINAL_SUMMARY:END -->
