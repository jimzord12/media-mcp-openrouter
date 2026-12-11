# Milestone Notes: Milestone 1, The Release path holds: build images kept, migrations run with rights (TASK-65)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-65 and its Tasks in the project's backlog.

## Options rejected

| Option | Why it was rejected |
|---|---|
| The runbook text as a Task of its own | Each runbook change states one code change's rule and is asserted by `tests/deploy-runbook.test.mjs`, whose classes check reads `shared/src/db/check.ts`: the runbook and the code it copies change together, or that test goes red between two Tasks |
| One Task for all of `migration-rights` | Seven criteria, over the Task Criteria Limit of 5. The migration user with its grants (M1, M2, M5, M6) stands alone; the connection check (M3, M4, M7) builds on it |
| A setting that points the migrator at another migrations folder, for M5's added table | A test can apply a test-only folder with drizzle's `migrate` as the migration role, as `createPendingDatabase` in `migrate-check.spec.ts` already does, and then run the entry point again. No product setting is needed |

## Traps

### The prune (TASK-65.1)

- **The clock must be injected.** `pruneBuildImages` reads the run's time once; tests give it. A test that leaves it to the real clock passes or fails by the day it runs.
- **Existing tests pin exact shapes:** P1 pins the exact list of exports, `RESULT_KEYS` the exact keys of the result, P10 the exact printed lines. A new count changes those expectations and no other.
- **The existing fixtures are dated January 2026** (`ROWS`, `minute()`), with no run time. Under the new rule their picks depend on the run time the test gives.
- **`readInstant` returns seconds and nanoseconds,** not milliseconds: "exactly 30 days" is compared on the instant, so a version 30 days and one nanosecond old is picked and one exactly 30 days old is kept.
- **A version dated after the run's time is kept,** not an error.
- **The comment in `release.yml`'s prune step is split across two lines** ("beyond the newest" / "five"), so R4's test joins consecutive comment lines before it searches.
- **`tests/release-workflow.test.mjs` (W1) pins that the workflow text names the script exactly once.** A comment that names the script's path breaks it.
- **The comment check reads joined comment text, and both wordings of the rule:** "beyond the newest five" and the script's "beyond the newest KEEP" must each be followed at once by "and older than 30 days". A new comment that says "beyond the newest KEEP" for another reason fails it.
- **`young` is derived, not returned:** `selectForDeletion` still returns only the picked versions, and `pruneBuildImages` computes `young` from `found` and `picked`. A missing `now` fails as `select`: the library never reads the clock.
- **The existing command-line tests run on the real clock.** Their fixtures end on 8 November 2026, so they hold on any later run; a new command-line case fixes the clock with an `--import` preload that sets `Date.now`.
- **The open-branch check is runbook text,** under "Verify the Release Candidate's image". No code lists branches.

### The migration user and the grants (TASK-65.2)

- **Since PostgreSQL 15 the schema `public` belongs to `pg_database_owner`** and gives `CREATE` to nobody else, so the test's migration role owns the test database. A role with only `CREATE` on the database could not create the tables.
- **Roles are cluster-wide,** and the integration files run against one server. Each test names its roles uniquely and drops them after its database.
- **The user names are read from the two URLs, percent-decoded,** and compared as text. The grant quotes the service's user as an identifier.
- **`DATABASE_URL` is still required and validated when `MIGRATION_DATABASE_URL` is set:** it names the service's user. Its password is never used then.
- **`databasePoolOptions` names `DATABASE_URL` in its own `config_invalid` message.** A bad `MIGRATION_DATABASE_URL` in production must name its own variable, never the value.
- **A failed grant prints only `migration grants failed`:** no error object, no role name, no server message in the log line. The migrations stay applied.
- **A user name read with doubt is refused, not skipped.** With `MIGRATION_DATABASE_URL` set, either URL with no user name, a `?user=` parameter, or a form pg's parser re-encodes (a space, a bad `%`) is `config_invalid` naming the variable (`<VARIABLE>: custom`), before any connection. pg takes `?user=` over the URL's user name, so the name the grant used could differ from the one the service logs in as.
- **The user name `public` is PUBLIC even quoted:** `grant ... to "public"` grants to every role, so `sql.identifier` does not protect it. With `MIGRATION_DATABASE_URL` set it is refused as a doubtful name, in the config and again in `serviceGrantee`. `grantServiceAccess` itself does not refuse it: take the grantee from `serviceGrantee` only. `"Public"`, `"current_user"` and the like are ordinary names when quoted; `"none"` makes the grant fail.
- **zod runs an object's refinement after a format issue, but not after a missing field,** so the user-name rule checks the format again itself and a missing `DATABASE_URL` gives only its own issue.
- **drizzle wraps a query error,** with the pg error as its `cause`: a test reads the SQLSTATE on the error or on its cause.
- **A role that holds privileges cannot be dropped** (`2BP01`): `drop owned by` first, in that database. The support module `tests/support/database-roles.ts` does it.
- **`MIGRATION_DATABASE_URL` is not in the service's config:** `loadConfig` never reads it.

### The connection check (TASK-65.3)

- **The rights are read, never tried:** `has_database_privilege`, `has_schema_privilege` and `pg_roles`, inside the check's read-only transaction. C1(c) in `migrate-check.spec.ts` pins one read-only transaction on one client.
- **The rights are read before the count.** A role with only `CONNECT`, on a database migrated without grants, cannot read the count (`42501` on the schema `drizzle`), and count-first would report `unexpected_error`. `migration_rights` comes from what was read, never from an error: `classifyConnectionError` never returns it.
- **`public` is read by its row in `pg_namespace`:** `has_schema_privilege` by name raises `3F000` when the schema is missing.
- **The rights read names `'CREATE'` as a literal,** so the test that no statement writes strips quoted literals first.
- **The service's role name is a bound value,** `null` when the check logs in as the service's user (`serviceGrantee`); then the role that logged in is the one asked for.
- **`checkSteps` compares the runbook's steps with the v1-shared-service spec's table,** which names the owner for the connection check. The test applies one stated change from this batch's spec 4.5.
- **With no `MIGRATION_DATABASE_URL` the migration user is `DATABASE_URL`'s,** so the check asks whether that user may create. Compose and CI connect as a user that may, and print three lines.
- **Two existing files assert exactly two lines:** `migrate-check.spec.ts` and `database-tls-handshake.spec.ts`.
- **`tests/deploy-runbook.test.mjs` compares the runbook's table of classes with the `ConnectionCheckFailure` union in `check.ts`.** The class and its row land in one commit.
- **The runbook's "Who" changes for the connection check:** the Release Engineer starts the run, as a per-run override by digest and command, after the owner's link. The owner's link is part of the steps table's "Database and secrets" row; no row is added.

## Left out on purpose

- **M8** is live Release evidence: the Pre-launch connection check (three lines), the deploy's `migration run: SUCCESS` with smoke checks 1 to 3, then the first full smoke run's checks 6 to 11.
- **The smoke user's key sentence and the phone check's three new steps** in `docs/DEPLOY.md` are Milestone 3's.
- **The `migration failed` line still logs the error object,** so a refused password's server message names the connecting user, now possibly the admin user. As today for `DATABASE_URL`: a user name is no secret and the password never reaches the log (the Manager's answer of 11 December 2026).
- **Building the image and the Compose smoke test:** a cloud session can do neither. The image is checked by the `Build image` job once the Milestone is merged into the Batch Branch.
- **Pointing the job `media-mcp-migrate` at a new image:** out of scope (spec section 8).

## How to prove the work

| Criterion | Proof |
|---|---|
| R1 to R3 | `node --test tests/prune-build-images.test.mjs` at the root. R1's case fails on the Batch Branch's commit `6c582f5` |
| R4 | `node --test tests/deploy-runbook.test.mjs` and the new comment test at the root. The comment test fails on `6c582f5` |
| M1, M2, M5 | `pnpm run test:integration` in `shared/`, with `TEST_DATABASE_URL` on a disposable PostgreSQL 18 |
| M6 | `pnpm test` in `shared/` |
| M3, M4 | `pnpm run test:integration` in `shared/`. M3's check case fails on `6c582f5`, which prints two lines and passes |
| M7 | `node --test tests/deploy-runbook.test.mjs` at the root |
| M8 | Not in Delivery: Release |
| The whole | `npm test` at the root; `pnpm run format`, `lint`, `typecheck`, `test` and `test:integration` in `shared/`; the Proof Walk |
