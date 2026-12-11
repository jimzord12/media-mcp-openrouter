# Pre-launch Checklist: Release Batch v1-deploy-fix

Written by the Release Engineer on 11 December 2026, in [Release Readiness](../../../../jz-software-factory/phases/release.md#release-readiness), from [the release brief](../release-brief.md) and [spec section 6](../spec.md#6-the-release-of-v101). It records the [Release Candidate Cut](../../../../jz-software-factory/phases/release.md#release-candidate-cut) and each item of [the Pre-launch Checklist](../../../../jz-software-factory/phases/release.md#pre-launch-checklist), with how each was checked. It follows [`v1.0.0`'s checklist](../../v1-shared-service/release/pre-launch-checklist.md): what that Release set up and spec section 6 says stands is not redone here. No value, identifier or address is written here.

**No version is live.** `v1.0.0`'s deploy failed at its first read of the paused service and was rolled back by `mode: pause` (DRAFT-14). So "the last live version" is still **none**, and the rollback is still `mode: pause` ([the rollback plan](rollback-plan.md)).

## Status

**The checklist is complete:** the Release Candidate Cut and items 1 to 5 all passed, on 11 December 2026.

| Part | Status |
|---|---|
| Release Candidate Cut | Passed: the checks are green, TASK-64 is Done, and no Pit Stop follows Milestone 1, by an exception the owner allowed (below) |
| Item 1, no secret | Passed |
| Item 2, data migrations | Passed: the connection check (row 3.3) shows `0 applied` |
| Item 3, configuration and secrets | Passed: rows 3.1 to 3.3 |
| Item 4, the smoke Proof Walk's script | Passed |
| Item 5, the last version tag is the live version | Passed: this batch carries the fix of the rolled-back `v1.0.0` |

## Release Candidate Cut

**The code commit** is `97609f4` (`97609f4…`, "Merge pull request #102: TASK-64, read the service as Northflank reports it") on `batch/v1-deploy-fix`. Every later commit changes only records: `0169640` (the release brief), `39d82df` (#103, TASK-64's Evaluation Cases and Result Recording, under `backlog/` and `docs/`) and this folder. So the Release Candidate's code is `97609f4`'s. The checks below ran on `0169640` (`01696403846a7521e06168f5144e2060ce60aea2`); the root checks ran again on `39d82df` (`39d82dfabe583f4058457a8cc0ec968c5d31603c`), which changed nothing under `shared/`.

| Check | How it was checked | Result |
|---|---|---|
| Every Milestone of the Milestone Map is done and merged | `backlog task list --plain`; `git log` of the Batch Branch | Passed. TASK-64 is merged (#102, `97609f4`). TASK-64 and TASK-64.1 to 64.3 are Done, every criterion ticked, by the Result Recording merged in #103 (`39d82df`), after the Release Engineer told the Manager they were still "In Progress" |
| The Pit Stop after each Milestone has ended | `docs/machinery-friction-inbox/pit-stop-log.md` | **Passed, as an exception the owner allowed.** The log ends at Pit Stop 3, which followed `v1-shared-service`'s Milestone 3, and the factory exempts an Urgent Bug Batch only from the Batch Size Check, so the Release Engineer sent it to the Manager. The owner, at about 18:15 UTC on 11 December 2026 in the Manager's session, set the factory's rules aside for this batch as an experiment and gave the Manager the Pit Stop decisions. The Manager decided, on that delegation: no Pit Stop after Milestone 1 of `v1-deploy-fix`. Pit Stop 4, a Catch-up, is owed and runs after the next batch's first Milestone, with the Manager deciding its Triage Cards |
| The Batch Branch holds every Release that `main` holds | `git merge-base --is-ancestor v1.0.0 HEAD`; `git log HEAD..origin/main` | Passed. The only Release, `v1.0.0` (`00dc791`), is in the Batch Branch. `main` is ahead by records only: DRAFT-15's entry (#101) |
| Root checks, at the root | `npm ci`, `npm test`, `node scripts/sync-agents.mjs --check`, `node scripts/check-links.mjs` | Passed: `npm test` 2231 pass, 0 fail; "Codex agent profiles are up to date."; "check-links: 671 files, 1578 links, all resolve"; `npm ci` found 0 vulnerabilities. Again on `39d82df`: 2231 pass, profiles up to date, "677 files, 1614 links, all resolve" |
| `shared/` checks, in `shared/` (pnpm 12.25.1, the `packageManager` version) | `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `pnpm run build` | Passed: lint "98 files, 112 rules, 5 planted violations reported", Biome clean; typecheck clean; 937 tests pass in 22 files; build clean |
| Integration, in `shared/` | `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration`, against the brief's `postgres:18` container, started by hand with `dockerd` | Passed: 198 tests in 16 files, on PostgreSQL 18.7. Docker Hub served the pull this time (digest `sha256:64c8b0d3…`, the same as `v1.0.0`'s mirror pulls) |
| GitHub Actions on the last commit | `gh api repos/<owner>/<repo>/commits/<sha>/check-runs` and the run's jobs | Passed: the Release workflow's push runs on `0169640` (run 48843578727) and on `39d82df` (run 48844307137), each attempt 1, succeeded: `push-checks / Shared service`, `push-checks / Sites Worker` and `Build image`, whose steps build and push, `Attest build provenance`, `Verify attestation`, `Summary` and `Prune old build images` all succeeded. No outside-service failure this time |
| What changed since `v1.0.0` | `git diff --stat v1.0.0 HEAD`, outside `docs/` and `backlog/` | `scripts/northflank-deploy.mjs` and its two test files only. Nothing under `shared/` changed, so the service image holds the same code as `v1.0.0`'s |

## Item 1: no secret

**Passed.**

- **How:** the Batch Branch's 39 commits since its merge base with `main` (`df9774a`), as a patch, searched in their added lines for OpenRouter, OpenAI, GitHub, AWS, Backblaze, Slack and Northflank key shapes, JWTs, private-key blocks and database URLs with a password. Also searched for the Northflank project's, service's and job's real IDs and the service's host, read from the API into the session's scratch folder.
- **Found:** one database URL, the release brief's integration command, whose password is the fixed local value `media-local-dev`. The service's host: not found. The IDs: found only as the names they share, `media-mcp` and `media-mcp-migrate` (and the project's, the word `default`), which the runbook names in the open.
- **Binary files:** `git log --numstat` over the batch's commits shows none.
- **Never committed:** no `.env` file and no `.local/` in the tree.

## Item 2: data migrations

**Passed:** row 3.3's connection check showed `0 applied` on 11 December 2026 at 18:46 UTC.

- **What runs:** the six existing migrations, `shared/migrations/0000_fixture_jobs.sql` to `0005_upload_storage_namespace.sql`, unchanged since `v1.0.0`. The deploy run's migration job applies them before the service changes.
- **On which data:** the production database, which no migration has touched. `v1.0.0`'s deploy stopped before its migration, and the job has had two runs only, both on 11 December 2026 before `v1.0.0`'s yes: the owner's check that ended `SUCCESS` with `0 applied` (13:42 UTC), and a run with the image's default command that failed before the check (13:40 UTC). Read with the cloud environment's token on 11 December 2026 at about 18:11 UTC.
- **Undo:** no live users' data exists to migrate or rewrite. On a rollback the schema stays, as [the rollback plan](rollback-plan.md#what-happens-to-the-data) says.

## Item 3: every configuration value and secret is set for the live service

The settings, the secrets and the `production` Environment stand from `v1.0.0` (A4, [spec section 6](../spec.md#6-the-release-of-v101)). This Release redoes three rows.

| # | Row | Who | Status |
|---|---|---|---|
| 3.1 | One GET of the service before the tag push: S1, with the image path in the form the first read requires | Release Engineer | **Passed**, 18:08:39 UTC: HTTP 200, `data.status` `{}`, `data.deployment.instances` `0`, image path `ghcr.io/<lower-case owner>/media-mcp@sha256:<v1.0.0's release digest>`, the digest DRAFT-14 records (`sha256:4b0198be…`). Also seen: port 8080 public over HTTP, readiness on `/readyz`, liveness on `/healthz`. Read again just before the tag push |
| 3.2 | [Verify the Release Candidate's image](../../../DEPLOY.md#verify-the-release-candidates-image) | Release Engineer | **Passed**, as in `v1.0.0` (the Manager's option c): the push run's own `Verify attestation` step, in job 150198703947 (run 48845814054), ran the runbook's command with `--source-ref refs/heads/batch/v1-deploy-fix` and `--source-digest 6140c118cdea3df77793e12b2499ccb539a7937a`, and succeeded. Verified digest: `sha256:177438c47d2d2d9fe342efd911e3c2c5f940d461e738d9552491dc2cdbd84e66` (tag `build-6140c11…`), the newest build image when row 3.3 ran. It replaces the images of `0169640` (`sha256:46d96f86…`, run 48843578727, on which the first try of row 3.3 was made) and `39d82df` (`sha256:1713e181…`, run 48844307137), each verified the same way; every commit since `97609f4` changes records only, so all hold the same code. The cloud session's own run of the command was refused by its network (the attestation bundle host and GitHub's TUF host). The prune step that followed found 6 build images, kept 5, deleted 1: five more pushes to the Batch Branch prune this one, and the newest `build-<SHA>` image, built from the same code, takes its place |
| 3.3 | [Connection check](../../../DEPLOY.md#connection-check) on row 3.2's digest (the newest verified `build-<SHA>` image when it runs), a per-run override of `media-mcp-migrate` (image by digest, command `node dist/db/migrate.js --check`): must end `SUCCESS` with `connected` and `0 applied` | Release Engineer, by the owner's rule [Operations agents do on their own](../../../OWNER-PREFERENCES.md#operations-agents-do-on-their-own) | **Passed**, 18:46 UTC: one run of `media-mcp-migrate`, started 18:46:30 UTC through the API with the cloud environment's token, on row 3.2's digest, ended `SUCCESS` (concluded, exit code 0) and printed exactly `connected` and `0 applied`. The job's own settings stayed as they were (its image and default command): the override was for that run only. A first try at 18:10:54 UTC answered HTTP 401, nothing started: the token's role lacked "Project > Jobs > General > Run Job". The owner added that right to the role `media-mcp-operator` (no new token), relayed by the Manager at 18:46 UTC |

What stands, from [`v1.0.0`'s item 3](../../v1-shared-service/release/pre-launch-checklist.md#item-3-every-configuration-value-and-secret-is-set-for-the-live-service): the rulesets, read again on 11 December 2026 (`versions-tags` and `main-and-batch`, both active); the `production` Environment, its `RELEASE_ACTORS` and its five secrets; the public GHCR package; the role, token, job and service; the database and the secrets on the service and the job. The `refs/tags/v` listing is not a gate any more (the secrets stand); it answers `refs/tags/v1.0.0` only, the version tag recorded for `v1.0.0`.

`SMOKE_MCP_TOKEN` is not part of this item. The owner enters it in the Smoke Proof Walk Run, after the deploy, when the smoke user exists (D-1).

## Item 4: the smoke Proof Walk's script is ready

**Passed.**

- **The script:** `shared/scripts/smoke-live.mjs`, unchanged since `v1.0.0`, its eleven checks run by `release.yml`'s smoke step against the public HTTPS address with synthetic data only.
- **This Release's smoke Proof Walk (D-2)** is four runs and one owner check, as [the release notes](release-notes.md#every-run-the-deploys-yes-covers) list them:
  1. The deploy run, `checks: basic`: checks 1 to 3, after a first read that prints `deployment paused` and a rollout that reaches `COMPLETED`.
  2. The owner creates the owner's user and the smoke user, enters `SMOKE_MCP_TOKEN`, and runs the phone check (L7).
  3. `mode: smoke`, `checks: full`: checks 1 to 11.
  4. `mode: restart`: the first live first read of a running service by `restart`.
  5. `mode: smoke`, `checks: full`, `persist_from: v1.0.1`: checks 1 to 11, with check 10 finding the persistence job written in step 3.
- **Shown able to fail:** the smoke checks in `v1-shared-service`'s Milestone 3 (`shared/tests/integration/smoke-live.spec.ts`, "each broken case fails exactly its check", green in this Cut's integration run). This batch's deploy-script paths in its Milestone 1 Proof Walk, each section shown able to fail ([the evidence](../milestone-1-evidence.md#each-acceptance-criterion)).
- **It covers the rolled-back batch too:** `v1.0.0`'s paths are the same eleven checks, so the walk proves both batches.

## Item 5: the last version tag on `main` is the live version

**Passed, on the rule for a rollback whose fix this batch carries.** The last version tag on `main` is `v1.0.0` (`00dc791`), and it is not live: it was rolled back. This batch carries its fix (DRAFT-14), so the item passes, and this Release ships `v1.0.0`'s content as well. Its release notes, its rollback plan and its smoke Proof Walk cover `v1.0.0`'s batch: [the release notes](release-notes.md#shipped-for-the-first-time-from-v100-draft-12-and-draft-11), [the rollback plan](rollback-plan.md) (whose data section is about `v1.0.0`'s migrations), and item 4.

How: `gh api repos/<owner>/<repo>/git/matching-refs/tags/v` answers `refs/tags/v1.0.0` only; `git merge-base --is-ancestor v1.0.0 origin/main` holds.

## For the deploy's yes: the danger tests and the grant's limit

The project has a Deploy Grant ([decision rights](../../../project/decision-rights.md#pre-approved)). What this deploy does against each test of [Deploy Decision](../../../../jz-software-factory/phases/release.md#deploy-decision) and the grant's own limit, so that the Manager can judge:

| Test | What this deploy does | Met? |
|---|---|---|
| It migrates or rewrites live users' data | **Unlike `v1.0.0`'s run, this deploy's migration runs on the production database:** the six migrations create the service's tables in a database with no migration and no rows. No live user and no user data exist, so nothing is migrated or rewritten. On a rollback the schema stays and the paused service reads nothing ([the rollback plan](rollback-plan.md#what-happens-to-the-data)) | No: the connection check shows `0 applied` |
| It changes authentication, access checks or the identity boundary | It puts the service's existing authentication live for the first time, as `v1.0.0` would have: the admin bearer token on `/admin/users`, per-user MCP tokens on `/mcp`, signed playback links. That code is unchanged since `v1.0.0` (nothing under `shared/` changed). This batch changes only the deploy script. The Sites Worker and its identity boundary are untouched | Arguably yes, as for `v1.0.0`: a first public endpoint with authentication. For the Manager to judge |
| It needs a new paid resource, a secret or an account setting | No new resource, and the existing secrets and settings stand. It needs one new secret, `SMOKE_MCP_TOKEN`, entered by the owner in D-1, as `v1.0.0` would have. Row 3.3 needed a right added to the operator role, an account setting, which the owner added before the yes | **Yes**, by `SMOKE_MCP_TOKEN` (and the role's right, already added) |
| Its rollback plan cannot restore the last live version and its data | There is no last live version. The plan pauses the service, which restores the state before the Release: nothing served. It was run once already, for `v1.0.0`, and passed | No |
| The grant's limit: spends money | The Northflank service runs for the first time, on metered compute in the owner's team, expected inside the free allowance; the database addon already runs. B2 is capped at zero spend. No OpenRouter call: `MEDIA_PROVIDER=fake`. Read with the token on 11 December 2026: the team has no invoice | **Yes:** it can spend a small amount |
| The grant's limit: touches live users' data | No live users exist. Only the owner's user and the smoke user are created, by the owner | No |

**So this deploy is dangerous by the third test and by the grant's limit on money, as `v1.0.0`'s was. By this table the deploy's yes would be the owner's. For this batch the owner has delegated the Deploy Decision to the Manager, as an experiment (relayed by the Manager on 11 December 2026), so the Manager judges and gives it.**
