# Milestone evidence: Milestone 1 of v1-video-submissions, The Release path holds: build images kept, migrations run with rights (TASK-65)

Written by the Team lead in Prove, on 11 December 2026, for the code at `af0f1cb` plus the records commit that adds this file. Delivers sections 4.1 and 4.4 of [the Approved Spec](spec.md), the `docs/DEPLOY.md` text of 4.5 and section 6's `created_at` lookup: criteria R1 to R4 and M1 to M7. M8 is live Release evidence and is open. The Milestone Notes are [milestone-1-notes.md](milestone-1-notes.md).

## What changed

- **The prune** (`scripts/prune-build-images.mjs`): a `build-<SHA>` image is deleted only when it is beyond the newest five **and** older than 30 days. The printed line gains the count `young`. The comments in `.github/workflows/release.yml` and the script say the same rule.
- **The migration user** (`shared/src/config.ts`, `src/db/client.ts`, `src/db/grants.ts`, `src/db/migrate.ts`): the migration job connects with `MIGRATION_DATABASE_URL` when it is set, applies the migrations, then grants the service's user (`DATABASE_URL`'s) what the service needs. Without it, the job works as before and grants nothing.
- **The connection check** (`shared/src/db/check.ts`): `--check` also reads whether the migration user may create and whether the service's user exists. It prints a third line, `migration rights: ok`, or only `connection check failed: migration_rights`.
- **The runbook** (`docs/DEPLOY.md`): the 30-day rule and the open Batch Branch check; the owner's step that links the admin connection string to the job alone; the connection check's three lines, its new class, and that the Release Engineer starts it as a per-run override. `shared/.env.example` names `MIGRATION_DATABASE_URL`.
- **Tests:** root 2231 → 2260; `shared` unit 937 → 981; `shared` integration 198 → 231.
- **The Proof Walk:** `docs/specs/v1-video-submissions/proof-walk-milestone-1/` (`walk.mjs`, `output.txt`, `able-to-fail.txt`).

## Each acceptance criterion

| # | Proof | Result |
|---|---|---|
| R1 a version beyond the newest five is deleted only when older than 30 days | `tests/prune-build-images.test.mjs` "Q4 C1" to "C4", "C10"; Proof Walk R1 (deletes the 31, 45 and 400 day versions, keeps 6 days, 29 days and 30 days less an hour) | Green. With the age rule removed, 9 tests fail |
| R2 the newest five are never deleted, however old | "Q4 C5"; Proof Walk R2 (seven versions a year old, the two oldest deleted) | Green |
| R3 version-tagged versions untouched, a bad listing or run time deletes nothing, the line counts `young` | "Q4 C7" to "C9", "C11", P10, P11; Proof Walk R3 (a refused delete, HTTP 403, still fails the run) | Green |
| R4 the workflow comments and the runbook state the rule | `tests/build-image-retention-comments.test.mjs`, `tests/deploy-runbook.test.mjs` "Q7, Q8" and the rule-mark test; Proof Walk R4 | Green |
| M1 the job migrates with its own user, and the service's user can read and write but not create | `shared/tests/integration/migration-grants.spec.ts` G9 (a) to (e); Proof Walk M1 (exactly SELECT, INSERT, UPDATE, DELETE on 7 of 7 tables; `create table` gives `42501`) | Green |
| M2 without `MIGRATION_DATABASE_URL` nothing changes; the two-line check tests move to three | G10 (a), (b); `migrate-check.spec.ts`, `database-tls-handshake.spec.ts`; Proof Walk M2 | Green |
| M3 the restricted user alone is caught | `migration-rights-check.spec.ts` K5 (a) to (d), (h), and "each migration right is required on its own"; Proof Walk M3 | Green. K5 (a) fails on the Batch Branch's code, which prints two lines and exits 0 |
| M4 three lines, and the check changes nothing | K6 (e) to (g), K2 (a) to (c); Proof Walk M4 (schemas, relations and ACLs the same before and after) | Green |
| M5 a later table is granted on the next run; a failed grant fails the run and names nothing | G11 (a) to (e); Proof Walk M5 | Green |
| M6 a bad or doubtful `MIGRATION_DATABASE_URL` is refused before any connection, naming only the variable | `shared/tests/unit/migration-database-url.spec.ts` G1 to G4; Proof Walk M6 (0 connections received, the user name `public` refused with no grant to PUBLIC) | Green |
| M7 the runbook's four facts, the third line, the class table matching `check.ts` | `tests/deploy-runbook.test.mjs` "M7 (TASK-65.3)", "C3", "C1" and their broken copies; Proof Walk M7 | Green |
| M8 the live Release | Not in Delivery | **Not proven: open for Release** |

Each proof of the Proof Walk is shown able to fail: 21 breaks in a scratch copy, listed in `able-to-fail.txt`. Every criterion R1 to R4 and M1 to M7 went FAIL on at least one break. Three breaks remove one of two layers that refuse a doubtful user name and stay green, as they should; with both layers gone M6 fails.

## Full verification

Run by the Team lead on the tree of `af0f1cb`, and the root's two commands again on the records commit:

| Command | Result |
|---|---|
| `npm test` (root) | 2260 tests, 2260 pass, 0 fail |
| `node scripts/check-links.mjs` | All links resolve |
| `pnpm run format` (`shared/`) | 115 files, no fixes |
| `pnpm run lint` | Passed: 106 files, 112 rules, 5 planted violations reported |
| `pnpm run typecheck` | Exit 0 |
| `pnpm test` | 23 files, 981 tests pass |
| `pnpm run test:integration` | 18 files, 231 tests pass |
| The Proof Walk | Exit 0; R1 to R4 and M1 to M7 PASS, M8 OPEN; no role or database left |

The test database is a disposable PostgreSQL in a local container, by [decision 21](manager-decisions.md): image `mirror.gcr.io/library/postgres:18`, digest `sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`, `SELECT version()` gives `PostgreSQL 18.7 (Debian 18.7-1.pgdg13+5) on x86_64-pc-linux-gnu`.

Not run, because a cloud session cannot: the image build and `pnpm run smoke:compose`. The `Build image` job checks the image once the Milestone is merged into the Batch Branch.

## Edge cases

- **A defect found and fixed in Harden.** With `MIGRATION_DATABASE_URL` set and a `DATABASE_URL` whose user is `public`, the grants went to PUBLIC, every role: PostgreSQL reads that name as PUBLIC even quoted. Now refused as `config_invalid` before any connection, and again in `serviceGrantee` (commit `768015d`). The Edge-case Tester ran its failing test again: green, and three mutations of the fix are killed.
- **Checked by mutation, `shared/`** (the project's runner): the Edge-case Tester ran 34, of which 28 were killed and 6 survived, all in the rights read (each right was never required on its own); three new tests kill them. The Round 1 Reviewer ran 28 more: all killed.
- **Checked by mutation, the root** (throwaway runners, since the project's runner reaches only `shared/`): 22 mutations of the prune script, 20 killed, one more killed by a new test (an unreadable `created_at`), one left (below); 7 of the runbook and workflow text, 4 killed, 2 more killed by a new test (the rule's mark quoted without the age), one left. The Reviewer ran 15 more of the script: 14 killed.
- **Left out on purpose** (balanced Rigor Level): a run time within 30 days of 1970 (no real clock; the Reviewer's one survivor is the same case); the runbook's sentence on why the open-branch check exists; `none` or a `pg_` role as the service's user (the grant fails or the role cannot log in); two migration jobs at once; role names over 63 bytes; the text of the `migration failed` line (the Milestone Notes).

## Review

**Round 1: APPROVE.** 1 finding, 0 that must be fixed. The optional finding: nothing checks that `MIGRATION_DATABASE_URL` and `DATABASE_URL` name the same database, so an admin string that names another database on the same server would pass the check, and the deploy would migrate there. Not taken: see "Still open". The Round's brief, word for word (the checkout path, the scratch path and the local test database's URL replaced by placeholders, and the headings set in bold):

> You are a **Reviewer** of the JZ Software Factory in this repository. This is the Step **Milestone Review** of `jz-software-factory/phases/delivery.md`, **Round 1**, for Milestone 1 of the Release Batch v1-video-submissions: TASK-65, "The Release path holds: build images kept, migrations run with rights".
>
> **What is reviewed, and where**
>
> - The change: `git diff origin/batch/v1-video-submissions...HEAD` in the checkout `<worktree path>`, branch `task-65-release-path-holds`, head `af0f1cb`. You read and test; you edit nothing and commit nothing in it.
> - Its parts: the root (`scripts/prune-build-images.mjs`, `.github/workflows/release.yml`, `docs/DEPLOY.md`, `tests/`) and `shared/` (`src/config.ts`, `src/db/`, `tests/`, `.env.example`). The Proof Walk is in `docs/specs/v1-video-submissions/proof-walk-milestone-1/` (`walk.mjs`, `output.txt`, `able-to-fail.txt`). The rest of the change is records: `backlog/`, `docs/specs/v1-video-submissions/milestone-1-notes.md`, `docs/machinery-friction-inbox/`.
>
> **What it is reviewed against**
>
> - The spec `docs/specs/v1-video-submissions/spec.md`: sections 4.1, 4.4, the `docs/DEPLOY.md` text of 4.5, section 6's `created_at` lookup, and the criteria R1 to R4 and M1 to M8 of section 5. M8 is live Release evidence, outside Delivery.
> - The Milestone's brief `docs/specs/v1-video-submissions/milestone-1-brief.md`, the Manager's decisions `docs/specs/v1-video-submissions/manager-decisions.md`, the Milestone's entry and its Tasks' entries with their Task Contracts (`backlog task view 65 --plain`, `65.1`, `65.2`, `65.3`), and the Milestone Notes.
> - The project's rules: `AGENTS.md`, `docs/CONVENTIONS.md`, `docs/project/project-choices.md` (Rigor Level: balanced).
>
> **Round**
>
> Round 1. No earlier findings.
>
> **To run things**
>
> - Linux with bash; Node v26; pnpm is the installed `pnpm`. The checkout is set up (root `npm ci`, `shared/` `pnpm install --frozen-lockfile`).
> - Test database: `TEST_DATABASE_URL=<the local test database's URL>`, a disposable PostgreSQL 18.7 (superuser). Leave no role or database behind.
> - Root: `npm test`; one file: `node --test <file>` (failing names in a long output: `node --test --test-reporter=tap <file> | grep -E '^not ok|^# (tests|pass|fail)'`); `node scripts/check-links.mjs`.
> - `shared/`: `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `TEST_DATABASE_URL=... pnpm run test:integration`; one file: `pnpm exec vitest run --project unit|integration <path>`.
> - The Proof Walk, from the root: `TEST_DATABASE_URL=... node docs/specs/v1-video-submissions/proof-walk-milestone-1/walk.mjs` (write its output to your own folder, not over `output.txt`).
> - Your throwaway files: `<scratch>/reviewer-TASK-65-1/`. Mutation checks as your profile says.
> - No Docker command, no image build, no `pnpm run smoke:compose`. No call to GitHub, Northflank, OpenRouter or any other outside service; no secret. The network is limited: a refused host is reported, not worked around.
>
> **Report**
>
> In your profile's report format: the verdict, and each finding marked as one that must be fixed or as optional, with file and line.

## Tasks

| Task | Task Way | Referee Rounds |
|---|---|---|
| TASK-65.1 Build images are kept for at least 30 days | Contract First | 2 (Round 1: one Test Side failure, a test that asked for a phrase unbroken where the contract allows a line break) |
| TASK-65.2 The migration job runs with its own database user | Contract First | 1 |
| TASK-65.3 The connection check proves the migration user's rights | Contract First | 1 |

## Cost of each agent

Model and effort are the profile's. Money is not reported by the tool. Brief sizes are not reported; each brief was one message of one to two pages.

| Role | For | Model, effort | Tokens | Tool calls | Duration |
|---|---|---|---|---|---|
| Implementer | TASK-65.1 contract | opus, medium | 129,729 | 24 | 436 s |
| Tester | TASK-65.1 blind tests | opus, medium | 162,719 | 93 | 409 s |
| Implementer | TASK-65.1 code | opus, medium | 62,609 | 29 | 139 s |
| Referee | TASK-65.1 Round 1 | opus, medium | 30,412 | 6 | 39 s |
| Tester | TASK-65.1 rework after Round 1 | opus, medium | 37,991 | 17 | 46 s |
| Referee | TASK-65.1 Round 2 | opus, medium | 28,906 | 5 | 31 s |
| Implementer | TASK-65.2 contract | opus, medium | 129,931 | 31 | 458 s |
| Tester | TASK-65.2 blind tests | opus, medium | 162,140 | 74 | 673 s |
| Implementer | TASK-65.2 code | opus, medium | 70,455 | 26 | 215 s |
| Referee | TASK-65.2 Round 1 | opus, medium | 41,873 | 12 | 82 s |
| Implementer | TASK-65.3 contract | opus, medium | 151,794 | 38 | 450 s |
| Tester | TASK-65.3 blind tests | opus, medium | 156,680 | 81 | 480 s |
| Implementer | TASK-65.3 code | opus, medium | 59,615 | 32 | 121 s |
| Referee | TASK-65.3 Round 1 | opus, medium | 41,062 | 10 | 100 s |
| Edge-case Tester | Edge-case Search and Proof Walk | opus, high | 287,795 | 137 | 1,915 s |
| Implementer | Harden Fix (the grants reached PUBLIC) | opus, medium | 48,195 | 22 | 151 s |
| Edge-case Tester | The failed check run again | opus, high | 65,925 | 31 | 351 s |
| Polisher | Milestone Tidying | opus, high | 134,379 | 62 | 306 s |
| Reviewer | Review Round 1 | opus, high | 224,563 | 51 | 1,136 s |
| **Total** | 19 agents | | **2,026,773** | **781** | **7,538 s** |

## What a test cannot show

- **Section 6's lookup (U6)** is a reading of GitHub's documentation, not a test: read by the Manager via Supadata, 2026-12-11, since the cloud network refuses `docs.github.com`. The page gives no description of a package version's `created_at`, its example shows `"created_at": "2020-08-31T15:22:11Z"`, and it says nothing about the listing's order. U6 stands ([decision 20](manager-decisions.md)).
- **The comments** in `check.ts` and `migrate.ts` and the removal of `readAppliedMigrationCount` were read by the Referee and the Team lead.
- **Live answers:** GHCR is a local stand-in, and the database is a local PostgreSQL 18.7, not Northflank's addon. No Northflank, GitHub or OpenRouter call was made, and no secret was used. Whether the addon's `_ADMIN` user owns the database and may create is M8's to show.

## Decisions the Team lead took

- **Three Tasks, all Contract First,** the runbook text with the code whose rule it states. The Manager approved the cut (decision 22).
- **A doubtful user name is refused, not skipped** (TASK-65.2), so the grant never runs on a name pg might not log in as. The Manager agreed.
- **A failed grant is one log line with no field** (TASK-65.2), so no role name or server message reaches the log. The Manager agreed.
- **The rights are read before the count** (TASK-65.3): a role with only `CONNECT` cannot read the count on a migrated database, and count-first would report `unexpected_error`.
- **One test outside TASK-65.3's file list changed,** G7 (a) in `migration-grants.spec.ts`: it is one of the two-line tests that M2 moves to three.
- **The Harden Fix refuses only the exact name `public`,** in two places. Probes on PostgreSQL 18.7 showed every other spelling or reserved word is an ordinary role name when quoted, or makes the grant fail.
- **The Polisher's additions taken:** `MIGRATION_DATABASE_URL` in `shared/.env.example`, and `public` named in the runbook's `config_invalid` row. Both state what the code does.
- **The Review's optional finding not taken:** it adds a rule the spec does not name (TASK-65.2's contract lists it under "Left out on purpose"), so it is not "cheap and clearly right". It goes to the Manager.

## Still open

- **M8, for Release:** the Pre-launch connection check printing the three lines, the deploy's migration run, and the smoke checks.
- **A known limit, decided by the Manager in Examine: the two URLs are not compared.** If the addon's `_ADMIN` string named another database than `DATABASE_URL`'s, the check would pass and the deploy would migrate the wrong database; the service's readiness would then fail. Not taken: the owner's step links the `_ADMIN` string of the same addon, which holds this one database, and the check's `0 applied` shows the job points at the empty database. It goes into the release notes. No Work Request.

## Changed after the Manager's Examine

The Manager approved the pull request at `ab1e6e5` and asked for one addition, a docs-only commit (`b5d442d`): `docs/DEPLOY.md`, "Northflank: the role, the token, the job and the service", said of the deploy token "No one else holds it" and did not name the role `media-mcp-operator`, which spec 4.5 says it does. Step 2 there now says that no one else holds that token, and that Operations agents hold the operator token, of the role `media-mcp-operator`, with which the Release Engineer runs the connection check. On `b5d442d`, run by the Team lead: `node --test tests/deploy-runbook.test.mjs` 23 of 23, root `npm test` 2260 of 2260, check-links all resolve, the Proof Walk exit 0.
- **Friction Reports** on this branch: new, `2026-12-11-cloud-session-cannot-pull-postgres-18-from-docker-hub.md`, `2026-12-11-tester-had-no-way-to-run-blind-tests-against-a-stand-in.md`, `2026-12-11-polisher-had-no-rule-for-naming-harden-test-blocks.md`; "Seen again" lines on `2026-12-11-node-test-output-buries-failing-names-in-large-files.md`, `2026-12-11-team-lead-edited-a-record-with-a-python-replace.md` and `2026-12-03-mutation-runner-follow-ups.md`.
