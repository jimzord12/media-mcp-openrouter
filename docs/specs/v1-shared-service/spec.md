# Spec: Release Batch v1-shared-service

**Status:** Draft Spec, written by the Solutions Architect on 7 December 2026, corrected after Round 1 on 7 December 2026. Not approved.

**Approval:** pending. The approver is the owner (Feature Request path).

**Spec Approval Rounds:** Round 1 started on 7 December 2026, written by the Manager when it started the Round's Reviewer. Round 1 ended on findings: [spec-review-round-1.md](spec-review-round-1.md). Round 2 started on 7 December 2026, on the corrected Draft Spec. Round 2 ended on findings: [spec-review-round-2.md](spec-review-round-2.md). The Approval Round Limit is 3.

## 1. Where this comes from

| Source | What it gives | File |
|---|---|---|
| Statement of Intent | The outcome, user, success, constraints and scope, with the owner's yes; product option A (`generate_video` and `list_video_models` both live) | [statement-of-intent.md](statement-of-intent.md) |
| Chosen Option | Stack Choice A (Actions builds the image, Northflank runs that exact image), the Library Choices, the Northflank API calls | [chosen-option.md](chosen-option.md) |
| Assumptions Check | 17 assumptions, with the owner's answers of 7 December 2026 | [assumptions.md](assumptions.md) |
| V1 specification | The accepted decisions, cited below by number ("D6" is Decision 6) | [V1-SPEC.md](../../V1-SPEC.md) |
| Work Requests | DRAFT-7 (TASK-9), DRAFT-11 (TASK-13), DRAFT-12 (TASK-15) | `backlog/` |

**What changes against the Statement of Intent and the confirmed assumptions:**

| Was | This spec says | Why |
|---|---|---|
| Statement of Intent: "The job does not finish yet." | A **fake** job finishes 5 seconds after it is accepted. Real completion stays in DRAFT-8. | Assumption 2, option D: otherwise each user's one slot stays taken for good |
| Statement of Intent: "The deploy ran only after the owner's yes." | The owner decided that the Manager gives the deploy's yes, and asks the owner only for a deploy it judges dangerous (assumption 9). **This takes effect only when the Machinery change in [the Friction Report](../../machinery-friction-inbox/2026-12-07-factory-release-keeps-every-deploy-for-the-owner.md) lands**: the factory's Release says "No role deploys on an earlier yes". Until then the owner's Deploy Approval holds for every deploy | Assumption 9, and the Manager's note to Round 1 |
| Assumption 7: the live smoke test finds "a fake job accepted before the restart is completed after it" | **Narrowed, owner's answer of 7 December 2026 (option A).** The live check (smoke check 13) proves that a job from before the restart is still there and completed. Completion across a restart, and no second submission, are proven by integration tests A9 and A13, which stop and restart the service while a job is pending. Rejected, option B: keep the live check as written, which would pass or fail by chance, since no live restart can be made to fall inside a job's 5-second window | Round 1, R14 |

## 2. Objective

The shared service runs on Northflank in fixture mode. It is deployed through a gated pipeline, and it accepts generate-video jobs safely.

- **User:** the owner alone, through one test user, on Claude Android and Claude web.
- **Why now:** every later batch needs a live service and a working pipeline, and deploy problems should show up early.

## 3. Capability Map

The batch holds three capabilities. Each can be built and tested without the others; the arrows show what each needs at run time.

| Module id | Responsibility | Work Request | Depends on |
|---|---|---|---|
| `job-admission` | The video job table, atomic admission, idempotency, the key-revision lock, OpenRouter video submission, the fixture completer, and the `generate_video` and `list_video_models` tools | DRAFT-7 | What exists today: users, keys (TASK-6), catalog (TASK-7), uploads (TASK-8) |
| `release-pipeline` | The release workflow: checks, the image build, the migration job run, the deploy, the rollback, and the read-only check of the Northflank API | DRAFT-11 | The existing CI checks |
| `live-service` | Deployment hardening, B2 storage in fixture mode, the live smoke script, and the setup runbook | DRAFT-12 | `release-pipeline` runs its smoke script; the script covers `job-admission` |

Build order: `job-admission` and `release-pipeline` in either order; `live-service` last. The first deploy is not a Milestone's work: it is this batch's Release (section 5).

## 4. Behaviour

### 4.1 `job-admission` (DRAFT-7)

#### Video jobs

- A new table holds one row per accepted video job. Its columns include: the user, the client's request ID, the request fingerprint, **the provider that holds the job (`fake` or `openrouter`)**, the resolved model and settings, the claimed upload references, the key revision the job was submitted with, the provider job ID, the state, the reason of a failure, and timestamps (accepted, state changed).
- A unique constraint on (user, request ID). A request ID is scoped to its user: one user's request ID is invisible to another, as for the fixture jobs.
- **States**, stored as text with a CHECK constraint:

| State | Meaning | Holds a slot | Its uploads |
|---|---|---|---|
| `reserved` | Admitted; not yet sent to the provider | Yes | Claimed |
| `submitted` | The provider accepted it and returned a job ID | Yes | Claimed |
| `submission_unknown` | It may have reached the provider: the call timed out, its answer was lost, or the process stopped while the job was `reserved` | Yes, until reconciled (DRAFT-8); in fixture mode, until the completer completes it | Claimed, kept for DRAFT-8's reconciliation |
| `failed` | Known not to have reached the provider, or refused by it before acceptance | No | Released in the same transaction that sets the state |
| `completed` | Finished. In this batch only the fixture completer sets it | No | Released in the same transaction that sets the state |

"Released" means `UploadService.releaseConsumed`: the upload leaves the byte reservation, and the existing cleanup deletes its stored versions on its next pass (V1 D5).

#### The fingerprint

- SHA-256 over a canonical JSON of the **request as the user sent it**, not the resolved request, so that a change of the default model does not turn an identical retry into a conflict.
- Canonical form: keys sorted; `prompt` exactly as sent; `model` as sent, or absent; `duration` as a number; `resolution` and `aspect_ratio` trimmed and lower-cased; `generate_audio` absent counts as `false`; `first_frame` and `last_frame` as sent, or absent; `references` in the order sent (the order reaches the provider).

#### Admission (D6)

The order of the checks:

1. **Input shape** (the MCP tool's schema): types, lengths, the upload reference pattern. A malformed request is refused; nothing is recorded.
2. **Request ID lookup.** If this user already has a job under the request ID: the same fingerprint returns that job as it is now, marked `replayed: true`, with no catalog check and no submission; a different fingerprint is refused as a conflict. This comes before every later check, so a stored job can always be read back.
3. **Upload roles** (V1 D9): each reference must belong to the user and be unclaimed, and its role chosen on the upload page must match its slot (`first_frame`, `last_frame`, or a `references` entry with role `reference`). A reference used twice, in two slots or twice in `references`, is refused. Each refusal says which reference and why; nothing is recorded.
4. **Catalog validation** (`resolveVideoRequest`, D9 and D10) and **price-setting options** (`needs_choice`, below).
5. **A stored OpenRouter key.** None: refused, with the settings link, as the key tools do.

Then one PostgreSQL transaction:

6. Lock the user's row (`SELECT ... FOR UPDATE`), the row the key change locks (TASK-6).
7. Repeat the request ID lookup; the unique constraint settles a race between two identical first calls, which then converge on one job.
8. Count the slot-holding jobs of this user and of all users. At `MAX_CONCURRENT_PER_USER` (default 1) or `MAX_CONCURRENT_GLOBAL` (default 5): refused with a clear "at capacity" answer naming the limit; nothing recorded. The global count is serialized with a transaction-level advisory lock, so two users cannot both take the last slot.
9. Insert the job as `reserved`, with the provider and the current key revision, and claim its uploads (`UploadService.claim`, inside the transaction).

After the commit, outside the transaction:

10. Read the key and the claimed images (`readClaimed`). A failure here is known to happen before any provider request: the job becomes `failed` with its reason and its uploads are released.
11. Submit. Accepted: `submitted`, with the provider job ID. A definite refusal before acceptance: `failed`, with the refusal explained and the uploads released. A timeout or lost answer: `submission_unknown`.
12. **Never resubmit automatically** a job that may have reached the provider (D6). A retry with the same request ID returns the stored job.

**After a restart:** at startup the service marks every `reserved` job `submission_unknown`, because the process may have sent it before stopping. A late answer from an instance still shutting down may still move such a job to `submitted` or `failed`.

There is no queue, no daily quota and no app spending cap (D6, TASK-9 criterion 3).

#### The key-revision lock (TASK-6 hand-off)

- The production `HasActiveJobs` check (now `noActiveJobs`, which always says none) becomes a query over this user's slot-holding jobs.
- So a key change or removal is refused while the user has a `reserved`, `submitted` or `submission_unknown` job, and goes through once none is left.

#### OpenRouter video submission (decision record 0001)

- `shared/src/openrouter/client.ts` gains the submit call, with the client's existing protections: one fixed HTTPS base, no redirects, a timeout, no provider body in errors.
- Request fields come from OpenRouter's API documentation: model, prompt, duration, resolution, aspect ratio, `generate_audio`, `frame_images` for first and last frames, `input_references` for reference images (D9).
- The poll and download calls are DRAFT-8's.
- The fake client gains the same submit call. It returns a fake job ID, never calls `fetch`, and receives the same image bytes the real one would.

#### The fixture completer (assumption 2, option D)

- Started only when `MEDIA_PROVIDER=fake`; never otherwise. It stops at shutdown, before the database pool closes.
- Every 2 seconds it completes jobs whose provider is `fake`, whose state is `submitted` or `submission_unknown`, and which were accepted at least `FIXTURE_COMPLETE_AFTER_SECONDS` (default 5) ago. Completing a job and releasing its uploads is one transaction.
- It works from the database, so a completion due while no instance ran happens after the next start.
- It selects on the provider column, so if `MEDIA_PROVIDER` later becomes `openrouter`, no real job is ever completed by it. It lives outside the admission code, which is the same in both modes.
- DRAFT-8's poller replaces it.

#### `generate_video` tool

| Input | Notes |
|---|---|
| `request_id` | Required. The client's ID for this request, private to the user |
| `prompt` | Required |
| `model` | Optional. Absent: the default for the input mode (D10) |
| `duration`, `resolution`, `aspect_ratio`, `generate_audio` | Optional |
| `first_frame`, `last_frame` | Optional upload references (`mmup_...`) |
| `references` | Optional list of upload references |

| Outcome | Reply |
|---|---|
| Malformed input, wrong upload role, a reference used twice, or a model or setting the catalog does not confirm | A refusal saying what is wrong; for catalog refusals, the compatible models (D9, D10). Nothing recorded or submitted |
| **Duration or resolution missing** | `needs_choice`: the model's allowed durations and resolutions, an instruction to ask the user, and to send the confirmed request under a **new** request ID. Nothing recorded or submitted. The provider never chooses a price-setting option |
| Aspect ratio missing | Accepted; the reply says the provider chose it |
| `generate_audio: false` on a model that always includes audio | Accepted; the reply says a silent result is not guaranteed (TASK-7 review note) |
| Same request ID, same inputs | The stored job, its current state, `replayed: true` |
| Same request ID, different inputs | A conflict refusal |
| At capacity | A clear refusal naming the limit; nothing recorded |
| No stored key | A refusal with the settings link |
| Accepted | The request ID, state, model and settings, `replayed: false`, and that a retry with the same request ID shows the job's current state. A full status and history tool comes with DRAFT-8 |

The tool's description tells Claude to ask the user for duration and resolution rather than guess.

#### `list_video_models` tool

- Read-only; needs no OpenRouter key (the catalog is public).
- Lists each model in the catalog with its input modes, durations, resolutions, aspect ratios and audio support, and marks the default model of each input mode.
- Optional filter by input mode.
- In fixture mode it lists the fake catalog and its fixture defaults.

#### TASK-9's deferred health-review items

| Item | In this batch |
|---|---|
| 1. `db/errors.ts` with one `pgErrorCode` helper that walks `DrizzleQueryError.cause`, replacing the hand casts in `users/service.ts` and `logger.ts` | Yes: admission reads the unique-constraint violation of step 7 through it |
| 2. Services accept a transaction executor | Yes: the job service and `UploadService.claim` take the admission transaction |
| 3. Status enums stored as text with a CHECK | Yes: the job states above |
| 4. Refusals thrown as exposed `AppError` | Yes: every refusal above |

### 4.2 `release-pipeline` (DRAFT-11)

#### What starts a deploy (R3)

A deploy runs only from **`workflow_dispatch`** of `.github/workflows/release.yml`, started by the Release Engineer in Release's Deploy Step (or Rollback Step), with two inputs:

| Input | Rule |
|---|---|
| `version` | A version tag. Must match `^v[0-9]+\.[0-9]+\.[0-9]+$`, must exist, and its commit must be on `main` (`git merge-base --is-ancestor`). Otherwise the run stops before any job needs a secret |
| `mode` | `deploy` or `rollback` |

- No `push` trigger deploys. A records-only, Machinery, settings or revert push to `main` never builds or deploys; neither does a pull request.
- Inputs reach steps only through `env:`, never interpolated into a `run:` line.
- A third mode, `build`, may run from any branch: it runs the checks and the build only, uses no Environment and no secret, and never calls Northflank. It exists so that the GHCR package can be made public before the first deploy (see the runbook).

#### `mode: deploy`

```mermaid
flowchart LR
    Tag["Version tag on main"] --> Checks["CI checks on the tag"]
    Checks --> Build["Build, push to GHCR, take the digest"]
    Build --> Read["Read and print the current digest"]
    Read --> Migrate["Migration job on the new digest"]
    Migrate -->|SUCCESS| Patch["Point media-mcp at the new digest"]
    Patch -->|COMPLETED| Smoke["Live smoke script"]
    Migrate -->|other| Stop["Stop: service untouched"]
    Patch -->|FAILED or timeout| Fail["Fail the run"]
    Smoke -->|fail| Fail
```

1. **Checks** on the tagged commit: the CI jobs, reused through `workflow_call` (see "CI coexistence").
2. **Build** one image from `shared/Dockerfile`; push it to GHCR tagged with the version and the commit SHA; take its digest. Only this job has `packages: write`.
3. **Deploy job**, in the `production` GitHub Environment (only version tags on `main` may deploy; no required reviewer). Permissions: `contents: read`. The Northflank secrets are given to the deploy-script steps only.
4. The script `scripts/northflank-deploy.mjs` (Node's `fetch`):
   1. Refuses to start while a migration job run is still active.
   2. Reads and prints the digest the service runs now: the rollback target.
   3. Runs the migration job on the new digest with the command `node dist/db/migrate.js`; polls until `SUCCESS` or `FAILED`, for at most 10 minutes. Anything but `SUCCESS` stops the run; the service is not touched.
   4. Points the `media-mcp` service at the new digest; polls until the deployment is `COMPLETED`, for at most 10 minutes. `FAILED` or a timeout fails the run.
5. **Smoke**: `shared/scripts/smoke-live.mjs` with the smoke secrets only (section 4.3).
6. The run's summary lists: the version, the new and the previous digest, the migration job's applied-migration count (the schema state), and each smoke check's pass or fail.

#### `mode: rollback`

- The `version` is the version to go back to (the last live one).
- No checks, no build and **no migration**: the schema stays where the later migrations left it, and the older image must accept it (D13: migrations keep compatibility with the preceding version; no automatic database rollback).
- Resolves the GHCR image of that version tag to its digest, then steps 4.2 and 4.4 and the smoke script, as in `deploy`.
- Who runs it and when is Release's [Rollback](../../../jz-software-factory/phases/release.md#rollback) Step, by the rollback plan: on a failed deploy, a failing smoke check or an error in the log watch. The Bug Report and telling the owner follow that Step. The run's summary gives the schema state for the report.

#### CI coexistence (R4)

- `ci.yml` keeps its pull-request and push triggers and gains `workflow_call`.
- Its concurrency group becomes `ci-${{ github.workflow }}-${{ github.ref }}`, so a call from `release.yml` (whose workflow name differs) never shares a group with a CI run; and `cancel-in-progress` is true only for pull requests, so a run on `main` or a called run is never cancelled.
- `release.yml` has its own group `release` with `cancel-in-progress: false`: releases queue, never overlap, never cancel each other.

#### Northflank API check (R5)

- Before the deploy script relies on them, the `release-pipeline` Milestone checks the calls it uses against the live API, read-only: get the service (and its current image), get the job, list the job's runs.
- The script's `preflight` command makes those calls. The owner's Northflank token is loaded from an ignored file into that one process, never printed; the Manager runs it with the owner's go, as the B2 proof of TASK-14 was run.
- What is recorded: the response fields the script reads, with no identifier, in the Milestone's evidence; the script's mocked API in its tests follows them.
- The calls that change things (run the job, change the image) are first used in Release; they are tested against the mocked API built from the docs and the preflight.

#### Rules

- **Never** a paid OpenRouter call (D13): the live service runs with `MEDIA_PROVIDER=fake`, and the workflow holds no OpenRouter key.
- **Secrets** of the `production` Environment, entered by the owner: the Northflank API token, the project, service and job IDs, the service's public origin, the smoke user's MCP token. None is printed.

### 4.3 `live-service` (DRAFT-12)

#### B2 storage in fixture mode (R1)

- `loadConfig` builds the upload storage settings whenever the S3 variables are present, in either provider mode (today only with `MEDIA_PROVIDER=openrouter`).
- `createUploadObjectStore` uses the S3 store whenever storage settings exist, and the in-memory store only in fixture mode **without** them (local development and CI).
- So the live service, in fixture mode with the storage secret group attached, writes, reads and deletes uploads in private B2, as assumption 5, TASK-15's criterion 1 and V1 section 5 ask.

#### Deployment hardening

| Change | Detail |
|---|---|
| TLS-only database in production | In the shared base config, so both `loadConfig` and `loadMigrationConfig` (the service and the migration job) apply it. With `NODE_ENV=production`, startup refuses a `DATABASE_URL` whose `sslmode` is not `verify-full`. The local Compose stack opts out with `DATABASE_ALLOW_PLAINTEXT=true`, set only in `compose.yaml`; the runbook forbids it on Northflank |
| The addon's certificate | If the addon's certificate does not verify against the system's certificate authorities, an optional runtime secret `DATABASE_CA_CERT` (PEM) is passed to the database driver as its trusted authority. Which case holds is found at the first connection in Release; either way the connection is verified, never trusted blindly |
| Pinned base images | Every `FROM` in `shared/Dockerfile` names its image by digest |
| `/readyz` | Answers ready or not ready, with no reason in the public body; the reason goes to the log |

Not in scope: an app rate limiter (assumption 12).

#### The setup runbook, `docs/DEPLOY.md`

What the owner sets up once, and where. No identifier, address or secret goes into the repository; they live in `.local/DEPLOYMENT.md`.

| When | Step |
|---|---|
| Delivery, after `release-pipeline` merges | Create the Northflank API token on a team role limited to what the deploy needs (Northflank has no per-project token), for the preflight |
| Release, Pre-launch Checklist | Run `release.yml` with `mode: build` once; make the GHCR package public (GitHub makes a new package private) |
| Release, Pre-launch Checklist | Create the `media-mcp` service from the public image, with its port, health check (`/healthz`), readiness check (`/readyz`) and plan; and the migration job `media-mcp-migrate` on the same image |
| Release, Pre-launch Checklist | Link the PostgreSQL addon's `DATABASE_URL` (with `sslmode=verify-full`) to both; attach the storage secret group to the service only |
| Release, Pre-launch Checklist | Enter the runtime secrets through a private flow: `ADMIN_BEARER_TOKEN`; `OPENROUTER_KEY_ENCRYPTION_SECRET` (32 bytes, standard base64); `PLAYBACK_SIGNING_SECRET`. Set `MEDIA_PROVIDER=fake`, `PUBLIC_ORIGIN` (the service's HTTPS address). Never set `DATABASE_ALLOW_PLAINTEXT` |
| Release, Pre-launch Checklist | Create the GitHub `production` Environment (version tags only) and its secrets |
| Release, after the first deploy | Create the smoke user with the admin endpoints; store a dummy key for it through the settings page; enter its MCP token as an Environment secret. The first deploy's smoke run therefore runs checks 1 to 3 only, and the rest are run again once the user exists |

The smoke user's dummy key: in fixture mode the fake accepts any key of the form `sk-or-v1-` followed by 16 or more letters and digits. It is not a real key.

#### The live smoke script, `shared/scripts/smoke-live.mjs`

Run by the deploy job against the public HTTPS address, as the smoke user. It **prints only each check's name and pass or fail**: never a reply body, a URL or an assertion diff; every link it receives is masked (`::add-mask::`) before anything else happens (R15).

| # | Check |
|---|---|
| 1 | `/healthz` and `/readyz` answer OK over HTTPS |
| 2 | MCP handshake; the tool list includes `generate_video` and `list_video_models` |
| 3 | A missing or wrong `x-api-key` is refused |
| 4 | `get_account` returns the smoke user |
| 5 | The OpenRouter key status answers, and the settings link is returned |
| 6 | `create_upload_link`, then an upload of a synthetic PNG as first frame through the upload page; `inspect_upload` sees it (B2 write) |
| 7 | `mobile_fixture`'s playback link answers a byte-range request with 206 |
| 8 | `list_video_models` lists the fake catalog (proves fixture mode) |
| 9 | `generate_video` without duration returns `needs_choice`; the same incomplete request sent again returns `needs_choice` again, not a stored job (nothing was recorded) |
| 10 | `generate_video` with the upload as first frame, under a fresh request ID, is accepted (B2 read) |
| 11 | Right after check 10, a request under another fresh ID is refused as at capacity. If more than 4 seconds passed since check 10's acceptance, the check is inconclusive and runs again after the next completion, at most twice |
| 12 | A retry of check 10's request returns the same job with `replayed: true`; within 10 seconds it is `completed`; then a new request is accepted |
| 13 | **Persistence.** Each run ends by submitting a text-only job under the request ID `smoke-persist-<version>`, with fixed inputs. When the workflow names a previous version (the last version tag before this one on `main`), the run first retries `smoke-persist-<previous version>` with the same fixed inputs: it passes only with `replayed: true` and state `completed`. A missing job fails, because the retry would come back `replayed: false`. On the first Release no previous version exists, which the workflow knows from the tags, not from the database |

Not checked live: real job completion, real playback, the storage deletion done by the cleanup pass (the integration tests prove it), B2 version deletion (proved by hand in TASK-14), real-generation cost.

## 5. Where each criterion is proven (R5)

| Where | Who | What |
|---|---|---|
| Delivery: a Milestone's tests and review | The Milestone's Team lead and Engineers | Every criterion marked **D** below |
| Delivery: the preflight | The Manager, with the owner's go and token | P9 |
| Release: the smoke Proof Walk | The Release Engineer, by the deploy run and the owner's phone check | Every criterion marked **R** |
| Release Reporting | The Manager | The record of resources and cost (L8), written in a pull request that holds records only, after the Release |

The smoke Proof Walk of this batch's Release is: the deploy run's smoke script (checks 1 to 3 at once, all 13 after the smoke user exists), then a restart of the service through Northflank and a second smoke run (check 13 against this version's persistence job), then the owner's phone check.

## 6. Success criteria

"Integration" means Vitest against a real PostgreSQL 18; "unit" means Vitest without a database; `node --test` is the repository root's test runner.

### `job-admission`

| ID | Criterion | How it is tested | Where |
|---|---|---|---|
| A1 | The per-user and global limits hold under concurrency: parallel admissions over the limit admit exactly the limit | Integration: parallel calls on separate connections, per user and across users | D |
| A2 | Concurrent identical first calls converge on one job; a different input under one ID is refused; the fingerprint follows its canonical form (an omitted and an explicit `generate_audio: false` match; a changed default model does not turn a retry into a conflict) | Integration: parallel identical calls; changed prompt; the canonical-form cases | D |
| A3 | A timeout or lost answer leaves `submission_unknown` holding its slot; no retry or restart submits it again | Integration with a fake that times out, then drops its answer; a retry and a restart; the fake's submit count stays 1 | D |
| A4 | A definite refusal, or a failure before any provider request (key read, image read), sets `failed` with its reason and releases the uploads in the same transaction | Integration with a refusing fake, and with a failing image read | D |
| A5 | A key change is refused while the user has a slot-holding job, and a concurrent admission and key change serialize | Integration | D |
| A6 | The real client's submit sends the documented fields, refuses redirects, times out, and keeps the provider body out of its errors | Unit with a mocked `fetch` | D |
| A7 | Text, first and last frame, and reference requests reach the provider with the right fields and bytes; a role mismatch and a reference used twice are refused with nothing recorded | Integration with the fake recording what it received | D |
| A8 | Missing duration or resolution returns `needs_choice` with the model's options and records nothing; the provider never chooses either | Integration through the MCP tool | D |
| A9 | The fixture completer completes fake jobs after the delay, frees the slot and releases the uploads in one transaction, completes a job that came due while the service was stopped, never touches a job whose provider is `openrouter`, and never starts with `MEDIA_PROVIDER=openrouter` | Integration with a shortened delay and a stop and restart; a unit test of the startup wiring | D |
| A10 | `list_video_models` lists the catalog's models, options and defaults, and filters by input mode | Integration through the MCP tool, on the test catalog fixture | D |
| A11 | No app spending cap, daily quota or queue exists | Review of the admission code; no such setting in `config.ts` | D |
| A12 | One user cannot see, retry or conflict with another user's request ID | Integration: two users with the same request ID | D |
| A13 | A `reserved` job found at startup becomes `submission_unknown`; in fixture mode the completer then completes it | Integration: a job left `reserved` by stopping the service between commit and submit; restart | D |
| A14 | A stored job is returned on retry even after its model leaves the catalog | Integration: retry after the test catalog drops the model | D |

### `release-pipeline`

| ID | Criterion | How it is tested | Where |
|---|---|---|---|
| P1 | No push or pull request deploys: only `workflow_dispatch` with a valid version tag on `main` reaches the deploy job | The workflow's triggers; `node --test` of the input validation (bad pattern, unknown tag, tag not on `main`); the first pull request's run shows no build or deploy | D |
| P2 | The image is built only after every check passes on the tagged commit, and deployed by its digest | The workflow's `needs:`; the deploy run's log | D, R |
| P3 | A migration run that does not end in `SUCCESS` stops the release before the service changes; a run still active blocks a new release | `node --test` with a mocked API returning `FAILED`, a timeout, and an active run: no service update call is made | D |
| P4 | A rollout that ends `FAILED` or times out fails the run; the previous digest is read and printed before the service changes | `node --test` with a mocked API; the call order is asserted | D |
| P5 | Releases never overlap or cancel each other, and a release's called checks never share a concurrency group with a CI run | The workflow files' `concurrency` settings | D |
| P6 | Least privilege: `contents: read`; `packages: write` in the build job only; the Northflank token only in the deploy-script steps; only version tags may use the `production` Environment | The workflow file; the Environment's rule | D |
| P7 | No step can make a paid OpenRouter call | The workflow holds no OpenRouter key; smoke check 8 shows fixture mode live | D, R |
| P8 | `mode: rollback` deploys the earlier version's image by digest, without checks, build or migration, then runs the smoke script | `node --test` of the rollback path with a mocked API | D |
| P9 | The read-only Northflank calls the script uses answer as the script expects | The preflight against the live API; the fields recorded in the Milestone's evidence | D |
| P10 | Inputs reach steps only through `env:`; an invalid `version` stops the run before any secret is used | The workflow file; `node --test` of the validation | D |

### `live-service`

| ID | Criterion | How it is tested | Where |
|---|---|---|---|
| L1 | Production startup, of the service and of the migration entry point, refuses a `DATABASE_URL` without `sslmode=verify-full`, unless `DATABASE_ALLOW_PLAINTEXT=true`; `DATABASE_CA_CERT` reaches the driver when set | Unit tests of both config loaders; the Compose smoke test (`pnpm run smoke:compose`) still starts | D |
| L2 | Every `FROM` in the Dockerfile is pinned by digest | A check in CI that fails on an unpinned `FROM` | D |
| L3 | Public `/readyz` gives no reason | Integration test of the route | D |
| L4 | In fixture mode with storage settings, uploads go to the S3 store; without them, to the in-memory store | Unit tests of the config and the store selection | D |
| L5 | The smoke script prints no reply body, URL or diff, and masks every link | `node --test` of the script against a local service: its output holds only check names and results | D |
| L6 | The smoke script, all 13 checks, passes against the live service, and again after a restart | The deploy run's logs in Release | R |
| L7 | The owner's phone check passes, with Claude connected straight to the Northflank address: the account, the key page, an image upload, the fixture video link, a generate request with the duration question, and a retry | The owner, recorded in Release's smoke Proof Walk result | R |
| L8 | Resource use (memory especially), free-plan fit and the observed spend are recorded, dated, with no identifier | A records-only pull request after the Release, updating `docs/NORTHFLANK-AND-B2.md` | R |

## 7. Commands

| What | Command (in `shared/` unless stated) |
|---|---|
| Lint | `pnpm run lint` |
| Types | `pnpm run typecheck` |
| Unit tests | `pnpm test` |
| Integration tests | `pnpm run test:integration` (needs `TEST_DATABASE_URL`) |
| Build | `pnpm run build` |
| Compose smoke | `pnpm run smoke:compose` |
| Deploy script tests | `node --test tests/northflank-deploy.test.mjs` (repository root) |
| Smoke script tests | `node --test tests/smoke-live.test.mjs` |
| Preflight | `node --env-file=<ignored file> scripts/northflank-deploy.mjs preflight` (repository root; the owner's token) |

## 8. Where things go

| Path | Holds |
|---|---|
| `shared/src/videos/` | The job service, admission, the fixture completer, the two tools |
| `shared/src/openrouter/client.ts`, `fake.ts` | The submit call, real and fake |
| `shared/src/db/schema.ts`, `shared/migrations/`, `shared/src/db/errors.ts` | The job table and its migration; the error helper |
| `shared/src/config.ts`, `shared/src/uploads/objects.ts` | TLS rule, storage in fixture mode |
| `.github/workflows/release.yml`, `.github/workflows/ci.yml` | The release workflow; CI gains `workflow_call` and its new concurrency |
| `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs` | The deploy script and its tests |
| `shared/scripts/smoke-live.mjs`, `shared/tests/smoke-live.test.mjs` | The smoke script and its tests |
| `docs/DEPLOY.md` | The setup runbook |

## 9. Boundaries

| Always | Ask first (the Manager, which asks the owner where the decision rights say) | Never |
|---|---|---|
| Fake provider in CI and on the live service | A schema change beyond the job table | A paid OpenRouter call outside the owner's local test runs |
| Lock the user's row in admission and in key changes | A new runtime dependency | A secret, token, identifier, address or signed link in the repository, a log or CI output |
| Reference images by digest | A change to the auth model (D2) | Resubmit a job that may have reached the provider |
| Keep the Sites Worker and its boundary unchanged | Any use of the owner's Northflank token | Automatic database rollback |

## 10. Out of scope

| What | Why |
|---|---|
| Real job completion, status and history (DRAFT-8), storage reclamation (DRAFT-9), real playback (DRAFT-10) | Back in the Work Request Pool |
| Access for anyone but the owner | Statement of Intent |
| Production default models | D10: the owner chooses them; fixture defaults for now |
| Narrowing the B2 key | The owner does it before real users |
| ChatGPT Sites (TASK-3) | Statement of Intent |
| An app rate limiter | Assumption 12 |
| TASK-13's and TASK-15's dependencies on TASK-10, 11, 12 | Removed: the pipeline and the deploy run on what exists |

## 11. Spec Size Re-check

| Work Request | At Intake | From this spec | Why |
|---|---|---|---|
| DRAFT-7 | 4 | 4 | Two Milestones: the job table, admission, idempotency, the key lock, the submit call, restart handling and the fixture completer; then the two tools |
| DRAFT-11 | 2 | 2 | Three Tasks: the release workflow with the CI changes; the deploy script with its tests and rollback; the preflight |
| DRAFT-12 | 2 | 2 | Three Tasks: the hardening (TLS, pinned images, `/readyz`); B2 storage in fixture mode; the smoke script with its tests and the runbook. The first deploy is Release's work, not a Task |
| **Sum** | 8 | **8** | At the Batch Size Cap of 8. No Work Request has the Split Size Score |

## 12. Risks

| Risk | What the spec does |
|---|---|
| The free service has 256 MB of memory; `sharp` and Node may not fit | Release records memory use (L8); a plan change costs money, so it is the owner's call |
| The calls that change things on Northflank are first used in Release | The preflight checks the read-only ones in Delivery; the rollback plan covers a failed first deploy |
| The addon's certificate may need its own authority | `DATABASE_CA_CERT`; the connection is verified either way |
