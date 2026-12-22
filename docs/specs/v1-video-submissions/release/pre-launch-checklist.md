# Pre-launch Checklist: Release Batch v1-video-submissions

Written by the Release Engineer on 22 December 2026, in [Release Readiness](../../../../jz-software-factory/phases/release.md#release-readiness), from [the release brief](../release-brief.md) and [spec section 4.5](../spec.md#45-release-of-this-batch). It records the [Release Candidate Cut](../../../../jz-software-factory/phases/release.md#release-candidate-cut) and each item of [the Pre-launch Checklist](../../../../jz-software-factory/phases/release.md#pre-launch-checklist), with how each was checked. It follows [`v1.0.1`'s checklist](../../v1-deploy-fix/release/pre-launch-checklist.md). No secret and no address is written here.

**No version is live.** `v1.0.0` and `v1.0.1` were both rolled back by `mode: pause`, so "the last live version" is **none**, and the rollback is again `mode: pause` ([the rollback plan](rollback-plan.md)).

## Status

**The checklist is not complete.** One row is open, the connection check (3.3). It needs the owner's link (3.2), and items 2 and 3 wait for it. Everything else passed.

| Part | Status |
|---|---|
| Release Candidate Cut | Passed |
| Item 1, no secret | Passed |
| Item 2, data migrations | **Open:** rehearsed locally and passed; needs `0 applied` and `migration rights: ok` from row 3.3 |
| Item 3, configuration and secrets | **Open:** rows 3.2 (the owner) and 3.3 (the Release Engineer, after 3.2) |
| Item 4, the smoke Proof Walk's script | Passed |
| Item 5, the last version tag is the live version | Passed: this batch carries the fix of the rolled-back `v1.0.1` |

## Release Candidate Cut

**The cut commit** is `d06aa243ede84792eca24c509f3e272466aeab25` on `batch/v1-video-submissions`. Its product code is `9aa94d7`'s: `git diff 9aa94d7 HEAD`, outside `docs/` and `backlog/`, is empty. Every check below ran on `d06aa24`, on Linux with Node 26.15.1 and pnpm 12.25.1. The commits after it change only this folder.

| Check | How it was checked | Result |
|---|---|---|
| Every Milestone is done and merged | The entries in `backlog/tasks/`; `git log` | Passed. TASK-65 (#111), TASK-66 (#116), TASK-67 (#126) and all their Tasks are Done. One criterion is unticked in TASK-65 (M8) and one in TASK-67 (V20): both are this Release's to show |
| The Pit Stop after each has ended | `docs/machinery-friction-inbox/pit-stop-log.md`, lines 4 to 6 | Passed: ended on 12, 12 and 22 December 2026. Pit Stop 6 ran no Repair, by the owner's agreement ([decision 32](../manager-decisions.md)) |
| The Batch Branch holds every Release that `main` holds | `git fetch --unshallow origin`, then `git merge-base --is-ancestor` for each tag; `git diff --name-only <merge base> origin/main` | Passed. `v1.0.0` and `v1.0.1` are both in the Batch Branch. `main` is ahead only in `docs/drafts/`, `docs/machinery-friction-inbox/` and `docs/specs/v1-deploy-fix/`. A trial merge (`git merge-tree`) of the two has no conflict |
| Root checks, at the root | `npm ci`, `npm test`, `node scripts/sync-agents.mjs --check`, `node scripts/check-links.mjs` | Passed: 0 vulnerabilities; 2273 tests pass, 0 fail; "Codex agent profiles are up to date."; "895 files, 1864 links, all resolve" |
| `shared/` checks, in `shared/` | `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `pnpm run build` | Passed: lint "157 files, 112 rules, 5 planted violations reported"; typecheck clean; 1219 tests in 34 files; build clean. Also `pnpm audit --prod`: no known vulnerabilities |
| Integration, in `shared/` | `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration` | Passed: 594 tests in 46 files, on PostgreSQL 18.7. Docker Hub refused the pull (HTTP 429), so the image is `mirror.gcr.io/library/postgres:18@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579` |
| The three Proof Walks | `node docs/specs/v1-video-submissions/proof-walk-milestone-<n>/walk.mjs`, same `TEST_DATABASE_URL` | Passed, each exit 0: Milestone 1, 11 of 11, with M8 open as designed; Milestone 2, 14 of 14; Milestone 3, 8 of 8 |
| GitHub Actions on the commit | `check-runs`, and the Release workflow's push run 51084112318, attempt 1 | Passed: `push-checks / Shared service`, `push-checks / Sites Worker` and `Build image`, every step of it |
| The prune keeps young images | The prune step's output in that run | Passed: "build versions found 27, kept 27, young 22, deleted 0". By the old rule it would have deleted 22 |
| The Compose smoke test | — | **Not run.** A cloud session cannot build the image: Docker Hub refuses the base image and the build container does not trust the session's proxy. GitHub's `Build image` job is the only check of the image build |

## Item 1: no secret

**Passed.**

- **How:** the batch's 250 commits since its merge base with `main` (`9ce0c6f`), as a patch. Its added lines were searched for OpenRouter, OpenAI, GitHub, AWS, Backblaze, Slack and Northflank key shapes, service user tokens, JWTs, private-key blocks, database URLs with a password, personal mail addresses and local paths. Also for the service's real host and internal ID, read from Northflank into a scratch file.
- **Found:** database URLs whose passwords are local, masked or test values only (`media-local-dev`, `***`, `pw`, `svcpass`, test markers), and one made-up provider job ID (`gen-vid-1700000000-SyntheticJob00000001`). Nothing else. The host and the internal ID: not found. The names `media-mcp`, `media-mcp-migrate` and the project's, `default`, are in the runbook or the records in the open.
- **Not secret, but against a rule:** 23 added lines hold a model identifier. A Friction Report of this batch already covers that.
- **Binary files:** none in the batch's commits.
- **Never committed:** no `.local/`, and no `.env` file but the template `shared/.env.example`.

## Item 2: data migrations

**Open, waiting for row 3.3.**

- **What runs:** seven migrations, `0000_fixture_jobs.sql` to `0006_video_jobs.sql`. The first six are unchanged since `v1.0.0`; the seventh is new and only adds the table `video_jobs`. After them, the job grants the service's database user access to what they created.
- **On which data:** the production database, which no migration has touched. The job's last run is `v1.0.1`'s failed one (11 December 2026, 18:54 UTC), read from Northflank on 22 December 2026 at 14:37 UTC. It failed on its first statement and applied nothing.
- **Rehearsed** with the built files (`node dist/db/migrate.js`) on a local PostgreSQL 18.7, with a role that owns the database and a service role with only `CONNECT`:

  | Step | Printed | Exit |
  |---|---|---|
  | `--check`, no `MIGRATION_DATABASE_URL` (today's state of the job) | `connection check failed: migration_rights` | 1 |
  | `--check`, with it | `connected`, `0 applied`, `migration rights: ok` | 0 |
  | The migration, with it | `migrations applied` (7), `migration grants applied` | 0 |
  | `--check` again | `connected`, `7 applied`, `migration rights: ok` | 0 |

- **Undo:** none is written. No user data exists to migrate. On a rollback the schema stays, as [the rollback plan](rollback-plan.md#what-happens-to-the-data) says.

## Item 3: every configuration value and secret is set for the live service

| # | Row | Who | Status |
|---|---|---|---|
| 3.1 | [Verify the Release Candidate's image](../../../DEPLOY.md#verify-the-release-candidates-image), after the check of other open Batch Branches | Release Engineer | **Passed.** `git ls-remote --heads origin 'batch/*'` lists this branch only, and its prune script has the 30-day rule. The image was verified by the push run's own `Verify attestation` step (run 51084112318, job 157738293856), with `--source-ref refs/heads/batch/v1-video-submissions` and `--source-digest d06aa243ede84792eca24c509f3e272466aeab25`. **Verified digest: `sha256:2cd4de7986bb94b9e4fe0baaeb318e0e05a4b0f3c305f7c63f86c853cf05be6e`.** The same command in this session failed on its network, which refuses the attestation store and the trust root, as for `v1.0.1`. The image is kept until 21 January 2027 at least; past that, verify the newest one again |
| 3.2 | Link `MIGRATION_DATABASE_URL` to the job `media-mcp-migrate` alone | The owner | **Open:** [step 1 of the owner's steps](owner-steps.md#1-link-the-migration-connection-string) |
| 3.3 | [Connection check](../../../DEPLOY.md#connection-check) on row 3.1's digest: must end `SUCCESS` and print `connected`, `0 applied`, `migration rights: ok` | Release Engineer, after 3.2 and the Manager's word | **Open, call prepared below.** Not run: without the link it can only fail |
| 3.4 | The service as the deploy's first read needs it | Release Engineer | **Passed**, 14:37 UTC on 22 December 2026: HTTP 200, `status` `{}`, `instances` `0` (paused, S1), image `ghcr.io/<lower-case owner>/media-mcp@sha256:4b0198be…`, port 8080 public, plan `nf-compute-10`. Read again before the tag push |

**The call of row 3.3.** From the cloud environment, which adds the operator token itself. It overrides the image and the command for that run only:

```sh
A=https://api.northflank.com/v1
IMAGE='ghcr.io/<lower-case owner>/media-mcp@sha256:2cd4de7986bb94b9e4fe0baaeb318e0e05a4b0f3c305f7c63f86c853cf05be6e'
RUNS="$A/projects/<project>/jobs/media-mcp-migrate/runs"
START=$(date -u +%Y-%m-%dT%H:%M:%SZ)
RUN=$(curl -sS -X POST "$RUNS" -H 'Content-Type: application/json' -d "{\"deployment\":{\"external\":{\"imagePath\":\"$IMAGE\"},\"docker\":{\"configType\":\"customCommand\",\"customCommand\":\"node dist/db/migrate.js --check\"}}}" | jq -r '.data.id')
# Repeat until concluded is true:
curl -sS "$RUNS/$RUN" | jq '.data | {status, concluded}'
curl -sS "$A/projects/<project>/jobs/media-mcp-migrate/logs?runId=$RUN&startTime=$START&endTime=$(date -u +%Y-%m-%dT%H:%M:%SZ)&lineLimit=50" | jq -r '.data[] | .log // .' | grep -oE 'connected|[0-9]+ applied|migration rights: ok|connection check failed: [a-z_]+'
```

The request body is the one the deploy script sends, with `--check` added. The log read was tried on `v1.0.1`'s check of 11 December and returned its lines, newest first. The start itself has not been run in this form.

**What stands from the earlier Releases, and what this session could not confirm:**

| Thing | Evidence today | Not confirmed |
|---|---|---|
| The two rulesets | Read: `versions-tags` and `main-and-batch`, both active | — |
| `RELEASE_ACTORS` | A cloud session cannot read it. This session acts as the same GitHub user whose `v1.0.1` runs passed `Validate the run` on 11 December | Its value today |
| The `production` Environment | Its runs of 11 December started seconds after their dispatch, so no reviewer was asked for | Its rules today |
| `NORTHFLANK_*` and `SERVICE_PUBLIC_ORIGIN` secrets | `v1.0.1`'s deploy read the service and started the job with them, and its pause passed | That they still work today |
| The service's own settings and secrets, `MEDIA_PROVIDER=fake`, storage, `DATABASE_URL` | Recorded in [`v1.0.0`'s row 3.6](../../v1-shared-service/release/pre-launch-checklist.md#item-3-every-configuration-value-and-secret-is-set-for-the-live-service). Not read: this session reads no secret | Their values. The service has never become ready, so the deploy is their first real test |
| New settings of this version | `GENERATION_LIMIT_PER_USER` (1) and `GENERATION_LIMIT_TOTAL` (5) have defaults, so nothing needs setting | — |
| Tags under `refs/tags/v` | `v1.0.0` and `v1.0.1` only, both recorded | — |

`SMOKE_MCP_TOKEN` is not part of this item: the owner enters it after the deploy, when the smoke user exists.

## Item 4: the smoke Proof Walk's script is ready

**Passed.**

- **The script:** `shared/scripts/smoke-live.mjs`, now 17 checks. Checks 12 to 17 are new: they refuse to go on unless the provider is fake, store a fake key, and prove `generate_video` with a price question, an image read back from B2, a retry, the limit, and a freed slot.
- **This Release's walk** is the four runs and the phone check in [the release notes](release-notes.md#every-run-the-deploys-yes-covers).
- **Shown able to fail:** `smoke-live.spec.ts` and `smoke-live-video.spec.ts` break one check at a time; both are green in this Cut's integration run. So is Milestone 3's Proof Walk, whose `able-to-fail.txt` lists its breaks.
- **It covers the rolled-back batches too:** checks 1 to 11 are `v1.0.0`'s and `v1.0.1`'s paths.
- **The runner's Node is 24.24.0.** The deploy jobs use `ubuntu-latest`'s own Node. A run of 22 December 2026 shows the image `ubuntu-26.04`, version 20261214.36.1, whose [published software list](https://github.com/actions/runner-images/blob/releases/ubuntu26/20261214/images/ubuntu/Ubuntu2604-Readme.md) gives Node.js 24.24.0. No log prints the version. The script has run on 22 and 26, on each side of it, and not on 24. Node 20 no longer matters.
- **A risk to know:** check 16 must send its request within 4 seconds of check 15's acceptance, on a service with 0.1 vCPU. A slow answer fails it, and a failing check is a failing proof.

## Item 5: the last version tag on `main` is the live version

**Passed, on the rule for a rollback whose fix this batch carries.** The last version tag on `main` is `v1.0.1` (`7ad9d3e`), and it is not live. This batch carries the fix of what rolled it back, DRAFT-16 (TASK-65). `v1.0.0`'s own fix, DRAFT-14, is in `v1.0.1`. So this Release ships both versions' content, and its notes, rollback plan and smoke Proof Walk cover them.

How: `gh api repos/<owner>/<repo>/git/matching-refs/tags/v`, and `git merge-base --is-ancestor v1.0.1 origin/main`.

## For the deploy's yes: the danger tests and the grant's limit

What this deploy does against each test of [Deploy Decision](../../../../jz-software-factory/phases/release.md#deploy-decision) and the limit of [the Deploy Grant](../../../project/decision-rights.md#pre-approved):

| Test | What this deploy does | Met? |
|---|---|---|
| It migrates or rewrites live users' data | The first migrations run on the production database. They create tables in an empty one: no live user and no user data exist. **Rollback:** the schema stays, unused, under a paused service | No, once row 3.3 shows `0 applied` |
| It changes authentication, access checks or the identity boundary | It puts the service's authentication live for the first time. This batch changes none of it. It adds two access rules: a job is seen by its own user only, and a key change waits for active jobs. The service's database user gets read and write on the tables, and cannot create any. The Sites Worker is untouched | Arguably yes, as for `v1.0.0` and `v1.0.1`: a first public endpoint with authentication |
| It needs a new paid resource, a secret or an account setting | Two secrets: the database's admin connection string, linked to the job alone, and `SMOKE_MCP_TOKEN` after the deploy. The first is the stronger one: it can do anything in the database. The service never gets it. **Rollback:** the link stays, because the next Release needs it; the job runs only when started | **Yes** |
| Its rollback plan cannot restore the last live version and its data | There is no last live version. The pause restores the state before the Release: nothing served. It has run twice and passed twice | No |
| The grant's limit: spends money | The service runs for the first time, on metered compute (`nf-compute-10`), expected inside the free allowance. The team has no invoice today. B2 is capped at zero spend. No OpenRouter call: `MEDIA_PROVIDER=fake` | **Yes:** it can spend a small amount |
| The grant's limit: touches live users' data | No live users exist | No |

**So this deploy is dangerous by the third test and by the grant's limit on money, and by the project's rules its yes is the owner's.** The owner's package for this batch, of 11 December 2026, gave the Manager "the deploy's yes" ([the decision log](../manager-decisions.md#the-owners-own-approval)). Whether that still holds for this deploy is for the Manager to judge.
