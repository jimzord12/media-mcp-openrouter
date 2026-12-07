# Spec: Release Batch v1-shared-service

**Status:** Draft Spec, written by the Solutions Architect on 7 December 2026, corrected after Round 1 and again after Round 2 on 7 December 2026. Not approved.

**Approval:** pending. The approver is the owner (Feature Request path).

**Spec Approval Rounds:** Round 1 started on 7 December 2026, written by the Manager when it started the Round's Reviewer. Round 1 ended on findings: [spec-review-round-1.md](spec-review-round-1.md). Round 2 started on 7 December 2026, on the corrected Draft Spec. Round 2 ended on findings: [spec-review-round-2.md](spec-review-round-2.md). Round 3 started on 7 December 2026, on the Draft Spec corrected for the batch without DRAFT-7. Round 3 ended on findings: [spec-review-round-3.md](spec-review-round-3.md). The Manager gave the Stage a fourth Round ([decision 8](manager-decisions.md)). The Approval Round Limit is 3.

## 1. Where this comes from

| Source | What it gives | File |
|---|---|---|
| Statement of Intent | The outcome, user, success, constraints and scope, with the owner's yes, and the change of 7 December 2026: DRAFT-7 left the batch | [statement-of-intent.md](statement-of-intent.md) |
| Chosen Option | Stack Choice A (Actions builds the image, Northflank runs that exact image), the Library Choices, the Northflank API calls | [chosen-option.md](chosen-option.md) |
| Assumptions Check | 17 assumptions, with the owner's answers of 7 December 2026 | [assumptions.md](assumptions.md) |
| V1 specification | The accepted decisions, cited below by number ("D13" is Decision 13) | [V1-SPEC.md](../../V1-SPEC.md) |
| Work Requests | DRAFT-11 (TASK-13), DRAFT-12 (TASK-15) | `backlog/` |
| The Manager's decisions | Decisions the Manager took on the owner's behalf | [manager-decisions.md](manager-decisions.md) |

**What changes against the Statement of Intent and the confirmed assumptions:**

| Was | This spec says | Why |
|---|---|---|
| Statement of Intent: the batch holds DRAFT-7, "accepts generate-video jobs safely", product option A | **DRAFT-7 left the batch** (owner's choice, 7 December 2026). The live service has the tools that exist today: `get_service_info`, `get_account`, the OpenRouter key tools, `create_upload_link`, `inspect_upload`, `mobile_fixture`. No video job is accepted. Option A stands for the batch that takes DRAFT-7 | Spec Review Round 2, F14: the batch was at 10 against the Batch Size Cap of 8 |
| Assumption 2 (option D, the fixture completer) and assumption 3 (smoke tests of retry and capacity) | **Leave with DRAFT-7**, not asked again | They describe job admission |
| Assumption 5: the smoke tests check `generate_video` and the tool list "with `generate_video` and `list_video_models`" | The smoke checks cover today's tools (section 4.3), and add the admin boundary (V1 section 5) | DRAFT-7 left; Round 2, O5 |
| Assumption 7: the deploy's restart; a fake job from before it is completed after it (narrowed on 7 December 2026, option A) | The job half leaves with DRAFT-7. What stays: **a `mobile_fixture` job saved before a restart or a deploy is found after it** (smoke check 10) | DRAFT-7 left; the Manager asked to keep a live persistence proof that can fail |
| Assumption 9: the deploy starts on a push to `main`; the `production` Environment lets only `main` deploy; a manual run from `main` is allowed | **Only `workflow_dispatch` on a version tag deploys.** The Environment admits only version tags. No push deploys | Round 1, R3: `main` also receives records, Machinery changes and reverts, which must never deploy; the factory deploys the tagged commit the owner approved |
| Assumption 9: the Manager gives the deploy's yes | **Takes effect only when the Machinery change in [the Friction Report](../../machinery-friction-inbox/2026-12-07-factory-release-keeps-every-deploy-for-the-owner.md) lands**: the factory's Release says "No role deploys on an earlier yes". Until then the owner's Deploy Approval holds for every deploy | The Manager's note to Round 1 |
| Assumption 13: `OPENROUTER_KEY_ENCRYPTION_KEY`; the `production` Environment limited to `main` | `OPENROUTER_KEY_ENCRYPTION_SECRET`, the name `shared/src/config.ts` reads; the Environment limited to version tags | Round 1, R2 and R3 |
| Assumption 13: the owner creates the service and the job before the first deploy | Kept, and placed in the Pre-launch Checklist: the service is created **paused** (section 4.3) | Round 2, F1 |

**Where this spec departs from [the factory's Release](../../../jz-software-factory/phases/release.md)**, because this batch creates its own deploy target (the open Friction Report [2026-12-06-release-assumes-a-deploy-target-exists](../../machinery-friction-inbox/2026-12-06-release-assumes-a-deploy-target-exists.md)). The Manager records them there. Each holds for this batch's Release only:

| # | Departure | Step |
|---|---|---|
| D-1 | The owner is part of the smoke Proof Walk: the owner creates the users (only the owner holds the admin token), enters the smoke user's token, runs the phone check (L7) and reads the spend. Release needs the owner in Deploy and Verify only when a rollback fails | Smoke Proof Walk Run |
| D-2 | The smoke Proof Walk is four runs of the release workflow, not one script run: the deploy run's basic checks, then a full smoke run, a restart, and a full smoke run after it | Smoke Proof Walk Run |
| D-3 | The rollback has no last live version to go back to: it pauses the service | Rollback |

Every later Release of this project follows Release as written: the deploy run's smoke script is the whole smoke Proof Walk, and the owner takes no part in it.

## 2. Objective

The shared service runs on Northflank in fixture mode, deployed through a gated pipeline. It does not yet accept generate-video jobs.

- **User:** the owner alone, through one test user, on Claude Android and Claude web.
- **Why now:** every later batch needs a live service and a working pipeline, and deploy problems should show up early.

## 3. Capability Map

| Module id | Responsibility | Work Request | Depends on |
|---|---|---|---|
| `release-pipeline` | The release workflow and the deploy script: the checks, the image build, the migration job run, the deploy, the rollback, the pause, the restart, the smoke-only run and the log watch | DRAFT-11 | The existing CI checks |
| `live-service` | Deployment hardening, B2 storage in fixture mode, the live smoke script, and the setup runbook | DRAFT-12 | `release-pipeline` runs its smoke script |

Build order: either order; each is built and tested without the other. The first deploy is not a Milestone's work: it is this batch's Release (section 5).

## 4. Behaviour

### 4.1 `release-pipeline` (DRAFT-11)

#### What starts a run (R3, F2, F3)

`.github/workflows/release.yml` has two triggers.

| Trigger | What it does | Environment, secrets |
|---|---|---|
| `push` to a Batch Branch (`batch/**`), when `shared/` or the workflow changes | **Build only:** builds the image and pushes it to GHCR tagged `build-<commit SHA>`. Never pushes a version tag, never calls Northflank. It is how the image of the Release Candidate exists before Release (section 4.2, runbook) | None |
| `workflow_dispatch` **on a version tag** (the run's ref is the tag), with the inputs below | Every Northflank action | `production` |

- The run's ref is the version. There is no `version` input. Before any job that uses a secret, a first job checks that `github.ref_type` is `tag`, that `github.ref_name` matches `^v[0-9]+\.[0-9]+\.[0-9]+$`, and that the tag's commit is on `main` (`git merge-base --is-ancestor`). Otherwise the run stops.
- A run on a tag uses **that tag's** `release.yml` and scripts. A rollback is dispatched on the tag of the version it goes back to, and so runs that version's own workflow.
- The `production` Environment admits only refs matching `v*.*.*` tags, and has no required reviewer.
- Inputs reach steps only through `env:`, never interpolated into a `run:` line.
- No push or pull request ever reaches the `production` Environment.

| Input | Values | Used by |
|---|---|---|
| `mode` | `deploy`, `rollback`, `pause`, `restart`, `smoke`, `logs` | All |
| `checks` | `basic` or `full` (default `full`) | `deploy`, `rollback`, `smoke` |
| `persist_from` | Empty, or a version tag: the version whose persistence job smoke check 10 must find | `deploy`, `rollback`, `smoke` |

`checks: full` with no smoke token in the Environment fails at once; it never falls back to `basic`.

#### `mode: deploy`

```mermaid
flowchart LR
    Tag["Dispatch on the version tag"] --> Checks["CI checks on the tag's commit"]
    Checks --> Build["Build, push, take the digest"]
    Build --> Read["Read calls: service, job, runs"]
    Read --> Migrate["Migration job on the new digest"]
    Migrate -->|SUCCESS| Patch["Point media-mcp at the digest; resume"]
    Patch -->|COMPLETED| Smoke["Smoke script"]
    Read -->|unexpected answer| Stop["Stop: nothing changed"]
    Migrate -->|other| Stop
    Patch -->|FAILED or timeout| Fail["Fail the run"]
    Smoke -->|fail| Fail
```

1. **Checks** on the tag's commit (`github.sha`): the CI jobs, reused through `workflow_call`.
2. **Build** one image from `shared/Dockerfile`, with the label `org.opencontainers.image.revision` set to the commit SHA; push it to GHCR tagged with the version; take the digest from the build's own output. Only this job has `packages: write`.
3. **Deploy job**, in the `production` Environment, `contents: read`. The Northflank secrets reach the deploy-script steps only. The script `scripts/northflank-deploy.mjs` (Node's `fetch`):
   1. **Read calls first** (R5, F1): get the service and its current image, get the job, list the job's runs. A missing field or an unexpected status stops the run before anything changes. These are the calls a separate preflight would have made.
   2. Refuses to go on while a migration job run is still active.
   3. Prints the digest the service runs now: the rollback target.
   4. Runs the migration job on the new digest with the command `node dist/db/migrate.js`; polls until `SUCCESS` or `FAILED`, for at most 10 minutes. Anything but `SUCCESS` stops the run; the service is not touched.
   5. Points `media-mcp` at the new digest (`PATCH .../services/deployment/{s}`), then resumes it (`POST .../services/{s}/resume`); a 409 "not paused" answer is success. Polls until the deployment is `COMPLETED`, for at most 10 minutes. `FAILED` or a timeout fails the run.
4. **Smoke**: `shared/scripts/smoke-live.mjs` with the `checks` and `persist_from` inputs and the smoke secrets only (section 4.2).
5. **Summary**: the version, the new and the previous digest, the schema state, and each smoke check's pass or fail. **The schema state** is the tag of the last entry in `shared/migrations/meta/_journal.json` at the deployed commit, read from the checkout (F8). Nothing is read from the job's logs.

#### `mode: rollback` (F3)

- Dispatched on the tag of the last live version.
- No checks, no build and **no migration**: the schema stays where the later migrations left it, and the older image must accept it (D13: migrations keep compatibility with the preceding version; no automatic database rollback).
- Resolves the GHCR image tagged with that version to its digest, reads its `org.opencontainers.image.revision` label, and **refuses unless it equals the tag's commit**. A moved GHCR tag cannot deploy code that was not the tagged, checked commit.
- Then the read calls, steps 3.3 and 3.5 of `deploy`, and the smoke script.

#### `mode: pause` (F4)

- The rollback of a first Release, when no live version exists to go back to. Dispatched on the failed version's tag.
- Pauses `media-mcp` (`POST .../services/{s}/pause`). The schema stays.
- Done when the public `/healthz` stops answering 200 within 2 minutes; otherwise the run fails, and the rollback has failed.

#### `mode: restart`, `mode: smoke`, `mode: logs` (F5)

| Mode | What it does |
|---|---|
| `restart` | Restarts `media-mcp` (`POST .../services/{s}/restart`), then polls until the deployment is `COMPLETED` and the public `/readyz` answers ready, for at most 5 minutes; otherwise the run fails |
| `smoke` | Runs only the smoke script, with `checks` and `persist_from` |
| `logs` | **The log watch.** Waits the Release Log Watch Window (15 minutes) from the run's start, then reads the service's runtime logs for that window (`GET .../services/{s}/logs`) and its memory (`GET .../services/{s}/metrics`). It prints only: the number of log lines at level `error` or above, the time of each, and the peak memory use in percent. Never a log line's text. More than zero errors fails the run |

#### What the deploy script prints (O4)

Only its own messages, HTTP status codes, digests, statuses and counts. **Never** a Northflank response body or error body, a token, or a project, service or job ID.

#### CI coexistence (R4, O1)

- `ci.yml` keeps its pull-request and push triggers and gains `workflow_call`.
- Its concurrency group becomes `ci-${{ github.workflow }}-${{ github.ref }}`, so a run called from `release.yml` never shares a group with a CI run; `cancel-in-progress` is true only for pull requests.
- `release.yml` has its own group `release` with `cancel-in-progress: false`: two releases never run at once. GitHub keeps one pending run per group, so a third dispatch replaces the pending one; the Release Engineer dispatches one run at a time and waits for it.

#### The Northflank token

- Entered by the owner as a `production` Environment secret. It takes a team role (Northflank has no per-project token) limited to: view and update the service, pause, resume and restart it, view its logs and metrics, view and run the job.
- Only the `production` Environment's runs use it. No role holds it outside GitHub.

#### Rules

- **Never** a paid OpenRouter call (D13): the live service runs with `MEDIA_PROVIDER=fake`, and the workflow holds no OpenRouter key.
- **Secrets** of the `production` Environment, entered by the owner: the Northflank token, the project, service and job IDs, the service's public origin, the smoke user's MCP token. None is printed.

### 4.2 `live-service` (DRAFT-12)

#### B2 storage in fixture mode (R1)

- `loadConfig` builds the upload storage settings whenever the S3 variables are present, in either provider mode (today only with `MEDIA_PROVIDER=openrouter`).
- `createUploadObjectStore` uses the S3 store whenever storage settings exist, and the in-memory store only in fixture mode **without** them (local development and CI).
- So the live service, in fixture mode with the storage secret group attached, writes and reads uploads in private B2 (assumption 5, TASK-15's criterion 1, V1 section 5).

#### Deployment hardening

| Change | Detail |
|---|---|
| TLS-only database in production (F10) | In the shared base config, so the service's `loadConfig` and the migration entry point's `loadMigrationConfig` both apply it. With `NODE_ENV=production`, startup refuses a `DATABASE_URL` whose `sslmode` is not `verify-full`, unless `DATABASE_ALLOW_PLAINTEXT=true`, which is set only in `compose.yaml` and which the runbook forbids on Northflank. **The TLS options are built explicitly:** the `ssl*` parameters are removed from the URL given to `pg.Pool`, and the pool gets `ssl: { rejectUnauthorized: true }`, plus `ca` when the optional secret `DATABASE_CA_CERT` (PEM) is set. So a parsed URL can never drop the CA. Whether the addon's certificate needs that CA is found at the first connection in Release; either way the connection is verified |
| Pinned base images | Every `FROM` in `shared/Dockerfile` names its image by digest |
| `/readyz` | Answers ready or not ready, with no reason in the public body; the reason goes to the log |

Not in scope: an app rate limiter (assumption 12).

#### The live smoke script, `shared/scripts/smoke-live.mjs`

Run by `release.yml` against the public HTTPS address, as the smoke user. It **prints only each check's name and pass or fail**: never a reply body, a URL or an assertion diff, and every link it receives is masked (`::add-mask::`) before anything else happens (R15). It uses only Node's built-ins.

| # | Check | `basic` | `full` |
|---|---|---|---|
| 1 | `/healthz` and `/readyz` answer OK over HTTPS; the `/readyz` body has no reason | Yes | Yes |
| 2 | A missing or wrong `x-api-key` on `/mcp` is refused | Yes | Yes |
| 3 | `/admin/users` refuses a request with no token | Yes | Yes |
| 4 | `/admin/users` refuses the smoke user's MCP token (O5) | | Yes |
| 5 | MCP handshake; the tool list is exactly today's tools (section 1) | | Yes |
| 6 | `get_service_info` reports `provider_mode: fake` | | Yes |
| 7 | `get_account` answers for the smoke user | | Yes |
| 8 | The OpenRouter key status answers, with the settings link | | Yes |
| 9 | `create_upload_link`, then an upload of a synthetic PNG through the upload page; `inspect_upload` sees it with its size and type (B2 write) | | Yes |
| 10 | **Persistence.** When `persist_from` is set, `mobile_fixture` `lookup` of `smoke-persist-<persist_from>` must return the job with the fixed smoke prompt; an unknown request ID fails the check. Then `submit` of `smoke-persist-<this version>` with the fixed prompt (a rerun of the same version gets the same job back) | | Yes |
| 11 | `mobile_fixture` `submit` under `smoke-run-<run ID>`; its playback link answers a byte-range request with 206 | | Yes |

- A request ID holds no dots (`^[A-Za-z0-9_-]{1,80}$`), so a version is written with underscores: `smoke-persist-v1_0_0`.
- `persist_from` is the last live version, which passed its own full smoke run, so its job exists. A wiped or wrong database fails check 10.

Not checked live: real job completion, real playback, the storage deletion done by the cleanup pass (the integration tests prove it), B2 version deletion (proved by hand in TASK-14), real-generation cost.

#### The setup runbook, `docs/DEPLOY.md`

What the owner sets up, and in which Step. No identifier, address or secret goes into the repository; they live in `.local/DEPLOYMENT.md`. The Manager takes each owner step to the owner; the Release Engineer records each Pre-launch item as passed when the owner says it is done, and checks what it can see itself (the Environment's rule and secret names through the GitHub API, never values).

| Step of Release | Who | What |
|---|---|---|
| Pre-launch Checklist (item 3) | The owner | Make the GHCR package public. It exists once `release.yml` is on the Batch Branch: the Batch Branch's build run pushed `build-<SHA>` (GitHub makes a new package private) |
| Pre-launch Checklist (item 3) | The owner | In Northflank: create the team role and the API token (section 4.1); create the job `media-mcp-migrate` (manual runs only) from the Release Candidate's `build-<SHA>` image; create the service `media-mcp` from the same image, with its port, health check (`/healthz`) and readiness check (`/readyz`), and **pause it at once**, before anything is linked to it. Nothing is served before the deploy |
| Pre-launch Checklist (item 3) | The owner | Link the PostgreSQL addon's `DATABASE_URL` (with `sslmode=verify-full`) to the service and the job; attach the storage secret group to the service only; enter the runtime secrets through a private flow: `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_SECRET` (32 bytes, standard base64), `PLAYBACK_SIGNING_SECRET`; set `MEDIA_PROVIDER=fake` and `PUBLIC_ORIGIN`. Never `DATABASE_ALLOW_PLAINTEXT` |
| Pre-launch Checklist (item 3) | The owner | Create the GitHub `production` Environment (version tags only, no reviewer) with the Northflank token, the project, service and job IDs, and the public origin |
| Smoke Proof Walk Run, first Release only (D-1) | The owner | Create the owner's own user and the smoke user with `POST /admin/users`, from the owner's machine; enter the smoke user's MCP token as an Environment secret; then the phone check (L7) and the spend reading (L8) |

The smoke user needs no OpenRouter key: no check stores or uses one.

## 5. The Release of this batch, Step by Step (F1, F5, F6)

Every action has a role that may do it, the credential it uses, and the Step it sits in. "Dispatch" means the Release Engineer starts `release.yml` on the version tag with the given inputs, through the GitHub API; it holds no Northflank or admin credential.

| Step | Who | Action | Credential |
|---|---|---|---|
| Delivery, `release-pipeline` Milestone merged | (automatic) | The Batch Branch's push runs the build-only trigger | `GITHUB_TOKEN`, `packages: write` |
| Release Candidate Cut | Release Engineer | The checks are green on the last commit; its build run pushed `build-<SHA>` | none |
| Pre-launch Checklist | The owner, through the Manager | The runbook's Pre-launch rows | The owner's accounts |
| Pre-launch Checklist | Release Engineer | Items 1 to 5. Item 2: the six existing migrations and nothing else run on an empty database; the rollback plan says the schema stays. Item 4: the smoke script, whose proofs L5 showed able to fail. Item 5: no version tag exists yet, so no live version | none |
| Release Notes, Rollback Plan Writing | Release Engineer | The release notes list every run the yes covers: the deploy, the smoke, restart and logs runs of section 5, and the rollback plan's `pause`. The rollback plan: trigger, `pause`, "done when `/healthz` stops answering", the schema stays, Bug Report | none |
| Release Candidate Examination | Manager | As Release says | none |
| Deploy Decision | The owner (until the Machinery change; section 1) | The yes, covering the runs the release notes list | none |
| Version Tagging | Release Engineer | Tags the Release Candidate's last commit `v1.0.0` (the version the owner approved) | Push rights |
| Batch Branch Merge | Manager | As Release says | Pre-approved merge after the yes |
| Deploy | Release Engineer | Dispatch `mode: deploy, checks: basic` (no smoke user exists yet) | `production` Environment |
| Smoke Proof Walk Run (D-1, D-2) | The owner, through the Manager | Creates the users, enters the smoke token, runs the phone check (L7), reads the spend (L8) | The owner's admin token and accounts |
| Smoke Proof Walk Run | Release Engineer | Dispatch `mode: smoke, checks: full`; then `mode: restart`; then `mode: smoke, checks: full, persist_from: v1.0.0`. A failing run, or a failing phone check, is a failing proof | `production` Environment |
| Log Watch | Release Engineer | Dispatch `mode: logs`; the run's result is the watch | `production` Environment |
| Rollback (D-3), only on a listed failure | Release Engineer | Dispatch `mode: pause` on `v1.0.0`; the run passes once `/healthz` stops answering. The Bug Report as Release says. A failing `pause` goes to the Manager, which takes it to the owner | `production` Environment |
| Release Reporting | Manager | The closing report, with L8's numbers: the peak memory from the logs run and the spend the owner read | none |

**Every later Release** (not this batch's): the deploy run is `mode: deploy, checks: full, persist_from: <last live version>`, which is the whole smoke Proof Walk; the rollback is `mode: rollback` dispatched on the last live version's tag.

## 6. Success criteria

"Integration" means Vitest against a real PostgreSQL 18 (CI's "Shared service" job); "unit" means Vitest without a database (the same job); `node --test` is the repository root's test runner, which CI's "Sites Worker" job runs through the root's `npm test`. **D**: proven in Delivery, in a Milestone's tests and review. **R**: proven in Release, by the run or step named.

### `release-pipeline`

| ID | Criterion | How it is tested | Where |
|---|---|---|---|
| P1 | No push or pull request reaches the `production` Environment; a Batch Branch push only builds and pushes `build-<SHA>`; only a dispatch on a valid version tag whose commit is on `main` runs a Northflank action | The workflow's triggers and job conditions; `node --test` of the ref validation (a branch ref, a bad pattern, a tag not on `main`) | D |
| P2 | The image is built only after every check passes on the tag's commit, carries that commit in its revision label, and is deployed by the digest the build returned | The workflow's `needs:` and `workflow_call` inputs; the deploy run's summary | D, R |
| P3 | A migration run that does not end in `SUCCESS` stops the run before the service changes; a run still active blocks a new one | `node --test` with a mocked API returning `FAILED`, a timeout, and an active run: no service update call is made | D |
| P4 | The read calls come first, and an unexpected answer stops the run before any change; the previous digest is printed before the service changes; a rollout that ends `FAILED` or times out fails the run; a paused service is resumed after the image change, and a 409 "not paused" counts as success | `node --test` with a mocked API; the call order is asserted | D |
| P5 | Two releases never run at once, a running release is never cancelled, and a release's called checks never share a concurrency group with a CI run | The workflow files' `concurrency` settings | D |
| P6 | Least privilege: `contents: read`; `packages: write` in the build jobs only; the Northflank token only in the deploy-script steps; only version tags may use the `production` Environment | The workflow file; the Environment's rule, read through the GitHub API in the Pre-launch Checklist | D, R |
| P7 | No step can make a paid OpenRouter call | The workflow holds no OpenRouter key; smoke check 6 shows fixture mode live | D, R |
| P8 | `mode: rollback` deploys the earlier version's image by digest, without checks, build or migration, and refuses an image whose revision label is not the tag's commit | `node --test` of the rollback path with a mocked API and registry, including a mismatched label | D |
| P9 | The calls the script uses answer as it expects on the live API | The deploy run's read calls, which stop the run before any change otherwise | R |
| P10 | Inputs reach steps only through `env:`; an invalid ref stops the run before any secret is used | The workflow file; `node --test` of the validation | D |
| P11 | `pause` passes only once `/healthz` stops answering; `restart` waits for readiness; `logs` prints only counts, times and memory percent, and fails on any error line | `node --test` with a mocked API and a mocked origin, including a log line holding a fake token that must not appear in the output | D |
| P12 | The script never prints a response or error body, a token or an ID | `node --test`: mocked error bodies and IDs carry a marker string; the captured output never contains it | D |
| P13 | The summary's schema state is the last migration tag of the deployed commit's journal | `node --test` of the summary with a fixture journal | D |

### `live-service`

| ID | Criterion | How it is tested | Where |
|---|---|---|---|
| L1 | Production startup, of the service and of the migration entry point, refuses a `DATABASE_URL` without `sslmode=verify-full`, unless `DATABASE_ALLOW_PLAINTEXT=true`. For a verify-full URL, the options given to `pg.Pool` hold a URL with no `ssl*` parameter and `ssl: { rejectUnauthorized: true }`, plus `ca` when `DATABASE_CA_CERT` is set | Unit tests of both config loaders and of the pool options builder; the Compose smoke test (`pnpm run smoke:compose`) still starts | D |
| L2 | Every `FROM` in the Dockerfile is pinned by digest | A check in `pnpm run lint` (CI's "Shared service" job) that fails on an unpinned `FROM`, shown failing on a fixture | D |
| L3 | Public `/readyz` gives no reason | Integration test of the route | D |
| L4 | In fixture mode with storage settings, uploads go to the S3 store; without them, to the in-memory store | Unit tests of the config and the store selection | D |
| L5 | The smoke script prints only check names and results, masks every link, and each check can fail | Integration spec `shared/tests/integration/smoke-live.spec.ts`: it starts the app in the test process on a free port, in fixture mode with the in-memory store and the test database, creates a smoke user through the admin route, and runs the script as a child process. Asserts the output holds only check names and results. Then runs it against broken cases: a wrong token, an admin route that answers the user token, a missing persistence job, a playback link that ignores ranges, a tool list with an extra tool; each must fail its check | D |
| L6 | The smoke Proof Walk passes on the live service: `checks: full`, then after a restart with `persist_from` set to this version | The runs' logs in Release | R |
| L7 | The owner's phone check passes, with Claude connected straight to the Northflank address: the account, the key page, an image upload, the fixture video link | The owner, recorded in the Smoke Proof Walk Run's result (D-1) | R |
| L8 | Peak memory, free-plan fit and the observed spend are recorded, dated, with no identifier | In the closing report, from the logs run and the owner's reading | R |

## 7. Commands

| What | Command |
|---|---|
| Lint, types, unit, integration, build | In `shared/`: `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `pnpm run test:integration` (needs `TEST_DATABASE_URL`), `pnpm run build` |
| Compose smoke | In `shared/`: `pnpm run smoke:compose` |
| Deploy script tests | At the root: `npm test` (collects `tests/northflank-deploy.test.mjs`) |
| Smoke script tests | In `shared/`: `pnpm run test:integration` (holds `tests/integration/smoke-live.spec.ts`) |

## 8. Where things go

| Path | Holds |
|---|---|
| `.github/workflows/release.yml`, `.github/workflows/ci.yml` | The release workflow; CI gains `workflow_call` and its new concurrency |
| `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs` | The deploy script and its tests (root, Node built-ins only) |
| `shared/src/config.ts`, `shared/src/db/client.ts`, `shared/src/uploads/objects.ts` | TLS rule and pool options; storage in fixture mode |
| `shared/src/app.ts` | `/readyz` without a reason |
| `shared/Dockerfile`, `shared/scripts/lint.mjs` | Pinned images and their check |
| `shared/scripts/smoke-live.mjs`, `shared/tests/integration/smoke-live.spec.ts` | The smoke script and its test |
| `docs/DEPLOY.md` | The setup runbook |

## 9. Boundaries

| Always | Ask first (the Manager, which asks the owner where the decision rights say) | Never |
|---|---|---|
| Fake provider in CI and on the live service | A schema change | A paid OpenRouter call outside the owner's local test runs |
| Reference images by digest | A new runtime dependency | A secret, token, identifier, address or signed link in the repository, a log or CI output |
| Keep the Sites Worker and its boundary unchanged | A change to the auth model (D2) | Automatic database rollback |
| | | A Northflank action outside a `production` Environment run |

## 10. Out of scope

| What | Why |
|---|---|
| Job admission, `generate_video`, `list_video_models` (DRAFT-7) | Left the batch on 7 December 2026 |
| Real job completion, status and history (DRAFT-8), storage reclamation (DRAFT-9), real playback (DRAFT-10) | Back in the Work Request Pool |
| Access for anyone but the owner | Statement of Intent |
| Production default models | D10: the owner chooses them; fixture defaults for now |
| Narrowing the B2 key | The owner does it before real users |
| ChatGPT Sites (TASK-3) | Statement of Intent |
| An app rate limiter | Assumption 12 |
| TASK-13's and TASK-15's dependencies on TASK-10, 11, 12 | Removed: the pipeline and the deploy run on what exists |

## 11. Spec Size Re-check (F14)

By the Task Tests: one outcome per Task, inside one area of the code.

| Work Request | At Intake | From this spec | The Tasks |
|---|---|---|---|
| DRAFT-11 | 2 | **3** | 1. CI's `workflow_call` and concurrency. 2. `release.yml`: triggers, ref validation, modes, jobs, permissions, Environment. 3. The deploy script's `deploy` path (read calls, migration run, image change, resume, rollout, summary). 4. Its `rollback` path with the revision check. 5. Its `pause`, `restart` and `logs` modes |
| DRAFT-12 | 2 | **3** | 1. B2 storage in fixture mode. 2. The TLS rule and pool options. 3. Pinned base images and their lint check. 4. `/readyz` without a reason. 5. The smoke script and its integration spec. 6. The runbook |
| **Sum** | | **6** | Under the Batch Size Cap of 8. No Work Request has the Split Size Score. One Milestone each |

## 12. Risks

| Risk | What the spec does |
|---|---|
| The free service has 256 MB of memory; `sharp` and Node may not fit | The logs run records peak memory (L8); a plan change costs money, so it is the owner's call |
| The Northflank calls are first made live in Release | The read calls run first and stop the run before any change (P4, P9); the service stays paused until a migration has succeeded |
| The addon's certificate may need its own authority | `DATABASE_CA_CERT`, built into the pool options explicitly; the connection is verified either way |
| Northflank's API reports no "paused" field | The script resumes after every image change and treats 409 as already running; `pause` is checked from outside, by `/healthz` |
