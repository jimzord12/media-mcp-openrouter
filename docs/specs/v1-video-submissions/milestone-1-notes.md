# Milestone Notes: Milestone 1, The Release path holds: build images kept, migrations run with rights (TASK-65)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-65 and its Tasks in the project's backlog, and each Task's entry holds its Task Contract. The proof of the finished work is [the milestone evidence](milestone-1-evidence.md).

## Options rejected

| Option | Why it was rejected |
|---|---|
| The runbook text as a Task of its own | `tests/deploy-runbook.test.mjs` compares the runbook with the code it describes, so the two change together or that test goes red between two Tasks |
| One Task for all of `migration-rights` | Seven criteria, over the Task Criteria Limit of 5 |
| A setting that points the migrator at another migrations folder, for M5's added table | A test applies a test-only folder with drizzle's `migrate` as the migration role. No product setting is needed |
| Reading the applied count before the rights, in the connection check | A role with only `CONNECT` cannot read the count on a migrated database (`42501`), and would be reported as `unexpected_error` |
| Checking that both URLs name the same database (Review Round 1, optional) | The spec does not ask for it. It is open for the Manager: see the evidence |

## Traps

### The prune (TASK-65.1)

- **The clock is injected.** `pruneBuildImages` reads the run's time once and never reads the clock itself; a missing or non-finite time fails as `select`. A new command-line case fixes the clock with an `--import` preload.
- **"Exactly 30 days" is compared on the instant,** in seconds and nanoseconds: 30 days and one nanosecond old is picked, exactly 30 days is kept. A version dated after the run's time is kept.
- **Existing tests pin exact shapes:** the list of exports, the result's keys, the printed lines, and that `release.yml` names the script exactly once.
- **The comment check reads joined comment lines, and both wordings of the rule:** "beyond the newest five" and "beyond the newest KEEP" must each be followed at once by "and older than 30 days", in the workflow, the script and the runbook.
- **The open-branch check is runbook text,** under "Verify the Release Candidate's image". No code lists branches.

### The migration user and the grants (TASK-65.2)

- **Since PostgreSQL 15 the schema `public` belongs to `pg_database_owner`,** so the migration role must own the database. `CREATE` on the database alone is not enough.
- **Roles are cluster-wide.** Each test names its roles uniquely and drops them after its database, with `drop owned by` first (`tests/support/database-roles.ts`).
- **`DATABASE_URL` is still required when `MIGRATION_DATABASE_URL` is set:** it names the service's user. Its password is never used then. The service's config never reads `MIGRATION_DATABASE_URL`.
- **A user name read with doubt is refused, not skipped:** no user name, a `?user=` parameter (pg takes it over the URL's user name), or a form pg's parser re-encodes is `config_invalid` naming the variable, before any connection.
- **The user name `public` is PUBLIC even quoted:** `grant ... to "public"` grants to every role, so `sql.identifier` does not protect it. It is refused in the config and again in `serviceGrantee`. `grantServiceAccess` itself does not refuse it: take the grantee from `serviceGrantee` only.
- **A failed grant prints only `migration grants failed`,** with no field. The migrations stay applied, and the next run repairs the grants.
- **drizzle wraps a query error,** with the pg error as its `cause`.

### The connection check (TASK-65.3)

- **The rights are read, never tried,** before the count, in the check's one read-only transaction. `migration_rights` comes from what was read: `classifyConnectionError` never returns it.
- **`public` is read by its row in `pg_namespace`:** `has_schema_privilege` by name raises `3F000` when the schema is missing.
- **The service's role name is a bound value,** `null` when the check logs in as the service's user.
- **With no `MIGRATION_DATABASE_URL` the migration user is `DATABASE_URL`'s,** so Compose and CI, which connect as a user that may create, print three lines.
- **The runbook's table of classes is compared with the union in `check.ts`,** and its steps with the v1-shared-service spec's table, with one stated change: the Release Engineer starts the connection check.

## Left out on purpose

- **M8** is live Release evidence: the Pre-launch connection check (three lines), the deploy's `migration run: SUCCESS` with smoke checks 1 to 3, then the first full smoke run's checks 6 to 11.
- **The smoke user's key sentence and the phone check's three new steps** in `docs/DEPLOY.md` are Milestone 3's.
- **The `migration failed` line still logs the error object,** so a refused password's server message names the connecting user. A user name is no secret and the password never reaches the log (the Manager's answer of 11 December 2026).
- **Building the image and the Compose smoke test:** a cloud session can do neither. The `Build image` job checks the image once the Milestone is merged into the Batch Branch.
- **Pointing the job `media-mcp-migrate` at a new image:** out of scope (spec section 8).

## How to prove the work

| Criterion | Proof |
|---|---|
| R1 to R3 | `node --test tests/prune-build-images.test.mjs` at the root |
| R4, M7 | `node --test tests/deploy-runbook.test.mjs` and `tests/build-image-retention-comments.test.mjs` at the root |
| M1 to M5 | `pnpm run test:integration` in `shared/`, with `TEST_DATABASE_URL` on a disposable PostgreSQL 18 |
| M6 | `pnpm test` in `shared/` |
| M8 | Not in Delivery: Release |
| The whole | `npm test` at the root; `pnpm run format`, `lint`, `typecheck`, `test` and `test:integration` in `shared/`; the Proof Walk in `proof-walk-milestone-1/`, whose header gives its command |
