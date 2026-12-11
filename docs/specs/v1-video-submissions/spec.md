# Spec: Release Batch v1-video-submissions

**Status:** Draft Spec. Written by the Solutions Architect on 11 December 2026.

**Approval:** not yet given. The approver is the owner (Feature Request path, the strictest in the batch), and under the owner's experiment the Manager gives the yes on the owner's behalf ([decision 4](manager-decisions.md)).

**Spec Approval Rounds:** none yet.

## 1. Where this comes from

| Source | What it gives | File |
|---|---|---|
| Planning Intake | Each Work Request's kind, source, Size Score and the Owner-approved Spec it carries out; the Feature Request path | [planning-intake.md](planning-intake.md) |
| Statement of Intent | The outcome, user, success, constraints and scope, with the Intent Confirmation yes and Product Option Choice A | [statement-of-intent.md](statement-of-intent.md) |
| Chosen Option | No open Stack Choice; the Library Choices with their reasons | [chosen-option.md](chosen-option.md) |
| Assumptions Check | 15 assumptions, all confirmed, and decisions 10 to 12 | [assumptions.md](assumptions.md) |
| V1 specification | Decisions 4, 6, 9, 10 and 13, section 5 slices 3 and 4, cited below as "D6" for Decision 6 | [V1-SPEC.md](../../V1-SPEC.md) |
| Work Requests | DRAFT-15 (Bug Report); DRAFT-7 (Feature Request), whose description and notes are TASK-9's | `backlog/` |
| v1-shared-service | What left with DRAFT-7 and returns with it: assumptions 2, 3, 5 (the B2 read) and 7 (the job half) | [its spec, section 1](../v1-shared-service/spec.md#1-where-this-comes-from) |
| The Manager's decisions | Every answer given on the owner's behalf (experiment) | [manager-decisions.md](manager-decisions.md) |

Every answer the Manager gave in this batch is **decided by the Manager on the owner's behalf (experiment)**, and the owner approved that package in the Manager's session on 11 December 2026 ([the log](manager-decisions.md#the-owners-own-approval)).

**Against `main` after `v1.0.1`.** `v1.0.1` (batch `v1-deploy-fix`) changes `scripts/northflank-deploy.mjs` and `docs/NORTHFLANK-AND-B2.md`. Neither part of this spec depends on those changes: DRAFT-15's part changes the prune script, `release.yml`'s comments and `docs/DEPLOY.md`'s image steps, which `v1.0.1` leaves as they were. The one fact this spec takes from `v1.0.1` is in section 4.1.

**What returns from v1-shared-service, and how:**

| Was (v1-shared-service) | This spec says |
|---|---|
| Assumption 2: the fixture completer frees the slot 5 seconds after acceptance | Section 4.2, "The fixture completer" |
| Assumption 3: live checks of retry and capacity | Section 4.3, smoke checks 12 to 17 |
| Assumption 5: B2 read proven live through the service | `generate_video` reads each image back from storage before the submit; smoke check 15 does it live |
| Assumption 7, job half: completion across a restart proven by integration tests | Success criterion V14 |

## 2. Objective

- **DRAFT-15:** the image the owner sets the Northflank service and migration job up from is still in GHCR when the deploy runs, however many records-only commits the Release pushes before it.
- **DRAFT-7:** the shared service accepts generate-video jobs safely, in fixture mode on the live service. A request is reserved atomically against the limits before anything reaches a provider, a retry never makes a second job, and a key change waits for the jobs that need the key. `generate_video` and `list_video_models` go live.

**User:** the owner, through one test user, on Claude Android and Claude web. **Why now:** DRAFT-7 is the base of DRAFT-8, DRAFT-9 and DRAFT-10, and DRAFT-15 breaks the next Release's own setup.

## 3. Capability Map

| Module id | Responsibility | Work Request | Depends on |
|---|---|---|---|
| `build-image-retention` | Which `build-<SHA>` images the push build's prune deletes, and the runbook's word on how long one is kept | DRAFT-15 | Nothing |
| `video-admission` | The job table and its migration, the limits, the reservation, the fingerprint, the key-revision lock, the upload claims and the read-back, the provider's `submitVideo` (real and fake), the fixture completer | DRAFT-7 | The existing uploads, key store and catalog |
| `video-tools` | `generate_video` and `list_video_models`, and the live smoke checks for them | DRAFT-7 | `video-admission` |

Build order: `build-image-retention` and `video-admission` independently; `video-tools` after `video-admission`.

## 4. Behaviour

### 4.1 `build-image-retention` (DRAFT-15): a Delta Spec

**Expected** ([`docs/DEPLOY.md`](../../DEPLOY.md), "Verify the Release Candidate's image" and "Northflank: the role, the token, the job and the service"): the owner creates the job `media-mcp-migrate` and the service `media-mcp` from the Release Candidate's verified `build-<SHA>` image by digest, and that image exists until the deploy switches the service to the version's own image.

**Actual:** the push build's last step, `Prune old build images` (`scripts/prune-build-images.mjs`, `KEEP = 5`), deletes every `build-<SHA>` version beyond the newest five. Release pushes records-only commits to the Batch Branch after the Pre-launch Checklist; each builds one more image, and the fifth one deleted `v1.0.0`'s Release Candidate image (`5300e66`). A resume then answered `nf-external-image-not-found` (DRAFT-15's evidence).

**New behaviour:**

- `selectForDeletion` picks a build version for deletion only when both hold: it is beyond the newest five build versions (today's rule, unchanged), and its `created_at` is more than 30 days before the run's time. A version exactly 30 days old is kept. A version whose `created_at` is later than the run's time is kept.
- The run's time is read once, from the runner's clock. A time that is not a finite number stops the run before any deletion, like a bad listing does today.
- Everything else stays: only versions whose tags are all `build-<SHA>` count, a version-tagged one is never deleted nor counted, any doubt about the listing stops the run before a deletion, and the output holds only counts and fixed words. The output line gains one count: the build versions kept because they are younger than 30 days.
- `release.yml`'s comments that say "beyond the newest five" say "beyond the newest five and older than 30 days".
- `docs/DEPLOY.md`, under "The service's image", says: a `build-<SHA>` image is kept for at least 30 days after its build; when a Release's deploy is more than 30 days after the Release Candidate's push run, the Release Engineer verifies the newest Release Candidate image again, and the owner points the service and the job at it, before the deploy.

**After the deploy,** the service runs the version's own image, which the prune never deletes. The job keeps the Release Candidate's image as its own, which may be deleted 30 days later. Nothing runs the job on its own image: the deploy and the connection check give the image per run (the `v1-deploy-fix` spec, section 7). Pointing the job at the version's image is out of scope (assumption 14).

### 4.2 `video-admission` (DRAFT-7)

#### Settings

| Setting | Default | Rule |
|---|---|---|
| `GENERATION_LIMIT_PER_USER` | 1 | Integer, at least 1. The most active jobs one user may have (D6) |
| `GENERATION_LIMIT_TOTAL` | 5 | Integer, at least 1, and not less than `GENERATION_LIMIT_PER_USER`, or the service refuses to start (D6) |

The fixture completer's 5 seconds is a constant, not a setting (the owner's option D of 7 December 2026). Tests reach it through the injected clock.

#### The job

One row in a new table, `video_jobs`, added by an additive migration that the preceding app version ignores (D13).

| Column | Meaning |
|---|---|
| `id` | UUID, the job's own ID, also the claim ID of its uploads |
| `user_id`, `request_id` | The owner and the client's request ID, unique together. `request_id` follows the existing `requestIdSchema` |
| `fingerprint` | 64 lowercase hex characters (below) |
| `provider` | `fake` or `openrouter`: the `MEDIA_PROVIDER` the job was accepted under |
| `status` | One of the states below, stored as text with a `CHECK` |
| `key_revision` | The OpenRouter key revision the job was accepted under (TASK-6's note) |
| `prompt`, `model`, `settings` | The prompt as given, the resolved model, and the resolved settings: input mode, frame roles, reference count, duration, resolution, aspect ratio if chosen, audio, and each upload reference with its role |
| `provider_job_id` | The provider's job ID; present exactly when the provider accepted |
| `rejection` | Why a `rejected` job was refused: the provider's HTTP status, or `input_unavailable`, or `key_changed` |
| `created_at`, `submitted_at`, `finished_at` | When it was reserved, accepted, and became `completed` or `rejected` |

The foreign key to `users` is `ON DELETE RESTRICT`.

**States** (assumption 4):

| State | Meaning | Active |
|---|---|---|
| `reserved` | The row is written; nothing confirmed sent | Yes |
| `submitted` | The provider accepted it | Yes, except a fake job submitted 5 or more seconds ago |
| `submit_unknown` | Sent, with no confirmed answer: a timeout, a lost connection, a 5xx, or an answer that cannot be read | Yes |
| `rejected` | Final, and nothing was charged: the provider refused with a 4xx, or the service stopped before sending | No |
| `completed` | A fake job the fixture completer finished. No real job reaches it in this batch | No |

An active job holds a generation slot and blocks a key change. A `reserved` job whose request never finished (the process stopped) stays `reserved` and active: the request may have left, so it is treated as ambiguous (D6). Real `submitted` and `submit_unknown` jobs stay active until DRAFT-8 reconciles them. Nothing in this batch ever moves a job out of `submit_unknown` or `reserved` by itself, and nothing resubmits one.

**The fingerprint** is the SHA-256, in lowercase hex, of the canonical JSON of the inputs the user gave: the prompt exactly as given, the model if named, the upload references in the order given, the duration, resolution, aspect ratio and audio if given. Keys are sorted, absent inputs are left out. The resolved defaults are not part of it (assumption 5).

#### What `generate_video` does, in order

1. **An existing job.** If the user has a job with this request ID: the same fingerprint returns that job as it is, in any state, with nothing reserved or sent; another fingerprint is refused as a conflict. Another user's request IDs are invisible.
2. **The inputs.** Each upload reference is inspected (the user's own, unclaimed, unexpired); its recorded role (`first_frame`, `last_frame`, `reference`) decides how it is used. The catalog is read, and `resolveVideoRequest` resolves the model and settings or refuses with the compatible models (D9, D10). Nothing is reserved on a refusal.
3. **Confirm the price.** When `providerChooses` holds `duration` or `resolution`, the reply lists the model's durations and resolutions (and aspect ratios), says that nothing was reserved or submitted, and asks for a confirmed request under a new request ID. The incomplete request is not stored (assumption 6).
4. **The reservation, one transaction:**
   1. Lock the user's `users` row `FOR UPDATE`; a revoked user is refused.
   2. Take the transaction-level advisory lock for the total limit.
   3. Run the fixture completer (below).
   4. Look for the request ID again: a job a concurrent identical call wrote in the meantime is returned as in step 1.
   5. Read the user's key row: no stored key is refused with "set your OpenRouter key first" (assumption 3).
   6. Count active jobs: the user's at `GENERATION_LIMIT_PER_USER`, or all users' at `GENERATION_LIMIT_TOTAL`, is refused with a clear "at capacity" answer that says which limit and that nothing was reserved (D6). No queue.
   7. Insert the job as `reserved`, with the key revision, and claim each upload with the job's ID.
5. **Read the images back.** Each claimed upload's bytes are read from storage (B2 on the live service) and their length checked. A failure marks the job `rejected` with `input_unavailable`, sends nothing, and says so.
6. **Read the key** the job was accepted under (`readForJob`). If that revision is gone the job is `rejected` with `key_changed`; the lock makes this unreachable, and a test shows it stays safe if reached.
7. **Submit once.** The provider's `submitVideo` gets the key, the model, the prompt, the settings and the images. Its outcome sets the state: accepted (with a provider job ID) is `submitted`; a 4xx is `rejected` with that status; anything else is `submit_unknown`. There is no retry.
8. **Release the uploads** as consumed, in every outcome of step 7: the images went in the request itself, so the provider does not need them later.
9. **Reply** (section 4.3).

The handler's own failure between steps 4 and 8 leaves the job `reserved` and active: never a second submission.

#### The key-revision lock

`noActiveJobs` is replaced by a query over the user's active jobs, by the "active" predicate above, inside the key change's transaction, after its `users` row lock. A set, replace or clear is refused with the existing `active_jobs` answer while the user has an active job, in both providers (D4; TASK-6's criterion 3).

#### The fixture completer

In fake mode only, before the reservation counts and on each job read: every `fake` job `submitted` 5 or more seconds earlier is updated to `completed`, with `finished_at`. The time is the row's `submitted_at` against the injected clock, so a restart loses nothing (v1-shared-service assumption 2, option D; assumption 7). It never touches an `openrouter` job.

#### The provider's `submitVideo`

Added to the `OpenRouterClient` seam (decision record 0001). Poll and download are DRAFT-8's (assumption 1).

- **The fake** never touches the network. It accepts every request that reaches it, after checking that each image it received has the bytes the upload recorded, and returns a provider job ID of the form `fixture-job-<UUID>`. A test-only option makes it answer as refused (any 4xx), as unknown (a timeout) or as an unreadable answer.
- **The real client** posts the request to OpenRouter's create-video endpoint with the client's protections: the fixed HTTPS base, `redirect: 'manual'`, no credentials, a timeout (60 seconds for the submit), and errors that carry neither the provider body nor the original error. The body carries `model`, `prompt`, `duration`, `resolution`, `aspect_ratio` (when chosen), `generate_audio`, and the images in `frame_images` and `input_references` as base64 `data:` URLs. The path, the field shapes and the answer's fields are unconfirmed (section 7, U1 to U4); Delivery confirms them before the Task's Contract is fixed (section 6).
- It is wired only when `MEDIA_PROVIDER=openrouter`. The live service stays `fake` (Q2).

#### Code health carried by TASK-9

The four health-review items in TASK-9's notes are part of this work: one `pgErrorCode` helper in `db/errors.ts` that walks `DrizzleQueryError.cause`, replacing the hand casts in `users/service.ts` and `logger.ts`; services that accept a transaction executor where the reservation needs it; states as text with a `CHECK`; refusals as thrown exposed `AppError`s.

### 4.3 `video-tools` (DRAFT-7)

#### `generate_video`

Input, one flat strict object (no `anyOf`, as `mobile_fixture`'s note explains):

| Field | Rule |
|---|---|
| `request_id` | Required; `requestIdSchema` |
| `prompt` | Required; `promptSchema`, not blank |
| `model` | Optional; a catalog model ID |
| `images` | Optional; up to 10 upload references, each at most 512 characters; each upload's recorded role decides its use |
| `duration` | Optional; a positive integer of seconds |
| `resolution`, `aspect_ratio` | Optional; strings |
| `audio` | Optional; boolean. Absent means no audio requested |

Replies, all as structured content with the same JSON as text:

| Case | Reply |
|---|---|
| Accepted, or a retry of an accepted job | `request_id`, `status`, `model`, whether the model was the default, the settings, `created_at`; for a fake job, that it is a fixture job that completes 5 seconds after acceptance and makes no video; for a real one, that the video cannot yet be retrieved (DRAFT-8) |
| Aspect ratio left out | The reply above, saying the provider chooses the aspect ratio |
| Audio not requested, on a model whose catalog audio flag is not `false` | The reply above, with the warning that a silent result is not guaranteed (Q3) |
| Price options missing | The model's durations, resolutions and aspect ratios; nothing reserved or submitted; use a new request ID for the confirmed request |
| Refused before the reservation (input, model, upload reference, no key, conflict) | An error reply with the reason and, for a model or setting, the compatible models; it says nothing was reserved or submitted |
| At capacity | An error reply naming the limit reached; nothing reserved |
| `rejected` or `submit_unknown` | The job, with what it means: for `rejected`, the reason (a 401 or 403 the key, a 402 the credits, a 429 to try later under a new request ID) and that nothing was charged; for `submit_unknown`, that the provider may have accepted it, that it will not be sent again, and that the slot stays held |

#### `list_video_models`

Read-only (`readOnlyHint: true`). Optional input `model` (a model ID). It lists the catalog models offered for prompt-to-video (text input and declared durations, as [docs/MODELS.md](../../MODELS.md) says), each with its frame roles, durations, resolutions, aspect ratios, audio flag, whether it accepts reference images and how many (from the model policy), and which input modes it is the configured default for. With `model`, only that model, or a refusal when it is not offered. No prices (assumption 9). When the catalog has no usable copy, the existing 503 refusal.

#### Live smoke checks

`shared/scripts/smoke-live.mjs` keeps checks 1 to 11, with check 5's tool list now 11 tools (the two new ones added). In `full` mode it adds:

| # | Name | What passes |
|---|---|---|
| 12 | `provider-is-fake` | `get_service_info` reports `provider_mode` `fake`. On anything else, checks 13 to 17 do not run and fail: the smoke run never makes a paid call (D13) |
| 13 | `fake-key` | The smoke user has a stored key; if not, the script stores a fake key (`sk-or-v1-` and 16 letters or digits) through the settings link and page, and the status then says configured |
| 14 | `generate-needs-price` | `generate_video` without a duration returns the options and says nothing was reserved |
| 15 | `generate-with-frame` | An uploaded synthetic PNG with role `first_frame`, on a model that accepts first frames, is accepted: the service read it back from B2 |
| 16 | `generate-retry-and-capacity` | The same request ID returns the same job; a second request within 5 seconds is refused as at capacity |
| 17 | `generate-after-completion` | A new request 6 seconds after check 15's acceptance is accepted |

Each run's request IDs carry the workflow run ID, so a rerun never collides. The output rules of today's script hold for the new checks (`smoke: check <n> <name>: pass|fail`, nothing read printed), and the line patterns in the script and its tests grow to 17 checks. The total limit of five is proven by integration tests only (assumption 10).

## 5. Success criteria

Each says how it is tested. No test or release makes a paid call (D13): every test uses the fake provider or a mocked `fetch`.

### `build-image-retention`

| # | Criterion | Test |
|---|---|---|
| R1 | Of more than five build versions, one beyond the newest five and more than 30 days old is picked; one beyond the newest five and 30 days old or younger is not | `tests/prune-build-images.test.mjs`: `selectForDeletion` with a fixed run time, on versions 31 days, exactly 30 days and 29 days old beyond the newest five; fails on today's code, which picks all three |
| R2 | The newest five are never picked, however old | Same file: seven versions all a year old; only the two oldest are picked |
| R3 | A version-tagged version is never picked nor counted, and a bad listing or a non-finite run time deletes nothing | Same file: today's version-tag and bad-listing tests still pass; a new test with a `NaN` run time ends with no deletion call |
| R4 | The runbook states the 30-day keep and what to do past it; the workflow's comments match the rule | `tests/deploy-runbook.test.mjs` asserts the runbook sentence; a review of `release.yml`'s comments in the pull request |

### `video-admission` and `video-tools`

| # | Criterion | Test |
|---|---|---|
| V1 | Text, first and last frames, and references reach the fake provider with the right roles and bytes; an unsupported model, input or combination is refused before any reservation, with the compatible models | Integration: one accepted request per input mode, asserting what the fake received; refusal cases asserting no `video_jobs` row and no fake call |
| V2 | One per user and five in total hold under concurrency: of 10 concurrent requests by 10 users, exactly 5 are accepted; of 3 concurrent requests by one user, exactly 1 | Integration against PostgreSQL 18, with `Promise.all` and settings at their defaults |
| V3 | The limits are configurable and checked at start | Unit: config with 2 and 3 accepted; per-user greater than total, or 0, refused |
| V4 | Concurrent identical requests converge on one job, and a reused ID with other inputs is refused | Integration: 5 concurrent calls with one request ID and one input give one row and one fake call; another prompt under that ID is a conflict |
| V5 | A retry never sends again, in every state: `reserved`, `submitted`, `submit_unknown`, `rejected`, `completed` | Integration: a job seeded in each state; the retry returns it and the fake records no call |
| V6 | A lost answer leaves the job `submit_unknown`, holding the slot, never resubmitted | Integration with the fake set to time out: the job is `submit_unknown`, a new request is at capacity, the retry sends nothing |
| V7 | A provider 4xx leaves `rejected`, frees the slot, and says nothing was charged | Integration with the fake set to refuse with 402 |
| V8 | A crash after the reservation leaves `reserved`, active, and never resubmitted | Integration: the fake throws a non-provider error after the reservation; the row stays `reserved`; a retry sends nothing |
| V9 | Missing duration or resolution reserves nothing and returns the options | Tool-level integration through MCP |
| V10 | The audio warning appears exactly when audio is not requested and the model's audio flag is not `false` | Tool-level tests on `fixture/frame-video` (warning), `fixture/first-frame-video` (flag null: warning) and `fixture/text-video` (no warning) |
| V11 | A key change is refused while a job is reserved, submitted or ambiguous, allowed after a fake job's 5 seconds, and a concurrent reservation and key change serialize | Integration: each state blocks set, replace and clear; a concurrent pair ends either with the job reserved under the old revision and the change refused, or with the change applied and the job under the new revision, never a job under a revision that no longer exists |
| V12 | No stored key, no reservation | Integration |
| V13 | A fake job is `completed` 5 seconds after acceptance, which frees the slot; a real job is never completed by it | Integration with an injected clock at 4.9 and 5.0 seconds; an `openrouter` job seeded `submitted` stays so |
| V14 | Completion across a restart: a fake job accepted before a restart is completed after it, and the slot freed | Integration: build the service, accept, close it, build it again on the same database with the clock moved 5 seconds; v1-shared-service assumption 7, option A |
| V15 | Uploads: claimed in the reservation, read back from storage before the submit, released as consumed after; an unreadable upload sends nothing | Integration with the S3 double used by the smoke tests' support; a failing read gives `rejected` with `input_unavailable` and no fake call |
| V16 | A user sees only their own jobs: another user's request ID is free to them and never returned | Integration with two users and one request ID |
| V17 | The real `submitVideo` sends the documented request with the client's protections, and maps 2xx, 4xx, 5xx, timeout, redirect and an unreadable body to accepted, refused, unknown | Unit with a mocked `fetch`, as `tests/unit/openrouter.spec.ts` does today; no body or key in any error |
| V18 | `list_video_models` lists the offered models with their options and defaults, and refuses an unknown model | Unit and tool-level, on the fake catalog and the recorded fixture `openrouter-video-models.json` |
| V19 | Both tools are listed; the live smoke checks 12 to 17 pass against a local service and each fails when its behaviour breaks | `tests/integration/smoke-live.spec.ts`, with today's stub that breaks one check at a time extended to the new checks |
| V20 | Live: from the phone, a fake request is accepted and a retry returns the same job | Release's smoke Proof Walk: smoke checks 15 and 16 against the live service, and the owner's phone check |

## 6. Delivery steps this spec names

- **The one real submission** ([decision 11](manager-decisions.md)). In the Task that builds the real `submitVideo`, before that Task's Contract is fixed, and only in a local run on the owner's test key: read OpenRouter's create-video documentation (section 7, U1 to U4); read `GET /api/v1/key` for the allowance; make one submission with `tbc/mischief-1` (or the cheapest model the catalog then lists), 3 seconds, the lowest resolution it offers, no images, no audio; read `GET /api/v1/key` again. The video is never retrieved. The model, settings and cost go in the task notes; if the answer differs from what the fakes and the mocked `fetch` assume, also in a dated section of `docs/MODELS.md`, and the Contract follows the real answer.
- **GHCR's terms** (U5, U6). In the Task that changes the prune, before its Contract is fixed: read GitHub's documentation on the storage cost of a public package and on a package version's `created_at`. If either contradicts section 7, the Task stops and tells the Team lead, which sends it up.

## 7. Facts not yet confirmed

Spec Drafting could not read OpenRouter's or GitHub's documentation from the cloud session: the network policy refuses `docs.github.com`, and `openrouter.ai` is reached only with the test key, which Planning does not use. Each fact below is what the repository already recorded, and section 6 confirms it.

| # | Fact assumed | Recorded where | If wrong |
|---|---|---|---|
| U1 | The submit is a `POST` under `/api/v1/videos` with `model`, `prompt`, `duration`, `resolution`, `aspect_ratio`, `generate_audio`, `frame_images`, `input_references` | [Decision record 0001](../../decisions/0001-openrouter-http-client.md) (multimedia-explorer's code and README disagree on the path); [docs/MODELS.md](../../MODELS.md) | The real client follows the documentation; nothing else in the spec changes |
| U2 | `frame_images` and `input_references` accept base64 `data:` URLs, with the frame role on each frame item | docs/MODELS.md names both fields; the item shape is not recorded | If only HTTPS URLs are accepted, the real client cannot send private images: it goes to the Manager, since a signed link exposes user data to the provider. Fake mode and this batch's live service are unaffected |
| U3 | The submit answers 2xx with a job ID and a status | Decision record 0001: end states `completed`, `failed`, `cancelled`, `expired` | The mapping in step 7 reads the documented field |
| U4 | A 4xx means the job was not accepted and nothing was charged | Not recorded | If a 4xx can follow an acceptance, it maps to `submit_unknown` instead |
| U5 | A public GHCR package's storage costs nothing, so a month of build images costs nothing | v1-shared-service spec review round 6 (the free 500 MB applies to private packages) | The keep period shortens; the Task stops and sends it up first |
| U6 | A package version's `created_at` is when that version was pushed | `scripts/prune-build-images.mjs` already orders by it | The rule reads the documented field |

## 8. Out of scope

- Jobs finishing for real, polling, download, status and history, reconciling `submit_unknown`: DRAFT-8 and DRAFT-9.
- Storage reclamation and real playback: DRAFT-9 and DRAFT-10.
- Production default video models (Q4) and real submissions from the live service (Q2).
- Prices in `list_video_models`.
- Pointing the migration job at the version's image after a deploy.
- Anyone but the owner; the narrow storage key; ChatGPT Sites (TASK-3); any change to the owner-private Sites Worker.

## 9. Spec Size Re-check

Run by the Solutions Architect on 11 December 2026, on this draft. Each Work Request scored again from its part of the spec, by the anchors of [Planning's Tunable values](../../../jz-software-factory/phases/planning.md#tunable-values).

| Work Request | Planning Intake | Now | Why |
|---|---|---|---|
| DRAFT-15 | 2 | **1** | One Task: the age rule in `selectForDeletion` with its tests, the runbook sentence and the workflow comments. The lookups the Intake counted for options 1 and 2 are not needed by the chosen fix |
| DRAFT-7 | 4 | **4** | Two Milestones: `video-admission` (migration, settings, reservation, key lock, completer, uploads, `submitVideo` real and fake with the real call), then `video-tools` (the two tools and smoke checks 12 to 17) |

**Sum 5, Batch Size Cap 8.** None has the Split Size Score. Nothing leaves the batch.
