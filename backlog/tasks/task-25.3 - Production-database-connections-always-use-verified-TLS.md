---
id: TASK-25.3
title: Production database connections always use verified TLS
status: Done
assignee: []
created_date: '2026-12-10T23:08:55Z'
updated_date: '2026-12-10T23:36:42Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 101000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 3 (TASK-25). Spec 4.2 'Deployment hardening', row 'TLS-only database in production'. Criterion L1. Files: shared/src/config.ts, shared/src/db/client.ts, shared/compose.yaml; tests: a new shared/tests/unit/database-tls.spec.ts, and existing callers of connectDatabase kept green. Trap: node-postgres lets a parsed URL's ssl* parameters override explicit ssl, so they are removed from the URL.
Way: Contract First. Way Signals: 1 yes (new env names DATABASE_CA_CERT and DATABASE_ALLOW_PLAINTEXT in the base config, and the pool options builder used by the service, the migration entry point and Task 4); 2 yes, unsure (it guards the database credentials in transit), so taken as yes; 3 no; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 In production the pool options builder returns a connectionString with every ssl* query parameter removed (sslmode=disable, sslrootcert and the rest) and ssl { rejectUnauthorized: true }, plus ca when DATABASE_CA_CERT is set. Proof: shared/tests/unit/database-tls.spec.ts
- [x] #2 Only DATABASE_ALLOW_PLAINTEXT=true turns the rule off; outside production the URL is used as it is. Proof: the same spec
- [x] #3 Both loadConfig and loadMigrationConfig carry the TLS settings, and connectDatabase builds its pool from the builder. Proof: the same spec, both loaders and a captured pg.Pool config
- [x] #4 compose.yaml sets DATABASE_ALLOW_PLAINTEXT=true on the migrate and app services. Proof: the same spec reads compose.yaml; pnpm run smoke:compose on the owner's machine
- [x] #5 No config error echoes the URL or the CA. Proof: the same spec, marker strings in both values
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-25.3, `shared/src/config.ts`, `shared/src/db/client.ts`, `shared/compose.yaml`), approved by the Team lead on 2026-12-10

**Cited, not restated (context only, no new test):**
- TASK-25.1 terms, **Production**: the parsed `NODE_ENV` is `production`, `NODE_ENV` unset included.
- TASK-25.1 interface, **Errors**: `AppError`, code `config_invalid`, status 500, message `Invalid configuration (<NAME>: <code>; ...)`, naming variables and never containing a value from `env`.
- TASK-25.1 C6, the reading of `UPLOAD_STORAGE_ALLOW_MEMORY`, which C2 below reuses for `DATABASE_ALLOW_PLAINTEXT`.
- TASK-25.1 C8, `UPLOAD_STORAGE_ALLOW_MEMORY` in compose.yaml. This Task leaves it as it is.

**Interface touched**
- Two new base variables in `baseVariables`, so both `loadConfig` and `loadMigrationConfig` read them: `DATABASE_ALLOW_PLAINTEXT` and `DATABASE_CA_CERT`.
- `mapBase` adds two fields, so `Config` and `MigrationConfig` both have them:
  - `databaseAllowPlaintext: boolean`
  - `databaseCaCert: string | null`, the normalized PEM text (C3), or null.
- `databaseUrl` stays the URL exactly as `DATABASE_URL` gave it. The config loaders never rewrite it.
- New, in `shared/src/db/client.ts`:
  - `export type DatabaseConnectionConfig = Pick<MigrationConfig, 'nodeEnv' | 'databaseUrl' | 'databasePoolMax' | 'databaseAllowPlaintext' | 'databaseCaCert'>`
  - `export function databasePoolOptions(config: DatabaseConnectionConfig): pg.PoolConfig`, the pool options builder. It is pure: no I/O, and it does not read `process.env`.
- `connectDatabase(config: DatabaseConnectionConfig): DatabaseHandle` replaces today's `Pick<Config, 'databaseUrl' | 'databasePoolMax'>`. `DatabaseHandle` does not change.
  - `src/main.ts` passes a `Config` and `src/db/migrate.ts` passes a `MigrationConfig`. Both still type-check with no change, and neither file is edited.
- `shared/compose.yaml`: the `&app-env` mapping.

Terms:
- **TLS parameter**: a query parameter of `DATABASE_URL` whose decoded name (as `URLSearchParams` reads it), compared without regard to case, starts with `ssl` or is `uselibpqcompat`.
  - The installed pg 8.23.1 / pg-connection-string 2.14.1 parser reads `ssl`, `sslmode`, `sslcert`, `sslkey`, `sslrootcert`, `sslnegotiation` and `uselibpqcompat`. Each of them overrides an explicit `ssl` pool option, or changes how TLS is negotiated.
  - `sslpassword`, `sslcrl` and any other `ssl*` name are not read today, but are removed too.
  - Every occurrence of a repeated name is removed.
- **TLS rule applies**: production (TASK-25.1 terms) and `databaseAllowPlaintext` is false.

**C1. Pool options when the TLS rule applies.** `databasePoolOptions` returns exactly these keys:
- `connectionString`: `databaseUrl` with every TLS parameter removed.
  - Every other part is unchanged: protocol, user, password, host, port, path, fragment, and the remaining parameters with their names, values and order.
  - With no parameter left, the URL has no `?`.
  - With no TLS parameter present, the string is identical to `databaseUrl`.
  - Examples, all with the TLS rule applying:
    - `postgres://u:p@db.example.test:5432/media?sslmode=disable` → `postgres://u:p@db.example.test:5432/media`
    - `postgres://u:p@db.example.test/media?application_name=mcp&sslmode=no-verify&sslrootcert=/x.pem&uselibpqcompat=true&SSL=0` → `postgres://u:p@db.example.test/media?application_name=mcp`
    - `sslmode=verify-full`, `ssl=true`, `sslnegotiation=direct`, `sslcert`, `sslkey` and `sslpassword` are each removed in the same way.
- `ssl`: `{ rejectUnauthorized: true }` when `databaseCaCert` is null, and `{ rejectUnauthorized: true, ca: databaseCaCert }` when it is set. It has no other key, no `checkServerIdentity` among them, and no `ca` key when there is no CA.
- `max: databasePoolMax`, `connectionTimeoutMillis: 5000`, `idleTimeoutMillis: 30000`, as today.
- The result never depends on what the URL said about TLS: for each URL above the `ssl` value is the same.

**C2. When the TLS rule does not apply, options are as today.** `databasePoolOptions` returns `{ connectionString: databaseUrl, max: databasePoolMax, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 }`:
- the URL identical, TLS parameters kept;
- no `ssl` key;
- `databaseCaCert` ignored.

This holds when:
- (a) `nodeEnv` is `development` or `test`, whatever `databaseAllowPlaintext` is; or
- (b) production with `databaseAllowPlaintext` true, the CA ignored even when it is set.

`DATABASE_ALLOW_PLAINTEXT` values:
- It is read as TASK-25.1 C6 reads `UPLOAD_STORAGE_ALLOW_MEMORY`: exactly `true` or `false`, and unset or `''` means false.
- Any other value, for example `TRUE`, `1`, `yes` or ` true`, throws `config_invalid`. The message contains `DATABASE_ALLOW_PLAINTEXT` and not the value.
- This holds in every `NODE_ENV`, from both loaders.

**C3. `DATABASE_CA_CERT`.** Read by both loaders in every `NODE_ENV`. Unset or `''` gives `databaseCaCert: null`. Otherwise:
1. Normalization, in this order:
   - each literal two-character `\n` sequence (backslash, `n`) becomes a newline, so a value pasted on one line is accepted (base64 has no backslash, so this cannot change a valid certificate);
   - each CRLF becomes LF;
   - leading and trailing whitespace is removed.
2. Shallow shape check on the normalized text. It must be one or more blocks separated only by whitespace, and nothing else. Each block is:
   - the line `-----BEGIN CERTIFICATE-----`;
   - one or more lines of `[A-Za-z0-9+/=]+`;
   - the line `-----END CERTIFICATE-----`.

   The certificate is not decoded or parsed.
3. Valid: `databaseCaCert` is the normalized text. A PEM given with real LF newlines, the same PEM with `\n` escapes, and the same PEM with CRLF all give the same string. A two-certificate bundle is accepted as one string.
4. Invalid, for example:
   - no BEGIN line;
   - a `-----BEGIN PRIVATE KEY-----` block;
   - text before or after the blocks;
   - a body line with `!`;
   - whitespace only.

   It throws `config_invalid`, and the message contains `DATABASE_CA_CERT`. It is reported in the same message as the other invalid variables, as a schema issue.

**C4. Both loaders carry the settings.** For the same `env`, `loadConfig(env)` and `loadMigrationConfig(env)` give equal `nodeEnv`, `databaseUrl`, `databasePoolMax`, `databaseAllowPlaintext` and `databaseCaCert`.
- So `databasePoolOptions` gives equal options from either config.
- With `NODE_ENV` unset and `DATABASE_URL` holding `sslmode=disable`, `databasePoolOptions(loadMigrationConfig(env))` (and the same from `loadConfig` with the service variables) has C1's options.
- Production with neither new variable set is a valid config for both loaders. `DATABASE_CA_CERT` is optional and nothing new is required.
- Both configs stay frozen.

**C5. `connectDatabase` builds its pool from the builder.**
- It calls `new pg.Pool(databasePoolOptions(config))` and adds, drops and changes no key.
- Capturing the options: creating the pool opens no connection, and pg-pool keeps a copy of its options as `pool.options` (typed in @types/pg 8.23.1 as `options: PoolOptions`).
  - For each config of C1 and C2, `connectDatabase(config).pool.options` matches `databasePoolOptions(config)` (`toMatchObject`). pg-pool adds its own defaults such as `min`.
  - The test calls `handle.close()` after each.
  - No injectable constructor and no module mock are needed.

**C6. Nothing echoes the URL or the CA.** At full depth.
- `loadConfig` or `loadMigrationConfig` gets a `DATABASE_URL` whose password is a marker string, a `DATABASE_CA_CERT` that is invalid and holds a second marker in a body line, and another invalid variable (for example `PORT=0` for `loadConfig`).
  - It throws one `config_invalid`.
  - Its message names `DATABASE_CA_CERT` and the other variable, and contains neither marker nor any line of the CA value.
  - The same holds for an invalid `DATABASE_ALLOW_PLAINTEXT` given beside the marker URL.
- `databasePoolOptions` called directly, with the TLS rule applying and a `databaseUrl` that does not parse as a URL (for example `not a url MARKER`), throws `AppError` with `config_invalid`, status 500 and exactly the message `Invalid configuration (DATABASE_URL: invalid_url)`.
  - It never throws the `TypeError` from `new URL`, which carries the input in `input`.
  - The thrown error's message, and its `cause` if it has one, do not contain the marker.
- Outside the rule the URL is not parsed (C2).

**C7. compose.yaml.**
- `shared/compose.yaml` sets `DATABASE_ALLOW_PLAINTEXT: "true"` (a quoted string) in the `&app-env` mapping under `x-app`. It is the line right after the `DATABASE_URL:` line, indented as that line is (4 spaces).
- The `migrate` service inherits it through `<<: *app`, which has no `environment:` of its own, and the `app` service through `<<: *app-env`. Neither service gets the line itself.
- The name `DATABASE_ALLOW_PLAINTEXT` appears nowhere else in the file, comments included.
- No other line changes. A one-line comment above it that does not contain the name is allowed, for example `# The local database has no TLS. Forbidden on Northflank.`
- The test reads the file as text, since no YAML parser is among the dependencies:
  - the name occurs on exactly one line;
  - that line, trimmed, is `DATABASE_ALLOW_PLAINTEXT: "true"`;
  - its index is greater than the index of the line whose trimmed text is `environment: &app-env` and less than the index of the line `services:`;
  - the `migrate:` block (from `  migrate:` to `  app:`) contains no `environment:` line;
  - the `app:` block contains the trimmed line `<<: *app-env`.

**C8. Changes to existing expectations.** Nothing else changes.
- `shared/tests/unit/config.spec.ts`, "applies fixture-safe defaults": the `defaults` object gains `databaseAllowPlaintext: false` and `databaseCaCert: null`.
- `shared/tests/integration/helpers.ts:24`, the `connectDatabase` argument gains `nodeEnv: 'test', databaseAllowPlaintext: false, databaseCaCert: null`.
- `shared/tests/integration/database.spec.ts:66`, the same three fields are added to the `connectDatabase` argument.
- With `nodeEnv: 'test'`, both integration callers keep today's plaintext connection to the test server (C2(a)).

**Criteria to clauses**
- #1: C1, C3
- #2: C2
- #3: C4, C5
- #4: C7
- #5: C6, C3(4)
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit b305c982a9b6aef55a0152a447f0e02c7b0bf4cc, 2026-12-10T23:26Z (UTC).

Referee Rounds: 1 (green, joined at c312960). Tests shown failing at b305c98: 74 of 76 new tests and config.spec's defaults test failed for want of the code; 2 'as today' guards passed. Criterion 4's Compose smoke part runs at Milestone level on the owner's machine.
<!-- SECTION:NOTES:END -->
