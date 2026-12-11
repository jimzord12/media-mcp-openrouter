# Pre-launch Checklist: Release Batch v1-shared-service

Written by the Release Engineer on 11 December 2026, in [Release Readiness](../../../../jz-software-factory/phases/release.md#release-readiness), from [the release brief](../release-brief.md). It records the [Release Candidate Cut](../../../../jz-software-factory/phases/release.md#release-candidate-cut) and each item of [the Pre-launch Checklist](../../../../jz-software-factory/phases/release.md#pre-launch-checklist), with how each was checked. The owner's steps follow [the runbook](../../../DEPLOY.md#the-steps-in-release-order). No value, identifier or address is written here.

**This is the shared service's first Release.** No version of it has ever been live: no version tag exists and no Northflank service exists yet. So "the last live version" is **none**. Going back means pausing the service, so that nothing is served ([the rollback plan](rollback-plan.md), departure D-3 of [the spec](../spec.md#1-where-this-comes-from)).

## Status

**The checklist is complete:** the Release Candidate Cut and items 1 to 5 all passed, on 11 December 2026.

| Part | Status |
|---|---|
| Release Candidate Cut | Passed. The push run on `5300e66` went green on its second attempt, after an outage of Sigstore's public transparency log (below) |
| Item 1, no secret | Passed |
| Item 2, data migrations | Passed: the connection check (row 3.7) shows `0 applied` |
| Item 3, configuration and secrets | Passed: every row, 3.1 to 3.9 |
| Item 4, the smoke Proof Walk's script | Passed |
| Item 5, the last version tag is the live version | Passed |

## Release Candidate Cut

**The code commit** is `58cb247` (`58cb2479…`, "Agent costs: S12, the Repair 3 Team lead") on `batch/v1-shared-service`. Every later commit changes only Release's own files (`841677c`, `5300e66` and the records after them), so the Release Candidate's code is `58cb247`'s. The Release Engineer's messages to the Manager name the last commit's full SHA. `58cb247` differs from `9e0c313`, where the local checks ran, by one line of `docs/specs/v1-shared-service/agent-costs.md`.

| Check | How it was checked | Result |
|---|---|---|
| Every Milestone of the Milestone Map is done and merged | `backlog task list --plain`: TASK-23, TASK-24 and TASK-25 are Done. Each Milestone's merge is on the Batch Branch | Passed. Open criteria P9, L6, L7, L8 and L10 are the spec's R criteria, proven in this Release, as [the Milestone Map](../milestone-map.md#what-each-milestone-proves-in-delivery-and-what-waits-for-release) says |
| The Pit Stop after each Milestone has ended | `docs/machinery-friction-inbox/pit-stop-log.md` | Passed: Pit Stops 1, 2 and 3 ended on 9, 10 and 11 December 2026 |
| The Batch Branch holds every Release that `main` holds | `git fetch --unshallow`, then `git diff --name-only $(git merge-base origin/batch/v1-shared-service origin/main) origin/main` | Passed. No Release has happened: no version tag exists. What `main` has beyond the Batch Branch is records only: 31 files under `docs/drafts/` and 6 under `backlog/archive/`. No missing merge |
| Root checks, at the root | `npm ci`, `npm test`, `node scripts/sync-agents.mjs --check`, `node scripts/check-links.mjs` | Passed: `npm test` 2155 pass, 0 fail; "Codex agent profiles are up to date"; "check-links: 613 files, 1125 links, all resolve"; `npm ci` found 0 vulnerabilities |
| `shared/` checks, in `shared/` (pnpm 12.25.1, the `packageManager` version) | `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `pnpm run build` | Passed: lint "98 files, 112 rules, 5 planted violations reported", Biome clean; typecheck clean; 937 tests pass in 22 files; build clean. `pnpm audit --prod`: no known vulnerabilities |
| Integration, in `shared/` | `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration`, against the brief's `postgres:18` container | Passed: 198 tests in 16 files, on PostgreSQL 18.7. Docker Hub refused the pull (HTTP 429). The same official image was pulled from `mirror.gcr.io/library/postgres:18` and `public.ecr.aws/docker/library/postgres:18`: both gave the digest `sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`, tagged `postgres:18` locally |
| GitHub Actions on the last commit | `gh api repos/<owner>/<repo>/commits/<sha>/check-runs`, and the Release workflow's push run Passed on `5300e66b8dce20f87f40e962864321a275dd0405`, run 48769387137, attempt 2. Every job ran: `push-checks / Sites Worker` and `push-checks / Shared service` succeeded, and so did `Build image` (job 149931217916), with build and push, `Attest build provenance` (attestation 79775229), `Verify attestation`, `Summary` and pruning. Before that, `Attest build provenance` failed six runs in a row from 10:52 UTC (on `d6a8d62`, `e6a5ad0`, `9e0c313`, `58cb247`, `841677c`, and attempt 1 of `5300e66`'s run) with `error creating tlog entry - (500) unexpected result from transparency log`: an outage at Sigstore, not a fault in the software. The Manager re-ran the failed jobs at about 11:06 UTC |
| Repository activity (R4-2, R5-4) | `gh api repos/<owner>/<repo>/activity`, every page by its `Link` cursor: 1019 entries, back to the creation of `main` on 2 December 2026, so the whole history | Passed. On `main`, on `batch/v1-shared-service` and on every branch merged into either, every push, force push, branch creation and deletion is by the owner's user. The 6 force pushes are the owner's user's, on branches outside `main` and the Batch Branch. 19 entries are `github-actions[bot]`'s: the P14 experiment's probe refs (`probe-p14-*`, `v9.9.9`, the probe tags), created and removed on 8 December 2026 as [the P14 record](../p14/record.md) shows. None of their commits is on `main` or the Batch Branch, except `e18b3d8`, which the owner's user pushed to `task-23-release-workflow` before the bot deleted the probe ref that pointed at it. Note: a cloud session acts as the owner's user, so this check cannot tell the owner's own pushes from a session's |

## Item 1: no secret

**Passed.**

- **How:** the Batch Branch's whole history, as a patch (`git log -p origin/batch/v1-shared-service`), searched in its added lines for OpenRouter, OpenAI, GitHub, AWS, Backblaze and Slack key shapes, JWTs, private-key blocks and database URLs with a password.
- **Found:** test values only. Each database URL's password is a fixed local or test value: `media-local-dev` (Compose and the brief's test database), `media-ci-only` (`ci.yml`), `media-review-only`, `placeholder`, and test markers such as `PwMarker7f3aQz` and `mkpass_9c1e`. The three `BEGIN PRIVATE KEY` lines are in `shared/tests/unit/database-tls.spec.ts` and TASK-25.3's entry: a refusal test whose body is the base64 of "SyntheticCertificateAFixtureNotARealCert".
- **Binary files:** `git log --numstat` over the batch's commits shows none.
- **Never committed:** `git ls-files` shows no `.env` file and nothing under `.local/`.

## Item 2: data migrations

**Passed.** Row 3.7's connection check showed `0 applied` on 11 December 2026.

- **What runs:** the six existing migrations, `shared/migrations/0000_fixture_jobs.sql` to `0005_upload_storage_namespace.sql`, and nothing else. The deploy run's migration job applies them before the service changes, as `scripts/northflank-deploy.mjs` says.
- **On which data:** the production database is the empty PostgreSQL addon. The owner's connection check in item 3 must show `0 applied`. Any other count stops the Release and goes to the Manager.
- **Undo:** no live users' data exists to migrate or rewrite. On a rollback the schema stays, as [the rollback plan](rollback-plan.md) says. This item's pass rests on the connection check showing `0 applied`.

## Item 3: every configuration value and secret is set for the live service

**Passed.** The rows ran in [the runbook's order](../../../DEPLOY.md#the-steps-in-release-order). The Manager takes each owner row to the owner, and this table records it as done when the owner says so.

| # | Row | Who | Status |
|---|---|---|---|
| 3.1 | The rulesets, the secret-less `production` Environment and `RELEASE_ACTORS` (Delivery, Milestone 1) | The owner | Done in Delivery. The rulesets read through the API on 11 December 2026: `versions-tags` (tag, `refs/tags/v*`) and `main-and-batch` (branch, the default branch and `refs/heads/batch/**`), each active, each with the rules creation, update and deletion, and each with one bypass actor: the Repository admin role (`RepositoryRole` 5), mode `always`. No app |
| 3.2 | P6's API reads: the Environment's deployment rule, `RELEASE_ACTORS`, and the secret names | Release Engineer | **Cannot be read from a cloud session:** the proxy answers 403 to every path under `environments/`. They go to the owner: `gh api repos/<owner>/<repo>/environments/production --jq '{deployment_branch_policy, protection_rules}'`, `gh api repos/<owner>/<repo>/environments/production/deployment-branch-policies --jq '.branch_policies[] \| {name, type}'`, `gh variable list --env production` and `gh secret list --env production`. Expected: tag policy `v*.*.*` only, no required reviewer, `RELEASE_ACTORS` the owner's user alone, and no secret yet (before row 3.9). In GitHub: the repository's Settings, Environments, `production`. "Deployment branches and tags": one rule, type Tag, `v*.*.*`, and nothing else. "Required reviewers": off. "Environment variables": `RELEASE_ACTORS` alone, holding the owner's GitHub user and nothing else. "Environment secrets": none before row 3.9, then exactly the five that row names, and `SMOKE_MCP_TOKEN` after the deploy. The owner confirms each, now and again after row 3.9 |
| 3.2, result | The owner's read, by screenshots, about 11:20 UTC on 11 December 2026, relayed by the Manager | The owner | **Passed.** "Deployment branches and tags": Selected branches and tags, one rule `v*.*.*` (applying to 0 tags). Environment secrets: none. Environment variables: `RELEASE_ACTORS` = the owner's user alone. Required reviewers: not seen in the screenshots. It was set up as "no required reviewer" in Delivery (row 3.1), and if it were on, a run would only wait for a review. To confirm again after row 3.9: exactly the five secrets that row names |
| 3.3 | [The package is public](../../../DEPLOY.md#github-the-package-is-public) | The owner | **Passed:** the GHCR package `media-mcp` shows Public (the owner's screenshot, 11 December 2026, relayed by the Manager) |
| 3.4 | [Verify the Release Candidate's image](../../../DEPLOY.md#verify-the-release-candidates-image) (T17), before row 3.5 | Release Engineer | **Passed**, by the Manager's decision (option c): the push run's own `Verify attestation` step, read by the Release Engineer in the log of job 149931217916 (run 48769387137, attempt 2). It ran the runbook's exact command with `--source-ref refs/heads/batch/v1-shared-service` and `--source-digest 5300e66b8dce20f87f40e962864321a275dd0405`, and exited 0. Verified digest: `sha256:90a88e71840d306a768f8858a4c24ae7d41a0f9d932b9544df247286ba3a5b02` (tag `build-5300e66…`). A cloud session cannot run the command itself: its network refuses the attestation bundle host and the Sigstore trust-root host. Each later records-only commit's push run builds its own `build-<SHA>` image from the same code, so this verified digest stays the one the owner uses for rows 3.5 to 3.7. The deploy itself builds and verifies `v1.0.0`'s own image |
| 3.5 | [Northflank: the role, the token, the job and the service](../../../DEPLOY.md#northflank-the-role-the-token-the-job-and-the-service), the service paused at once | The owner | **Passed**, from the owner's screenshots. **The digest:** the job's form shows the image in full as the verified digest of row 3.4, ending `…ba3a5b02`, marked "Image is accessible" and "Public image". The service's header shows the same image. An earlier "`…a3b02`" was the Manager's slip in relaying it. **The rest,** also of about 13:45 UTC on 11 December 2026, relayed by the Manager. **The team role `media-mcp-release`:** a custom role restricted to the project. It allows services (general read, update and restart; view deployment observability), jobs (general read, run job; view deployment observability) and observability (logs and metrics read), and nothing else. The owner is its member. **The API token** is made from the role and kept by the owner for row 3.9. **The job `media-mcp-migrate`:** manual, no schedule, a 600 s time limit. **The service `media-mcp`:** 1 instance, port 8080 public over HTTP(S), readiness on `/readyz` and liveness on `/healthz`, the image's default command, paused (0 instances). The job and the service are both from the verified image by digest. One earlier run of the job, with the image's default command (the server, not the check), failed before the check was run. It applied no migration: row 3.7 shows `0 applied` |
| 3.6 | [Database and secrets, on the service and the job](../../../DEPLOY.md#database-and-secrets-on-both-the-service-and-the-job) | The owner | **Passed**, from the owner's screenshots of about 14:00 UTC on 11 December 2026, relayed by the Manager. **Set on the service `media-mcp` directly:** `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_SECRET`, `PLAYBACK_SIGNING_SECRET`, `MEDIA_PROVIDER` (`fake`) and `PUBLIC_ORIGIN`, the service's own origin with no path. The three secrets were generated again once, after a format slip. The Manager checked their formats against `shared/src/config.ts`: base64url for the admin token and the playback secret, standard base64 for the encryption secret. **Inherited by the service:** `S3_BUCKET`, `S3_ENDPOINT`, `AWS_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` from the runtime group `media-mcp-storage`, restricted to `media-mcp` alone, and `DATABASE_URL` from `media-mcp-database`. **On the job `media-mcp-migrate`:** only `DATABASE_URL`. **Never set:** `DATABASE_ALLOW_PLAINTEXT`, `UPLOAD_STORAGE_ALLOW_MEMORY`, `DATABASE_CA_CERT`. **The service** is still paused. **Recorded before these settings:** a runtime secret group `media-mcp-database` links the addon's connection string, unedited, as `DATABASE_URL`, restricted to `media-mcp` and `media-mcp-migrate`. `DATABASE_CA_CERT` is unset: row 3.7's check passed with full verification, so the addon's certificate chains to a public authority. |
| 3.7 | [Connection check](../../../DEPLOY.md#connection-check) (L10): must end `SUCCESS` with `connected` and `0 applied` | The owner | **Passed:** one run of `media-mcp-migrate` with the command `node dist/db/migrate.js --check` ended Success, exit code 0, and printed exactly `connected` and `0 applied` (the owner's screenshot, about 13:45 UTC on 11 December 2026) |
| 3.8 | Every ref under `refs/tags/v` listed again, none found, just before row 3.9 (R5-1) | Release Engineer | **Passed:** `gh api repos/<owner>/<repo>/git/matching-refs/tags/v` answered `[]` at 13:44:05 UTC on 11 December 2026, and so did `…/matching-refs/tags`. The owner enters the secrets next |
| 3.9 | [The `production` Environment's secrets](../../../DEPLOY.md#the-production-environments-secrets), **last**: `NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `NORTHFLANK_JOB_ID`, `SERVICE_PUBLIC_ORIGIN` | The owner | **Passed**, after row 3.8, from the owner's screenshot of about 14:05 UTC on 11 December 2026, relayed by the Manager. Settings, Environments, `production`, "Environment secrets" lists exactly `NORTHFLANK_API_TOKEN`, `NORTHFLANK_JOB_ID`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID` and `SERVICE_PUBLIC_ORIGIN`, and nothing else. `SERVICE_PUBLIC_ORIGIN` holds the same origin as the service's `PUBLIC_ORIGIN`. `RELEASE_ACTORS` and the tag rule are unchanged since row 3.2 |

`SMOKE_MCP_TOKEN` is not part of this item. The owner enters it in the Smoke Proof Walk Run, after the deploy, when the smoke user exists (D-1).

## Item 4: the smoke Proof Walk's script is ready

**Passed.**

- **The script:** `shared/scripts/smoke-live.mjs`, its eleven checks as [the spec](../spec.md#the-live-smoke-script-sharedscriptssmoke-livemjs) lists them, run by `release.yml`'s smoke step against the public HTTPS address with synthetic data only.
- **This Release's smoke Proof Walk (D-2)** is four runs and one owner check:
  1. The deploy run, `checks: basic`: checks 1 to 3.
  2. The owner creates the owner's user and the smoke user, enters `SMOKE_MCP_TOKEN`, and runs the phone check (L7).
  3. `mode: smoke`, `checks: full`: checks 1 to 11.
  4. `mode: restart`.
  5. `mode: smoke`, `checks: full`, `persist_from: v1.0.0`: checks 1 to 11, with check 10 finding the persistence job written in step 3.
- **Shown able to fail:** in Milestone 3, `shared/tests/integration/smoke-live.spec.ts` runs the script against the app started locally. Its "each broken case fails exactly its check (C12)" tests break each check's case in turn, and only that check fails (L5). They ran green in this Cut's integration run.

## Item 5: the last version tag on `main` is the live version

**Passed.** `gh api repos/<owner>/<repo>/git/matching-refs/tags/v` and `…/matching-refs/tags` both answer `[]`. No version tag exists, and no version is live. No earlier Release was rolled back, so this Release ships no rolled-back version.

## For the deploy's yes: the danger tests and the grant's limit

The project has a Deploy Grant ([decision rights](../../../project/decision-rights.md#pre-approved)). What this deploy does against each test of [Deploy Decision](../../../../jz-software-factory/phases/release.md#deploy-decision) and the grant's own limit, so that the Manager can judge:

| Test | What this deploy does | Met? |
|---|---|---|
| It migrates or rewrites live users' data | It applies the six migrations to an empty production database. No live users or user data exist yet | No, if the connection check shows `0 applied` |
| It changes authentication, access checks or the identity boundary | It puts the service's existing authentication live for the first time: the admin bearer token on `/admin/users`, per-user MCP tokens on `/mcp`, and signed playback links. The code is unchanged from what Delivery reviewed. The Sites Worker and its identity boundary are untouched | Arguably yes: a first public endpoint with authentication. For the Manager to judge |
| It needs a new paid resource, a secret or an account setting | It needs a new Northflank service and job, a team role and an API token (account settings); three service secrets (`ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_SECRET`, `PLAYBACK_SIGNING_SECRET`); five Environment secrets; then `SMOKE_MCP_TOKEN` | **Yes** |
| Its rollback plan cannot restore the last live version and its data | There is no last live version. The plan pauses the service, which restores the state before the Release: nothing served. The schema stays in the empty database, holding only synthetic smoke data | No |
| The grant's limit: spends money | The Northflank service runs on metered compute in the owner's team, within the billing limit and the low-balance card that [NORTHFLANK-AND-B2.md](../../../NORTHFLANK-AND-B2.md#spend-and-caps) records. B2 is capped at zero spend. No OpenRouter call: `MEDIA_PROVIDER=fake` | **Yes:** it can spend a small amount |
| The grant's limit: touches live users' data | No live users exist. Only the owner's user and the smoke user are created, by the owner | No |

**So this deploy is dangerous by the third test and by the grant's limit on money. The deploy's yes is the owner's.** The spec says the same until the Machinery change it names lands ([spec section 1](../spec.md#1-where-this-comes-from)).
