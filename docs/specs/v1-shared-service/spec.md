# Spec: Release Batch v1-shared-service

**Status:** Draft Spec, written by the Solutions Architect on 7 December 2026. Not approved.

**Approval:** pending. The approver is the owner (Feature Request path).

**Spec Approval Rounds:** Round 1 started on 7 December 2026, written by the Manager when it started the Round's Reviewer. Round 1 ended on findings: [spec-review-round-1.md](spec-review-round-1.md). The Approval Round Limit is 3.

## 1. Where this comes from

| Source | What it gives | File |
|---|---|---|
| Statement of Intent | The outcome, user, success, constraints and scope, with the owner's yes; product option A (`generate_video` and `list_video_models` both live) | [statement-of-intent.md](statement-of-intent.md) |
| Chosen Option | Stack Choice A (Actions builds the image, Northflank runs that exact image), the Library Choices, the Northflank API calls | [chosen-option.md](chosen-option.md) |
| Assumptions Check | 17 assumptions, with the owner's answers of 7 December 2026 | [assumptions.md](assumptions.md) |
| V1 specification | The accepted decisions, cited below by number ("D6" is Decision 6) | [V1-SPEC.md](../../V1-SPEC.md) |
| Work Requests | DRAFT-7 (TASK-9), DRAFT-11 (TASK-13), DRAFT-12 (TASK-15) | `backlog/` |

**Two lines of the Statement of Intent change**, by the owner's answers to the Assumptions Check:

| Statement of Intent said | This spec says | Why |
|---|---|---|
| "The job does not finish yet." | A **fake** job finishes 5 seconds after it is accepted. Real completion stays in DRAFT-8. | Assumption 2, option D: otherwise each user's one slot stays taken for good |
| "The deploy ran only after the owner's yes." | The deploy runs after the **Manager's** yes (its merge into `main`). The Manager asks the owner first only when it judges a deploy dangerous. | Assumption 9 |

## 2. Objective

The shared service runs on Northflank in fixture mode. It is deployed through a gated pipeline, and it accepts generate-video jobs safely.

- **User:** the owner alone, through one test user, on Claude Android and Claude web.
- **Why now:** every later batch needs a live service and a working pipeline, and deploy problems should show up early.

## 3. Capability Map

The batch holds three capabilities. Each one can be built and tested without the others; the arrows show what each needs at run time.

| Module id | Responsibility | Work Request | Depends on |
|---|---|---|---|
| `job-admission` | The video job table, atomic admission, idempotency, the key-revision lock, OpenRouter video submission, the fixture completer, and the `generate_video` and `list_video_models` tools | DRAFT-7 | What exists today: users, keys (TASK-6), catalog (TASK-7), uploads (TASK-8) |
| `release-pipeline` | Build the image from the tested commit, push it to GHCR, run the migration job on it, deploy it, run the smoke tests | DRAFT-11 | The existing CI checks |
| `live-service` | The Northflank setup, deployment hardening, the smoke test script, the first deploy and its record | DRAFT-12 | `release-pipeline`; its smoke tests cover `job-admission` |

Build order: `job-admission` and `release-pipeline` in either order; `live-service` last.

## 4. Behaviour

### 4.1 `job-admission` (DRAFT-7)

#### Video jobs

- A new table holds one row per accepted video job. Its columns include: the user, the client's request ID, the request fingerprint, the resolved model and settings, the claimed upload references, the key revision the job was submitted with, the provider job ID, the state, and timestamps.
- **States**, stored as text with a CHECK constraint (the TASK-9 health-review note):

| State | Meaning | Holds a slot |
|---|---|---|
| `reserved` | Admitted; not yet sent to the provider | Yes |
| `submitted` | The provider accepted it and returned a job ID | Yes |
| `submission_unknown` | The submission timed out or its answer was lost; the provider may have accepted it | Yes, until reconciled (DRAFT-8) |
| `failed` | The provider refused it before accepting it | No |
| `completed` | Finished. In this batch only the fixture completer sets it | No |

- The request ID is scoped to its user: one user's request ID is invisible to another (the same rule as the fixture jobs).
- The fingerprint covers every input that reaches the provider: prompt, model, settings, upload references.

#### Admission (D6)

One PostgreSQL transaction does all of this, so that concurrent calls cannot oversubscribe:

1. Lock the user's row (`SELECT ... FOR UPDATE`), the same row the key change locks (TASK-6).
2. If a job with this user and request ID exists: the same fingerprint returns that job unchanged; a different fingerprint is refused as a conflict. Nothing new is reserved either way.
3. Refuse when the user has no stored OpenRouter key; the reply gives the settings link, as the key tools do.
4. Count the slot-holding jobs of this user and of all users. At `MAX_CONCURRENT_PER_USER` (default 1) or `MAX_CONCURRENT_GLOBAL` (default 5), refuse with a clear "at capacity" answer. The global count is serialized, for example with a transaction-level advisory lock, so two users cannot both take the last slot.
5. Insert the job as `reserved` with the current key revision, and claim its uploads in the same transaction (`UploadService.claim`).

After the commit, outside the transaction:

6. Read the claimed images (`readClaimed`) and submit to the provider.
7. Accepted: record the provider job ID, state `submitted`. A definite refusal before acceptance: state `failed`, slot freed, the refusal explained. A timeout or lost answer: state `submission_unknown`, slot held.
8. **Never resubmit automatically** a job the provider may have accepted (D6). A retry with the same request ID returns the stored job; it does not submit again.

There is no queue, no daily quota and no app spending cap (D6, TASK-9 criterion 3).

#### The key-revision lock (TASK-6 hand-off)

- The production `HasActiveJobs` check (now `noActiveJobs`, which always says none) becomes a query over this user's slot-holding jobs.
- So a key change or removal is refused while the user has a `reserved`, `submitted` or `submission_unknown` job. It goes through once the job is `completed` or `failed`.

#### OpenRouter video submission (decision record 0001)

- `shared/src/openrouter/client.ts` gains the submit call, with the client's existing protections: one fixed HTTPS base, no redirects, a timeout, no provider body in errors.
- Request fields are taken from OpenRouter's API documentation: model, prompt, duration, resolution, aspect ratio, `generate_audio`, `frame_images` for first and last frames, `input_references` for reference images (D9).
- The poll and download calls are DRAFT-8's.
- The fake client gains the same submit call. It returns a fake job ID, never calls `fetch`, and receives the same image bytes the real one would.

#### The fixture completer (assumption 2, option D)

- Runs only when `MEDIA_PROVIDER=fake`; it is never started otherwise.
- Every 2 seconds it marks `submitted` fake jobs older than `FIXTURE_COMPLETE_AFTER_SECONDS` (default 5) as `completed`, and releases their consumed uploads (`releaseConsumed`), which deletes them from storage.
- It works from the job's timestamp in the database, so a restart does not lose a completion.
- It lives outside the admission code. The admission code is the same in both modes.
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
| Invalid request, or a model or setting the catalog does not confirm | The refusal from `resolveVideoRequest`: what is wrong and the compatible models (D9, D10). Nothing is recorded or submitted |
| **Duration or resolution missing** | `needs_choice`: the model's allowed durations and resolutions, an instruction to ask the user, and to send the confirmed request under a **new** request ID. Nothing is recorded or submitted. The provider never chooses a price-setting option |
| Aspect ratio missing | Accepted; the reply says the provider chose it |
| `generate_audio: false` on a model that always includes audio | Accepted; the reply says a silent result is not guaranteed (TASK-7 review note) |
| Retry with the same request ID and the same inputs | The stored job, with its current state |
| Same request ID, different inputs | A conflict refusal |
| At capacity | A clear refusal naming the limit; nothing recorded |
| Accepted | The request ID, state, model and settings, and that the status of jobs is not yet viewable (DRAFT-9 adds history) |

The tool's description tells Claude to ask the user for duration and resolution rather than guess.

#### `list_video_models` tool

- Read-only; needs no OpenRouter key (the catalog is public).
- Lists each model in the catalog with its input modes, durations, resolutions, aspect ratios and audio support, and marks the default model of each input mode.
- Optional filter by input mode.
- In fixture mode it lists the fake catalog and its fixture defaults.

### 4.2 `release-pipeline` (DRAFT-11)

```mermaid
flowchart LR
    Push["Push to main"] --> Checks["CI checks"]
    Checks --> Build["Build image, push to GHCR by digest"]
    Build --> Migrate["Northflank migration job on that digest"]
    Migrate -->|SUCCESS| Deploy["Point media-mcp at that digest"]
    Deploy -->|COMPLETED| Smoke["Live smoke tests"]
    Migrate -->|FAILED| Stop["Stop: nothing promoted"]
    Smoke -->|fail| Report["Fail the run, print the previous digest"]
```

- **Trigger:** a push to `main`, which is the Manager's merge of a Batch Branch. Also `workflow_dispatch` from `main`, with an optional `image_digest` input to redeploy an earlier image (the rollback path).
- **Checks first:** the existing CI jobs run on the same commit (reused through `workflow_call`); the build starts only when all pass. The populated-migration check already exists and stays as it is (assumption 10).
- **Build:** one image from `shared/Dockerfile`, pushed to GHCR as a public package of this repository, tagged with the commit SHA and referenced afterwards **only by digest**. Only the build job gets `packages: write`.
- **Deploy job:** uses the `production` GitHub Environment (only `main` may deploy, no required reviewer). Read-only `contents` permission. A `concurrency` group that queues and never cancels a release in progress.
- **The script** `scripts/northflank-deploy.mjs`, with Node's `fetch`:
  1. Start a run of the migration job with the image digest and the command `node dist/db/migrate.js`. Poll until `SUCCESS` or `FAILED`, with a time limit. Anything but `SUCCESS` stops the release; the service is not touched.
  2. Point the `media-mcp` service at the same digest. Poll until the deployment is `COMPLETED`, with a time limit; `FAILED` or a timeout fails the run.
  3. Print the previous digest, so a rollback can redeploy it.
- **Secrets** of the `production` Environment, entered by the owner: the Northflank API token, the project, service and job IDs, the service's public origin, the smoke user's MCP token. None is printed; the workflow masks them.
- **Never** a paid OpenRouter call (D13).
- **No automatic database rollback** (D13). A rollback redeploys the previous image; the schema stays where the migrations left it, which the previous image must accept (D13: compatible with the preceding version).

### 4.3 `live-service` (DRAFT-12)

#### Deployment hardening (assumption 11; TASK-14 notes)

| Change | Detail |
|---|---|
| TLS-only database in production | With `NODE_ENV=production`, startup refuses a `DATABASE_URL` that does not require TLS. The local Compose stack opts out with an explicit setting that only `compose.yaml` sets |
| Pinned base images | Every `FROM` in `shared/Dockerfile` names its image by digest |
| `/readyz` | Answers ready or not ready, with no reason in the public body; the reason goes to the log |

Not in scope: an app rate limiter (assumption 12).

#### Northflank setup

- A runbook, `docs/DEPLOY.md`, says what the owner sets up once and where:
  - the `media-mcp` service from an external image, its port, health check (`/healthz`) and readiness check (`/readyz`), its plan;
  - the migration job `media-mcp-migrate` on the same image;
  - the PostgreSQL addon's TLS `DATABASE_URL` linked to both;
  - the storage secret group attached to the service only;
  - the runtime secrets `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_KEY`, `PLAYBACK_SIGNING_SECRET`, entered through a private flow;
  - `MEDIA_PROVIDER=fake` and `PUBLIC_ORIGIN` set to the service's HTTPS address;
  - the Northflank API token on a team role limited to what the deploy needs (Northflank has no per-project token);
  - the GitHub `production` Environment and its secrets;
  - the smoke user, created with the admin endpoints.
- No identifier, address or secret goes into the repository; they live in `.local/DEPLOYMENT.md`.

#### Smoke tests (assumptions 3 to 8)

A script, `shared/scripts/smoke-live.mjs`, run by the deploy job against the public HTTPS address as the smoke user:

| # | Check |
|---|---|
| 1 | `/healthz` and `/readyz` answer OK over HTTPS |
| 2 | MCP handshake; the tool list includes `generate_video` and `list_video_models` |
| 3 | A missing or wrong `x-api-key` is refused |
| 4 | `get_account` returns the smoke user |
| 5 | The OpenRouter key status and the settings link answer |
| 6 | `create_upload_link`, then an upload of a synthetic PNG as first frame through the upload page; `inspect_upload` sees it (storage write) |
| 7 | `mobile_fixture`'s playback link answers a byte-range request with 206 |
| 8 | `list_video_models` lists the fake catalog |
| 9 | `generate_video` without duration returns `needs_choice` and records nothing |
| 10 | `generate_video` with the upload as first frame is accepted (storage read). A retry with the same request ID returns the same job |
| 11 | A second request with a new ID within 5 seconds is refused as at capacity |
| 12 | After the fixture completer runs, the job is `completed`, the upload is gone (storage delete), and a new request is accepted |
| 13 | The job made by the previous deploy's smoke run is still there, `completed` (the deploy restarted the service). Skipped, and said so, on the first deploy |

The smoke user needs a stored OpenRouter key for check 10. In fixture mode the fake accepts any key of the form `sk-or-v1-` followed by 16 or more letters and digits, so the owner stores such a dummy key once through the settings page. It is not a real key.

Not checked live: real job completion, real playback, storage reclamation, B2 version deletion (proved by hand in TASK-14), real-generation cost (assumption 8).

#### The first deploy and its record

- The first deploy goes through the pipeline, with the smoke tests passing.
- The owner then checks from the phone, through Claude connected straight to the Northflank address (no tunnel): the account, the OpenRouter key page, an image upload, the fixture video link, a generate-video request with the duration question, and a retry.
- Recorded in `docs/NORTHFLANK-AND-B2.md`, dated: the resource use seen, the free-plan fit, and the observed spend. The address goes in `.local/DEPLOYMENT.md` only. The owner records the real monthly cost (TASK-14's billing decision).

## 5. Success criteria

Each criterion names how it is tested. "Integration" means Vitest against a real PostgreSQL 18; "unit" means Vitest without a database; "live" means the smoke script or the owner on the deployed service.

### `job-admission`

| ID | Criterion | How it is tested |
|---|---|---|
| A1 | The per-user and global limits hold under concurrency: N parallel admissions over the limit admit exactly the limit | Integration: parallel calls on separate connections, per-user and across users |
| A2 | Concurrent duplicate calls with the same request ID and inputs converge on one job; different inputs under one ID are refused | Integration: parallel identical calls; a second call with a changed prompt |
| A3 | A lost answer or timeout leaves `submission_unknown` holding its slot, and no retry or restart submits it again | Integration with a fake that times out, then drops its answer; a retry and a service restart; the fake's submit count stays 1 |
| A4 | A definite provider refusal frees the slot and explains the refusal | Integration with a fake that refuses |
| A5 | A key change is refused while the user has a slot-holding job, and a concurrent admission and key change serialize | Integration: key change during a reserved job; parallel admission and key change |
| A6 | The real client's submit sends the documented fields, refuses redirects, times out, and keeps the provider body out of its errors | Unit with a mocked `fetch` |
| A7 | Text, first and last frame, and reference requests reach the provider with the right fields and the uploaded bytes | Integration with the fake recording what it received |
| A8 | Missing duration or resolution returns `needs_choice` with the model's options and records nothing; the provider never chooses either | Integration through the MCP tool |
| A9 | The fixture completer completes fake jobs after 5 seconds, frees the slot, releases the uploads, survives a restart, and never runs with `MEDIA_PROVIDER=openrouter` | Integration with a shortened delay; a unit test of the startup wiring |
| A10 | `list_video_models` lists the catalog's models, options and defaults, and filters by input mode | Integration through the MCP tool, on the test catalog fixture |
| A11 | No app spending cap, daily quota or queue exists | Review of the admission code; no such setting in `config.ts` |
| A12 | One user cannot see, retry or conflict with another user's request ID | Integration: two users with the same request ID |

### `release-pipeline`

| ID | Criterion | How it is tested |
|---|---|---|
| P1 | A pull request runs the checks and never builds or deploys | The workflow's triggers and `if:` conditions; the first pull request's run shows no build or deploy job |
| P2 | The image is built only after every check passes on that commit, and is deployed by its digest | The workflow's `needs:`; the run log shows the digest passed from build to deploy |
| P3 | A migration job run that does not end in `SUCCESS` stops the release before the service changes | `node --test` of the deploy script with a mocked Northflank API returning `FAILED`, and a timeout: no service update call is made |
| P4 | A rollout that ends `FAILED`, or times out, fails the run and prints the previous digest | `node --test` with a mocked API |
| P5 | Two releases never overlap | The workflow's `concurrency` group with `cancel-in-progress: false` |
| P6 | Only `main` can deploy; permissions are the minimum (`contents: read`; `packages: write` in the build job only) | The workflow file; the `production` Environment's branch rule |
| P7 | No step can make a paid OpenRouter call | The deployed service runs with `MEDIA_PROVIDER=fake`; the workflow holds no OpenRouter key |
| P8 | A redeploy of an earlier digest works through `workflow_dispatch` | `node --test` of the script's digest input; one real redeploy after the first deploy |

### `live-service`

| ID | Criterion | How it is tested |
|---|---|---|
| L1 | Production startup refuses a `DATABASE_URL` without TLS; the Compose stack still starts | Unit test of the config; the Compose smoke test (`pnpm run smoke:compose`) |
| L2 | Every `FROM` in the Dockerfile is pinned by digest | A lint check in CI that fails on an unpinned `FROM` |
| L3 | Public `/readyz` gives no reason | Integration test of the route |
| L4 | The smoke script passes against the live service after the first deploy | Live: the deploy job's run log |
| L5 | The owner's phone check passes, with Claude connected straight to the Northflank address | Live: the owner, recorded in the Milestone's evidence |
| L6 | Resource use, free-plan fit and observed spend are recorded; no identifier or secret is in the repository | The dated entry in `docs/NORTHFLANK-AND-B2.md`; the publishing read before push |
| L7 | A repeat deploy passes smoke check 13 (data survives the restart) | Live: the second deploy's run log |

## 6. Commands

| What | Command (in `shared/` unless stated) |
|---|---|
| Lint | `pnpm run lint` |
| Types | `pnpm run typecheck` |
| Unit tests | `pnpm test` |
| Integration tests | `pnpm run test:integration` (needs `TEST_DATABASE_URL`) |
| Build | `pnpm run build` |
| Compose smoke | `pnpm run smoke:compose` |
| Deploy script tests | `node --test tests/northflank-deploy.test.mjs` (repository root) |
| Live smoke | `node scripts/smoke-live.mjs` (the deploy job runs it, with its secrets) |

## 7. Where things go

| Path | Holds |
|---|---|
| `shared/src/videos/` | The job service, admission, the fixture completer, the two tools |
| `shared/src/openrouter/client.ts`, `fake.ts` | The submit call, real and fake |
| `shared/src/db/schema.ts`, `shared/migrations/` | The job table and its migration |
| `.github/workflows/release.yml` | The release pipeline; `ci.yml` gains `workflow_call` |
| `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs` | The deploy script and its tests |
| `shared/scripts/smoke-live.mjs` | The live smoke tests |
| `docs/DEPLOY.md` | The Northflank and GitHub setup runbook |

## 8. Boundaries

| Always | Ask first (the Manager, which asks the owner where the decision rights say) | Never |
|---|---|---|
| Fake provider in CI and on the live service | A schema change beyond the job table | A paid OpenRouter call outside the owner's local test runs |
| Lock the user's row in admission and in key changes | A new runtime dependency | A secret, token, identifier or address in the repository, a log or CI output |
| Reference images by digest | A change to the auth model (D2) | Resubmit a job the provider may have accepted |
| Keep the Sites Worker and its boundary unchanged | A deploy the Manager judges dangerous goes to the owner | Automatic database rollback |

## 9. Out of scope

| What | Why |
|---|---|
| Real job completion, status and history, storage reclamation, real playback | DRAFT-8, 9, 10, back in the Work Request Pool |
| Access for anyone but the owner | Statement of Intent |
| Production default models | D10: the owner chooses them; fixture defaults for now |
| Narrowing the B2 key | The owner does it before real users |
| ChatGPT Sites (TASK-3) | Statement of Intent |
| An app rate limiter | Assumption 12 |
| TASK-13's and TASK-15's dependencies on TASK-10, 11, 12 | Removed: the pipeline and the deploy run on what exists |

## 10. Spec Size Re-check

| Work Request | Size Score at Intake | From this spec | Why |
|---|---|---|---|
| DRAFT-7 | 4 | 4 | Two Milestones: the job table, admission, idempotency, the key lock, the submit call and the fixture completer; then the two tools |
| DRAFT-11 | 2 | 2 | Three Tasks: the release workflow, the deploy script with its tests, the GHCR build |
| DRAFT-12 | 2 | 2 | Three Tasks: the hardening, the smoke script with the runbook, the first deploy and its record |
| **Sum** | 8 | **8** | At the Batch Size Cap of 8. No Work Request has the Split Size Score |

## 11. Risks and open questions

| Risk | What the spec does |
|---|---|
| The free service has 256 MB of memory; `sharp` and Node may not fit | The first deploy records memory use (L6); a plan change is the owner's call, since it costs money |
| The Northflank API calls were read from the docs, not yet tried | The `live-service` work checks each against the live API before the first deploy |
| A public GHCR image is expected to need no registry credentials on Northflank | Checked at the first deploy; a private image would need saved credentials, entered by the owner |

No open question needs the owner before approval.
