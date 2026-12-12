---
id: TASK-66.1
title: Video jobs have a table
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:43Z'
updated_date: '2026-12-12T06:34:52Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-66
ordinal: 162000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 2 (TASK-66), spec section 4.2, The job and its States, and Code health items 1 and 3. One additive migration adds the table video_jobs, with the columns the spec's table names, status as text with a CHECK, and the Drizzle schema for it. One pgErrorCode helper in shared/src/db/errors.ts walks DrizzleQueryError.cause and replaces the hand casts in users/service.ts and logger.ts. Nothing reads or writes the table yet. Files: shared/src/db/schema.ts, one new migration under shared/migrations/ with its snapshot and the journal, new shared/src/db/errors.ts, shared/src/users/service.ts, shared/src/logger.ts; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a database schema that every later Task of this Milestone and Milestone 3 writes to. 2 no: it stores nothing yet and changes no permission. 3 no: no criterion is about what a caller sees on a failure. 4 yes, but 1 rules Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The table (spec 4.2, The job): video_jobs holds the columns the spec names; (user_id, request_id) is unique; status takes only reserved, submitted, submit_unknown, rejected, completed and provider only fake, openrouter, each by a CHECK; provider_job_id is present exactly when the status is submitted or completed, and rejection exactly when it is rejected; the foreign key to users is ON DELETE RESTRICT. Proof: a new integration test file against PostgreSQL 18 that inserts rows and asserts each refusal by its PostgreSQL error code
- [x] #2 Additive (spec 4.2, D13): the migration only creates the table and its indexes and changes no existing table, and the service is ready once it is applied. Proof: the same integration file compares the other tables' columns before and after the migration and reads readiness; the existing integration suites pass unchanged
- [x] #3 Code health (spec 4.2): pgErrorCode returns the PostgreSQL error code of an error or of any cause in its chain, and null when there is none; users/service.ts and logger.ts use it in place of their hand casts, with their behaviour unchanged. Proof: a new unit test file for pgErrorCode; the existing users and observability tests pass unchanged
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 10429c1 on task-66-fake-text-video-jobs, 2026-12-12T00:56:27Z.

The approved Task Contract (approved by the Team lead on 2026-12-12, as drafted. One reading the Team lead took: the logger's two casts are replaced by errorField, a second helper in the same file that reads one link's own code or constraint, and not by pgErrorCode, because the logger logs codes of any origin and tests/unit/observability.spec.ts pins that output; the spec's aim, no hand cast left in either file, holds):

# Task Contract: TASK-66.1, Video jobs have a table

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2, "The job" and "Code health carried by TASK-9". Earlier clauses cited: none (this Task changes and depends on no earlier Task Contract).
Files: `shared/src/db/schema.ts`; `shared/migrations/0006_video_jobs.sql` with `meta/0006_snapshot.json` and `meta/_journal.json`; new `shared/src/db/errors.ts`; `shared/src/users/service.ts`; `shared/src/logger.ts`. Nothing reads or writes `video_jobs` in this Task.

## C1. The exports of `shared/src/db/schema.ts`

Added beside the existing tables, changing none of them:

```ts
export const videoJobStatuses = ['reserved', 'submitted', 'submit_unknown', 'rejected', 'completed'] as const;
export type VideoJobStatus = (typeof videoJobStatuses)[number];
export const videoJobProviders = ['fake', 'openrouter'] as const;
export type VideoJobProvider = (typeof videoJobProviders)[number];
/** The rejections that are not a provider HTTP status. */
export const videoJobRejectionReasons = ['input_unavailable', 'key_changed', 'interrupted'] as const;
export type VideoJobRejectionReason = (typeof videoJobRejectionReasons)[number];
export const videoJobs = pgTable('video_jobs', { ... }, (table) => [ ... ]);
export type VideoJob = typeof videoJobs.$inferSelect;
export type NewVideoJob = typeof videoJobs.$inferInsert;
```

## C2. The columns of `video_jobs`

No column has a database default: the application writes every value, and every time from its own clock.

| Drizzle name | SQL name | SQL type | Null | Drizzle builder |
|---|---|---|---|---|
| `id` | `id` | `uuid` | no, primary key | `uuid('id').primaryKey()` |
| `userId` | `user_id` | `uuid` | no | `uuid('user_id').notNull().references(() => users.id, { onDelete: 'restrict' })` |
| `requestId` | `request_id` | `text` | no | `text('request_id').notNull()` |
| `fingerprint` | `fingerprint` | `text` | no | `text('fingerprint').notNull()` |
| `provider` | `provider` | `text` | no | `text('provider', { enum: videoJobProviders }).notNull()` |
| `status` | `status` | `text` | no | `text('status', { enum: videoJobStatuses }).notNull()` |
| `keyRevision` | `key_revision` | `uuid` | no | `uuid('key_revision').notNull()` (no foreign key) |
| `prompt` | `prompt` | `text` | no | `text('prompt').notNull()` |
| `model` | `model` | `text` | no | `text('model').notNull()` |
| `settings` | `settings` | `jsonb` | no | `jsonb('settings').notNull()` (shape left to later Tasks) |
| `providerJobId` | `provider_job_id` | `text` | yes | `text('provider_job_id')` |
| `rejection` | `rejection` | `text` | yes | `text('rejection')` |
| `createdAt` | `created_at` | `timestamp with time zone` | no | `timestamp('created_at', { withTimezone: true }).notNull()` |
| `submittedAt` | `submitted_at` | `timestamp with time zone` | yes | `timestamp('submitted_at', { withTimezone: true })` |
| `finishedAt` | `finished_at` | `timestamp with time zone` | yes | `timestamp('finished_at', { withTimezone: true })` |

## C3. The constraints and index of `video_jobs`

Each refusal raises the PostgreSQL error below, whose `constraint` field is the name given. Each `CHECK` is written in the house style (`check('<name>', sql\`...\`)`) and its SQL in the migration lists the values as literals.

| Name | Rule | Violation |
|---|---|---|
| `video_jobs_pkey` | primary key `id` | `23505` |
| `video_jobs_user_request_unique` | `unique('video_jobs_user_request_unique').on(userId, requestId)` | `23505` |
| `video_jobs_user_id_users_id_fk` | `user_id` references `users.id`, `ON DELETE RESTRICT`: an insert for an unknown user is refused with `23503`, and a delete of a user who has a job with `23001` (PostgreSQL's code for a RESTRICT foreign key), leaving the user's row | `23503`, `23001` |
| `video_jobs_status_known` | `status in ('reserved', 'submitted', 'submit_unknown', 'rejected', 'completed')` | `23514` |
| `video_jobs_provider_known` | `provider in ('fake', 'openrouter')` | `23514` |
| `video_jobs_fingerprint_hex` | `fingerprint ~ '^[0-9a-f]{64}$'` | `23514` |
| `video_jobs_accepted_has_provider_job` | `(status in ('submitted', 'completed')) = (provider_job_id is not null)` | `23514` |
| `video_jobs_accepted_has_submitted_at` | `(status in ('submitted', 'completed')) = (submitted_at is not null)` | `23514` |
| `video_jobs_rejected_has_rejection` | `(status = 'rejected') = (rejection is not null)` | `23514` |
| `video_jobs_rejection_known` | `rejection is null or rejection in ('input_unavailable', 'key_changed', 'interrupted') or rejection ~ '^4[0-9]{2}$'` | `23514` |
| `video_jobs_finished_has_time` | `(status in ('completed', 'rejected')) = (finished_at is not null)` | `23514` |
| `video_jobs_status_idx` | `index('video_jobs_status_idx').on(status)`: an index, not a rule | none |

A `NOT NULL` column left null raises `23502`; C2's nullability is pinned by the column read in C5, not by one insert per column. The same `request_id` under two different users is accepted. `user_id` needs no index of its own: the unique constraint leads with it.

## C4. The migration

- `shared/migrations/0006_video_jobs.sql`, generated from `shared/` with `pnpm run db:generate --name video_jobs` (drizzle-kit, `shared/drizzle.config.ts`), with `meta/0006_snapshot.json` and a seventh `meta/_journal.json` entry (`idx` 6, `tag` `0006_video_jobs`) as drizzle-kit writes them. Not hand-written; if drizzle-kit emits anything beyond the next line, the schema is wrong, not the file.
- It holds only: `CREATE TABLE "video_jobs"` (C2's columns, C3's primary key, unique and `CHECK` constraints), one `ALTER TABLE "video_jobs" ADD CONSTRAINT "video_jobs_user_id_users_id_fk" ...`, and `CREATE INDEX "video_jobs_status_idx"`. No statement alters, drops or creates anything else; no `CREATE TYPE`.
- `expectedMigrationCount()` becomes 7 with no change to `shared/src/db/client.ts`. The migrator's existing grant covers the table.

## C5. Additive, and ready

On a database migrated through `0005` (the first six files of `readMigrationFiles({ migrationsFolder })`, applied and recorded the way `tests/integration/database.spec.ts` "upgrades a populated ... database" does), then brought up with `runMigrations`:

- for every table other than `video_jobs`, `information_schema.columns` (`table_name`, `column_name`, `data_type`, `is_nullable`, `column_default`) and its `pg_constraint` names read the same before and after;
- `video_jobs` has exactly C2's columns with C2's types and nullability, and `column_default` null for each;
- `createReadinessCheck(db, await expectedMigrationCount())()` returns `{ ready: true }`, and `appliedMigrationCount(db)` is 7.

## C6. `shared/src/db/errors.ts`

```ts
/** The SQLSTATE codes the service tells apart. */
export const pgErrorCodes = {
  uniqueViolation: '23505',
  foreignKeyViolation: '23503',
  checkViolation: '23514',
  notNullViolation: '23502',
} as const;

/** The PostgreSQL error code of `error` or of the first cause in its chain that carries one; null when none does. */
export function pgErrorCode(error: unknown): string | null;

/** One link's own string `code` or `constraint`, whatever raised it; null when absent or not a string. Walks no chain. */
export function errorField(value: unknown, field: 'code' | 'constraint'): string | null;
```

`pgErrorCode` reads the links `error`, `error.cause`, `error.cause.cause`, ..., at most 10 links (the bound `logger.ts` `wrapsQueryError` uses), stopping at the first link that is not a non-null object. A link carries a PostgreSQL code when it is an instance of `pg.DatabaseError` (pg's error for a server error response) and its `code` is a string. It returns the first such code, from the outside in. It never throws, on a cyclic chain too. The cases whose outcome differs:

| Input | Returns |
|---|---|
| a `pg.DatabaseError` with code `23505` | `'23505'` |
| a `DrizzleQueryError` whose `cause` is a `pg.DatabaseError` with code `23503` | `'23503'` |
| an `AppError('conflict', ...)` (own `code` `'conflict'`) whose cause is that `DrizzleQueryError` | the inner code: an outer non-PostgreSQL code is skipped |
| an `Error` that is not a `pg.DatabaseError`, with `code` `'23505'` or `'ECONNREFUSED'` | `null` |
| `undefined`, `null`, a string, a plain `Error` | `null` |
| an error whose `cause` is itself, with no `pg.DatabaseError` in it | `null`, and it returns |
| a `pg.DatabaseError` as the 10th link / as the 11th link | its code / `null` |

`errorField` cases: a string field returns it; a non-string field (a number) and an absent field return `null`; a non-object (`undefined`, a string) returns `null`.

## C7. The casts replaced, behaviour unchanged

- `shared/src/users/service.ts`: the local `uniqueViolation` and `isUniqueViolation` (lines 43 to 47) are removed; `create` refuses a duplicate label when `pgErrorCode(error) === pgErrorCodes.uniqueViolation`, with the same `AppError('conflict', 'A user with this label already exists', { status: 409, expose: true })`.
- `shared/src/logger.ts`: `serializeDatabaseCause` reads `errorField(cause, 'code')` and `errorField(cause, 'constraint')` in place of the cast on line 39; `serializeError` reads `errorField(error, 'code')` in place of the cast on line 72. Each emits the field only when it is a string, as now. They use `errorField` and not `pgErrorCode` because they log one link's own code of any origin: the log of an `AppError` wrapping a failed query keeps its `code: 'internal'` (pinned at `shared/tests/unit/observability.spec.ts` line 99), and a connection error's `ECONNREFUSED` stays in the cause's log.
- No `as { code?: unknown }` or `as { ... constraint?: unknown }` cast remains in either file.

## Tests

New files only:

- `shared/tests/unit/pg-error-code.spec.ts`: C6, each row of its table and each `errorField` case. Builds its errors from `pg.DatabaseError`, `DrizzleQueryError` (`drizzle-orm/errors`) and `AppError`.
- `shared/tests/integration/video-jobs-schema.spec.ts`, against PostgreSQL 18 through `createTestDatabase` (`shared/tests/integration/helpers.ts`):
  - C2 and C5: the column read, the before-and-after comparison, readiness and the count.
  - C1 and C2 through Drizzle: one valid row of each status, inserted with `db.insert(videoJobs)` and read back as a `VideoJob` (a `rejected` row once with `'402'` and once with `'interrupted'`).
  - C3: each refusal inserted with raw `pool.query` and asserted by its `code` and `constraint`: duplicate `(user_id, request_id)`; unknown `user_id`; deleting a user who has a job; an unknown status; an unknown provider; an uppercase fingerprint; each presence rule in both directions (`reserved` with a `provider_job_id`, `submitted` without one; `reserved` with a `submitted_at`, `submitted` without one; `rejected` without a `rejection`, `submit_unknown` with one; `completed` without a `finished_at`, `submitted` with one); `rejection` `'500'` and `'timeout'` on a `rejected` row. Plus the same `request_id` under two users, accepted.
- No support module: nothing here is shared by a second file yet. A valid-row builder moves to `shared/tests/support/` when a later Task's file needs it.

Must pass unchanged, with no existing test file edited: every file of `pnpm test` and `pnpm run test:integration` in `shared/`, among them `shared/tests/unit/observability.spec.ts`, `shared/tests/integration/users.spec.ts`, `database.spec.ts`, `migrate-check.spec.ts`, `migration-grants.spec.ts` and `readyz.spec.ts`.

## Criteria traced

- #1 (the table): C1, C2, C3; tests in `video-jobs-schema.spec.ts`.
- #2 (additive, ready): C4, C5; the same file, and the existing suites unchanged.
- #3 (code health): C6, C7; `pg-error-code.spec.ts`, and the users and observability tests unchanged.

Contract corrected by the Team lead on 2026-12-12, before any code: C3's foreign key row said a delete of a user who has a job raises 23503. PostgreSQL 18 raises 23001 for ON DELETE RESTRICT (the Tester's stand-in showed it, and the Team lead ran the delete itself: ERROR 23001). The row above is the corrected one. pgErrorCodes keeps its four names: nothing maps 23001 yet.

Task Check, 2026-12-12: Referee Rounds: 1 (green). The Team lead read the code's diff and the tests, and ran on the joined work, from shared/: format (no fixes), lint (passed), typecheck (passed), pnpm test 1005 of 1005 in 24 files (981 before), test:integration 265 of 265 in 19 files (231 before), on PostgreSQL 18.7 (postgres:18@sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328). Proofs: criteria 1 and 2 by tests/integration/video-jobs-schema.spec.ts (34 tests), criterion 3 by tests/unit/pg-error-code.spec.ts (24 tests) and the unchanged users and observability tests.
<!-- SECTION:NOTES:END -->
