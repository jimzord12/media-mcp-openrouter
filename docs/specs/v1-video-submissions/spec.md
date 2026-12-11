# Spec: Release Batch v1-video-submissions

**Status:** Approved Spec. Written by the Solutions Architect on 11 December 2026.

**Approval:** yes, given by the Manager on the owner's behalf (experiment) on 11 December 2026, after Round 3 and its Draft Spec Examination ([decision 18](manager-decisions.md)); the owner approved that package in the Manager's session.

**Spec Approval Rounds:** Round 1 on dc21a7a: Required 5, Optional 11, Nit 3, all fixed at e75a86a. Round 2 on cbb870c: Required 1, Optional 5, Nit 4, all fixed at 88ae3c3. Round 3 on cefef9c: APPROVE; Required 0, Optional 3, Nit 5, applied at 433544b and read by the Manager ([decision 17](manager-decisions.md))

## 1. Where this comes from

| Source | What it gives | File |
|---|---|---|
| Planning Intake | Each Work Request's kind, source, Size Score and the Owner-approved Spec it carries out; the Feature Request path | [planning-intake.md](planning-intake.md) |
| Statement of Intent | The outcome, user, success, constraints and scope, with the Intent Confirmation yes and Product Option Choice A | [statement-of-intent.md](statement-of-intent.md) |
| Chosen Option | No open Stack Choice; the Library Choices with their reasons | [chosen-option.md](chosen-option.md) |
| Assumptions Check | 21 assumptions, all confirmed (decisions 10 to 12 and 14) | [assumptions.md](assumptions.md) |
| V1 specification | Decisions 4, 6, 9, 10 and 13, section 5 slices 3 and 4, cited below as "D6" for Decision 6 | [V1-SPEC.md](../../V1-SPEC.md) |
| Work Requests | DRAFT-15 and DRAFT-16 (Bug Reports; DRAFT-16 joined on 11 December 2026, [decision 13](manager-decisions.md)); DRAFT-7 (Feature Request), whose description and notes are TASK-9's | `backlog/` |
| OpenRouter's video API | The submit's path, fields, answers and errors, read from OpenRouter's documentation with no key | [openrouter-video-api-notes.md](openrouter-video-api-notes.md) |
| v1-shared-service | What left with DRAFT-7 and returns with it: assumptions 2, 3, 5 (the B2 read) and 7 (the job half) | [its spec, section 1](../v1-shared-service/spec.md#1-where-this-comes-from) |
| The Manager's decisions | Every answer given on the owner's behalf (experiment) | [manager-decisions.md](manager-decisions.md) |

Every answer the Manager gave in this batch is **decided by the Manager on the owner's behalf (experiment)**, and the owner approved that package in the Manager's session on 11 December 2026 ([the log](manager-decisions.md#the-owners-own-approval)).

**Against `main` after `v1.0.1`.** `v1.0.1` (batch `v1-deploy-fix`) is on `main`, merged into the Batch Branch at `cfff0d8`. It changed `scripts/northflank-deploy.mjs` and `docs/NORTHFLANK-AND-B2.md`. This spec changes `scripts/northflank-deploy.mjs` only where its run summary counts smoke checks (section 4.3, "The deploy's run summary"), and does not change `docs/NORTHFLANK-AND-B2.md`. Its deploy failed on the migration (DRAFT-16) and was rolled back by a pause, so no version is live: this batch's Release is again the first that can go live, and carries `v1.0.0`'s and `v1.0.1`'s content (assumption 20).

**What returns from v1-shared-service, and how:**

| Was (v1-shared-service) | This spec says |
|---|---|
| Assumption 2: the fixture completer frees the slot 5 seconds after acceptance | Section 4.2, "The fixture completer" |
| Assumption 3: live checks of retry and capacity | Section 4.3, smoke checks 12 to 17 |
| Assumption 5: B2 read proven live through the service | `generate_video` reads each image back from storage before the submit; smoke check 15 does it live |
| Assumption 7, job half: completion across a restart proven by integration tests | Success criterion V14 |

## 2. Objective

- **DRAFT-15:** the image the owner sets the Northflank service and migration job up from is still in GHCR when the deploy runs, however many records-only commits the Release pushes before it.
- **DRAFT-16:** the deploy's migration job applies the migrations to the production database, and the connection check catches missing rights before the deploy's yes.
- **DRAFT-7:** the shared service accepts generate-video jobs safely, in fixture mode on the live service. A request is reserved atomically against the limits before anything reaches a provider, a retry never makes a second job, and a key change waits for the jobs that need the key. `generate_video` and `list_video_models` go live.

**User:** the owner, through one test user, on Claude Android and Claude web. **Why now:** DRAFT-7 is the base of DRAFT-8, DRAFT-9 and DRAFT-10, and DRAFT-15 breaks the next Release's own setup.

## 3. Capability Map

| Module id | Responsibility | Work Request | Depends on |
|---|---|---|---|
| `build-image-retention` | Which `build-<SHA>` images the push build's prune deletes, and the runbook's word on how long one is kept | DRAFT-15 | Nothing |
| `video-admission` | The job table and its migration, the limits, the reservation, the fingerprint, the key-revision lock, the upload claims and the read-back, the provider's `submitVideo` (real and fake), the fixture completer | DRAFT-7 | The existing uploads, key store and catalog |
| `video-tools` | `generate_video` and `list_video_models`, and the live smoke checks for them | DRAFT-7 | `video-admission` |
| `migration-rights` | Which database user runs the migrations, the grants that let the service's user use what they create, the connection check of the migration's rights, and the runbook's owner step | DRAFT-16 | Nothing |

Build order: `build-image-retention`, `migration-rights` and `video-admission` independently; `video-tools` after `video-admission`. `video-admission`'s migration is the first one the production database applies after `migration-rights` lands, so the Release needs both.

## 4. Behaviour

### 4.1 `build-image-retention` (DRAFT-15): a Delta Spec

**Expected** ([`docs/DEPLOY.md`](../../DEPLOY.md), "Verify the Release Candidate's image" and "Northflank: the role, the token, the job and the service"): the owner creates the job `media-mcp-migrate` and the service `media-mcp` from the Release Candidate's verified `build-<SHA>` image by digest, and that image exists until the deploy switches the service to the version's own image.

**Actual:** the push build's last step, `Prune old build images` (`scripts/prune-build-images.mjs`, `KEEP = 5`), deletes every `build-<SHA>` version beyond the newest five. Release pushes records-only commits to the Batch Branch after the Pre-launch Checklist; each builds one more image, and the fifth one deleted `v1.0.0`'s Release Candidate image (`5300e66`). A resume then answered `nf-external-image-not-found` (DRAFT-15's evidence).

**New behaviour:**

- `selectForDeletion` picks a build version for deletion only when both hold: it is beyond the newest five build versions (today's rule, unchanged), and its `created_at` is more than 30 days before the run's time. A version exactly 30 days old is kept. A version whose `created_at` is later than the run's time is kept.
- The run's time is read once, from the runner's clock. A time that is not a finite number stops the run before any deletion, like a bad listing does today.
- Everything else stays: only versions whose tags are all `build-<SHA>` count, a version-tagged one is never deleted nor counted, any doubt about the listing stops the run before a deletion, and the output holds only counts and fixed words. The output line gains one count, `young`: the build versions beyond the newest five kept because they are 30 days old or younger.
- **Known limit: other open Batch Branches.** Each Batch Branch's push build runs its own copy of the prune script. A Batch Branch cut from `main` before this fix lands still prunes by the old rule, and its pushes can delete this or a later Release Candidate's image. So the check is written into `docs/DEPLOY.md`, under "Verify the Release Candidate's image", where every later Release reads it: before the Release Candidate's image is verified, the Release Engineer lists the open Batch Branches (`git ls-remote --heads origin 'batch/*'`) and checks that each one's `scripts/prune-build-images.mjs` has the 30-day rule. A branch without it is a failing item for the Manager. Until `main` has the fix, the fix is brought into that branch from this Batch Branch (the prune Task's commit), never by merging `main` alone: `main` does not have it yet, and the push of that merge would itself run the old prune. A push that brings the fix runs the fixed script. Once `main` has the fix, merging `main` is enough. The limit ends once no Batch Branch older than the fix remains.
- The comments that say "beyond the newest five", in `release.yml` (its header comment at the top of the file, and the prune step's comment, where the phrase is split across two comment lines) and in the header of `scripts/prune-build-images.mjs`, say "beyond the newest five and older than 30 days".
- `docs/DEPLOY.md`, under "The service's image", says: a `build-<SHA>` image is kept for at least 30 days after its build; when a Release's deploy is more than 30 days after the Release Candidate's push run, the Release Engineer verifies the newest Release Candidate image again and uses that digest for the connection check.

**After the deploy,** the service runs the version's own image, which the prune never deletes. The deploy runs the migration with the image given per run, and so does the connection check: a per-run override of the job, as v1-deploy-fix's Pre-launch row 3.3 ran it (section 4.5). Neither needs the job's own image, which is left alone, so assumption 14 holds ([decision 16](manager-decisions.md), which replaces decision 15 on this point).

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
| `rejection` | Why a `rejected` job was refused: the provider's HTTP status, or `input_unavailable`, `key_changed` or `interrupted` |
| `created_at`, `submitted_at`, `finished_at` | When it was reserved, accepted, and became `completed` or `rejected` |

The foreign key to `users` is `ON DELETE RESTRICT`.

**States** (assumption 4):

| State | Meaning | Active |
|---|---|---|
| `reserved` | The row is written; nothing confirmed sent | Yes, except a fake job reserved more than 60 seconds ago |
| `submitted` | The provider accepted it | Yes, except a fake job submitted 5 or more seconds ago |
| `submit_unknown` | Sent, with no confirmed answer: a timeout, a lost connection, a 5xx, or an answer that cannot be read | Yes |
| `rejected` | Final: the provider refused the request (a refusal status, below), or the service stopped before sending. Not accepted as a job; whether a refused submit can be charged is confirmed by the real call (section 7, U4) | No |
| `completed` | A fake job the fixture completer finished. No real job reaches it in this batch | No |

An active job holds a generation slot and blocks a key change. A real (`openrouter`) `reserved` job whose request never finished (the process stopped) stays `reserved` and active: the request may have left, so it is treated as ambiguous (D6). It also keeps its uploads claimed, so their bytes stay counted against `UPLOAD_TEMP_BYTE_LIMIT` until DRAFT-8 reconciles it. Real `submitted` and `submit_unknown` jobs stay active until DRAFT-8 reconciles them. Nothing in this batch moves a real job out of `submit_unknown` or `reserved`, and nothing resubmits any job. A fake `reserved` job left over 60 seconds is ended by the fixture completer (below): the fake provider charges nothing, so D6's reason does not hold for it.

**The fingerprint** is the SHA-256, in lowercase hex, of the canonical JSON of the inputs the user gave: the prompt exactly as given, the model if named, the upload references in the order given, the duration, resolution, aspect ratio and audio if given. Keys are sorted, absent inputs are left out. The resolved defaults are not part of it (assumption 5).

#### What `generate_video` does, in order

1. **An existing job.** If the user has a job with this request ID: the same fingerprint returns that job as it is, in any state, with nothing reserved or sent; another fingerprint is refused as a conflict. Another user's request IDs are invisible.
2. **The inputs.** Each upload reference is inspected (the user's own, unclaimed, unexpired); its recorded role (`first_frame`, `last_frame`, `reference`) decides how it is used. When an upload reference is refused as unavailable, the request ID is looked up once more first: a job a concurrent identical call has just reserved (and so claimed the upload) is returned as in step 1. The catalog is read, and `resolveVideoRequest` resolves the model and settings or refuses with the compatible models (D9, D10). Nothing is reserved on a refusal.
3. **Confirm the price.** A model whose catalog entry declares no resolutions is refused first, with that reason and the compatible models, since no resolution can be confirmed for it (assumption 6). Otherwise, when `providerChooses` holds `duration` or `resolution`, the reply lists the model's durations and resolutions (and aspect ratios), says that nothing was reserved or submitted, and asks for a confirmed request under a new request ID. The incomplete request is not stored (assumption 6).
4. **The reservation, one transaction:**
   1. Lock the user's `users` row `FOR UPDATE`; a revoked user is refused.
   2. Take the transaction-level advisory lock for the total limit.
   3. Run the fixture completer (below).
   4. Look for the request ID again: a job a concurrent identical call wrote in the meantime is returned as in step 1.
   5. Read the user's key row: no stored key is refused with "set your OpenRouter key first" (assumption 3).
   6. Count active jobs: the user's at `GENERATION_LIMIT_PER_USER`, or all users' at `GENERATION_LIMIT_TOTAL`, is refused with a clear "at capacity" answer that says which limit and that nothing was reserved (D6). No queue.
   7. Insert the job as `reserved`, with the key revision, and claim each upload with the job's ID.
5. **Read the images back.** Each claimed upload's bytes are read from storage (B2 on the live service) and their length checked. A failure marks the job `rejected` with `input_unavailable` and releases its uploads as consumed (nothing was sent, so nothing needs them), sends nothing, and says so.
6. **Read the key** the job was accepted under (`readForJob`). If that revision is gone the job is `rejected` with `key_changed` and its uploads are released as consumed; the lock makes this unreachable, and a test shows it stays safe if reached.
7. **Submit once.** The provider's `submitVideo` gets the key, the model, the prompt, the settings and the images. Its outcome sets the state: accepted (with a provider job ID) is `submitted`; refused is `rejected` with the HTTP status; unknown is `submit_unknown` ("The provider's `submitVideo`" below says which answer is which). There is no retry.
8. **Release the uploads** as consumed, in every outcome of step 7: the images went in the request itself, so the provider does not need them later.

Every write that moves a job out of `reserved` (steps 5, 6 and 7, and the fixture completer's `interrupted`) sets the new state and releases the job's uploads as consumed in one transaction, so step 8 is part of step 7's write. No job reaches a state other than `reserved` with an upload still claimed and not consumed.
9. **Reply** (section 4.3).

The handler's own failure between steps 4 and 8 leaves the job `reserved` and active: never a second submission. For a real job that holds until DRAFT-8; for a fake job, until the fixture completer ends it after 60 seconds.

#### The key-revision lock

`noActiveJobs` is replaced by a query over the user's active jobs, by the "active" predicate above, inside the key change's transaction, after its `users` row lock. A set, replace or clear is refused with the existing `active_jobs` answer while the user has an active job, in both providers (D4; TASK-6's criterion 3).

#### The fixture completer

In fake mode only, before the reservation counts and on each job read:

- every `fake` job `submitted` 5 or more seconds earlier is updated to `completed`, with `finished_at`;
- every `fake` job still `reserved` more than 60 seconds after `created_at` is updated to `rejected` with `rejection` `interrupted` and `finished_at`, and its uploads are released as consumed in the same transaction ([decision 15](manager-decisions.md)). A fake job is never charged, so ending it is safe; without this, a crash would hold that user's slot and block every key change for good.

The times are the row's own against the injected clock, so a restart loses nothing (v1-shared-service assumption 2, option D; assumption 7). The "active" predicate (the Chosen Option) says the same, so the limits and the key change agree with the completer before it runs. It never touches an `openrouter` job.

#### The provider's `submitVideo`

Added to the `OpenRouterClient` seam (decision record 0001). Poll and download are DRAFT-8's (assumption 1).

- **The fake** never touches the network. It accepts every request that reaches it, after checking that each image it received has the bytes the upload recorded, and returns a provider job ID of the form `fixture-job-<UUID>`. A test-only option makes it answer as refused (any 4xx), as unknown (a timeout) or as an unreadable answer.
- **The real client** sends `POST /videos` under the client's fixed base `https://openrouter.ai/api/v1`, with the client's protections: `redirect: 'manual'`, no credentials, a timeout (60 seconds for the submit), and errors that carry neither the provider body nor the original error. Shapes from [OpenRouter's documentation as read on 11 December 2026](openrouter-video-api-notes.md):
  - The JSON body carries `model`, `prompt`, `duration`, `resolution`, `aspect_ratio` (when chosen) and `generate_audio`. Nothing else: no `size`, `seed`, `provider`, `callback_url`, `task` or `user`.
  - Each frame is `{ "type": "image_url", "image_url": { "url": <data URL> }, "frame_type": "first_frame" | "last_frame" }` in `frame_images`. Each reference is `{ "type": "image_url", "image_url": { "url": <data URL> } }` in `input_references`. The data URL is `data:<the upload's content type>;base64,<bytes>`. The guide accepts base64 data URLs in both fields.
  - **Accepted** is a 2xx whose JSON has a non-empty string `id` of at most 256 characters, and a `status` among `pending`, `in_progress`, `completed`, `failed`, `cancelled`, `expired`. The job stores `id` as its provider job ID. Nothing else of the answer is kept: DRAFT-8 decides what polling needs.
  - **Refused** (the job becomes `rejected` with the status): `400`, `401`, `402`, `403`, `404`, `413`, `429`. Each means the request was not accepted as a job. A `402` includes OpenRouter's in-flight budget refusals (`in_flight_budget_exhausted`, `weight_exceeds_budget`): the job was not accepted, and its hold applies only to accepted jobs. The service never retries one, not even after `Retry-After`: a new attempt is the user's, under a new request ID.
  - **Unknown** (the job becomes `submit_unknown`): every other status, `499`, `500` and `503` among them; a 2xx whose body is not JSON or lacks a valid `id`; a timeout; a lost connection; a redirect.
  - OpenRouter documents no idempotency key and no request ID for the submit, so the service's own reservation and the rule never to resubmit (D6) are the only protection against a second charge.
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
| `images` | Optional; up to 18 upload references (the model policy's most references, 16, and two frames), each at most 512 characters; each upload's recorded role decides its use. A model's own reference and frame limits are checked by `resolveVideoRequest` |
| `duration` | Optional; a positive integer of seconds |
| `resolution`, `aspect_ratio` | Optional; strings |
| `audio` | Optional; boolean. Absent means no audio requested |

Replies, all as structured content with the same JSON as text:

| Case | Reply |
|---|---|
| Accepted, or a retry of an accepted job | `request_id`, `status`, `model`, whether the model was the default, the settings, `created_at`; for a fake job, that it is a fixture job that completes 5 seconds after acceptance and makes no video; for a real one, that the video cannot yet be retrieved (DRAFT-8) |
| A retry of a `reserved` job | The job, with what it means: the request may or may not have reached the provider, it will not be sent again, and the slot stays held. For a fake job, that it ends as `rejected` (`interrupted`) 60 seconds after it was reserved |
| A retry of a `completed` job | The job, with what it means: the fixture job finished, made no video, and its slot is free |
| Aspect ratio left out | The reply above, saying the provider chooses the aspect ratio |
| Audio not requested, on a model whose catalog audio flag is not `false` | The reply above, with the warning that a silent result is not guaranteed (Q3) |
| Price options missing | The model's durations, resolutions and aspect ratios; nothing reserved or submitted; use a new request ID for the confirmed request |
| Refused before the reservation (input, model, upload reference, no key, conflict) | An error reply with the reason and, for a model or setting, the compatible models; it says nothing was reserved or submitted |
| At capacity | An error reply naming the limit reached; nothing reserved |
| `rejected` or `submit_unknown` | The job, with what it means: for `rejected`, the reason (a 401 or 403 the key, a 402 the credits or OpenRouter's in-flight budget, a 413 the images' size, a 429 to try later under a new request ID) and that the provider did not accept it as a job; for `submit_unknown`, that the provider may have accepted it, that it will not be sent again, and that the slot stays held |

#### `list_video_models`

Read-only (`readOnlyHint: true`). Optional input `model` (a model ID). It lists the catalog models offered for prompt-to-video (text input and declared durations, as [docs/MODELS.md](../../MODELS.md) says), each with its frame roles, durations, resolutions, aspect ratios, audio flag, whether it accepts reference images and how many (from the model policy), and which input modes it is the configured default for. With `model`, only that model, or a refusal when it is not offered. No prices (assumption 9). When the catalog has no usable copy, the existing 503 refusal.

#### Live smoke checks

`shared/scripts/smoke-live.mjs` keeps checks 1 to 11, with check 5's tool list now 11 tools (the two new ones added). In `full` mode it adds:

| # | Name | What passes |
|---|---|---|
| 12 | `provider-is-fake` | `get_service_info` reports `provider_mode` `fake`. On anything else, checks 13 to 17 do not run and fail: the smoke run never makes a paid call (D13) |
| 13 | `fake-key` | The smoke user has a stored key; if not, the script stores a fake key (`sk-or-v1-` and 16 letters or digits) through the settings link and page, and the status then says configured |
| 14 | `generate-needs-price` | `generate_video` without a duration returns the options and says nothing was reserved |
| 15 | `generate-with-frame` | An uploaded synthetic PNG with role `first_frame`, on a model that accepts first frames, is accepted: the service read it back from B2. The script notes the time of the acceptance |
| 16 | `generate-retry-and-capacity` | Sent right after check 15, capacity first: a second request under a new request ID is refused as at capacity, then check 15's request ID returns the same job. If more than 4 seconds have passed since check 15's acceptance before the capacity request is sent, it is not sent and the check fails with `value` |
| 17 | `generate-after-completion` | A new request 6 seconds after check 15's acceptance is accepted |

Check 16's capacity request and check 17's request carry no images: a prompt, a duration and a resolution valid for the default text model. Check 15's upload is consumed by then, so reusing it would be refused as unavailable before the capacity count.

When check 15 fails, checks 16 and 17 fail without sending anything, as checks 13 to 17 do after check 12. These are the only new checks that depend on another, and each says so in its failure.

Each run's request IDs carry the workflow run ID and the run attempt, so neither a new run nor a re-run of a job collides with an earlier one. A re-run keeps `github.run_id` and changes only `github.run_attempt`, so `release.yml` passes a new variable, `SMOKE_RUN_ATTEMPT` (`${{ github.run_attempt }}`), beside `SMOKE_RUN_ID` wherever it runs the smoke script, and the script refuses to start without it, as it does without `SMOKE_RUN_ID`. The output rules of today's script hold for the new checks (`smoke: check <n> <name>: pass|fail`, nothing read printed), and the line patterns in the script and its tests grow to 17 checks. The total limit of five is proven by integration tests only (assumption 10).

#### The deploy's run summary

`scripts/northflank-deploy.mjs` writes the run summary from the smoke script's lines. Today it knows checks 1 to 11 only: `SMOKE_CHECK_COUNTS` is `{ basic: 3, full: 11 }` and `SMOKE_CHECK_LINE` matches checks 1 to 11, so lines for 12 to 17 would be dropped and a full run would show 11 rows. It changes so that `SMOKE_CHECK_COUNTS.full` is 17 and `SMOKE_CHECK_LINE` matches checks 1 to 17; `basic` stays 3. A full run's summary then lists 17 rows, and a run whose check 15 fails shows that row as failed. `tests/northflank-deploy.test.mjs`'s C21 and summary tests follow. This is the only change this spec makes to the deploy script.

### 4.4 `migration-rights` (DRAFT-16): a Delta Spec

**Expected** (the v1-shared-service spec, section 4.1, `mode: deploy`; [`docs/DEPLOY.md`](../../DEPLOY.md), "Database and secrets, on both the service and the job"): the deploy runs the migration job on the new digest, which applies the shared service's migrations to the production database, and then the service runs on them. The connection check in the Pre-launch Checklist shows that the job can do so.

**Actual** (DRAFT-16): `v1.0.1`'s migration run failed in 10 seconds on its first statement, `CREATE SCHEMA IF NOT EXISTS "drizzle"`, with PostgreSQL error `42501`, permission denied for the database. The job's `DATABASE_URL` is the addon's ordinary connection string, whose user may connect and read but not create. The connection check passed because it only connects and counts. Nothing was applied; the Release was rolled back by a pause.

**New behaviour** (assumptions 16 to 21, decided by the Manager on the owner's behalf (experiment), [decision 14](manager-decisions.md)). Northflank's page "Deploy PostgreSQL on Northflank" names the addon's admin connection strings (those ending in `_ADMIN`) and lets a secret group apply to chosen jobs only; it does not say in so many words that the admin may create schemas, so the connection check's third line and the deploy's migration run are the proof (M4, M8).

- **The migration user.** The migrator (`node dist/db/migrate.js`, with or without `--check`) connects with `MIGRATION_DATABASE_URL` when it is set, and with `DATABASE_URL` otherwise. `MIGRATION_DATABASE_URL` follows every rule `DATABASE_URL` follows (format, TLS with full verification in production, `DATABASE_CA_CERT`, no value echoed in an error). The service never reads it.
- **The grants.** After the migrations, in the same run, when the user name in `MIGRATION_DATABASE_URL` differs from the user name in `DATABASE_URL`, the migrator grants the latter, as one transaction, and logs only that it did:
  - `USAGE` on the schemas `public` and `drizzle`;
  - `SELECT`, `INSERT`, `UPDATE`, `DELETE` on all tables in `public`;
  - `USAGE`, `SELECT` on all sequences in `public`;
  - `SELECT` on `drizzle.__drizzle_migrations`, which the service's readiness check reads.

  It grants again on every run, so a table a later migration adds is covered. The role name is quoted as an identifier, never spliced as text. `DATABASE_URL`'s password is never used by the migrator when `MIGRATION_DATABASE_URL` is set. Without `MIGRATION_DATABASE_URL`, or with the same user in both, no grant runs (Compose and CI).

  When the grant transaction fails after the migrations committed, the migrator prints only `migration grants failed`, nothing it read, and exits 1, so the job's run fails and the deploy stops before the service is switched. The migrations stay applied; the next run finds nothing to apply and grants again.
- **The connection check** keeps its first two lines (`connected`, `<n> applied`) and adds a third, `migration rights: ok`, printed when the migration user has `CREATE` on the database and on the schema `public`, and the user named in `DATABASE_URL` exists as a role. Otherwise it prints only `connection check failed: migration_rights` and exits 1. Like today, it changes nothing and prints nothing it read but those words and the count.
- **The runbook** (`docs/DEPLOY.md`):
  - "Database and secrets, on both the service and the job" gains an owner step, done in the Pre-launch Checklist before the connection check and the deploy. In Northflank, in the project:
    1. Secret groups: create a new secret group, `media-mcp-migrate-admin`. A new group, so the existing one that gives both workloads `DATABASE_URL` stays as it is.
    2. In it, Linked addons: the PostgreSQL addon. Tick only the connection string whose name ends in `_ADMIN` (the URI form, as for `DATABASE_URL`), and give it the alias `MIGRATION_DATABASE_URL`. Unedited.
    3. Restrictions: apply the group to the job `media-mcp-migrate` only. Never to the service `media-mcp`.
    4. Save. The owner tells the Manager only that it is done: no value, no name of the string's user.

    The exact label of each control follows Northflank's interface on the day; the four facts that must hold are: a separate group, only the `_ADMIN` connection string, the alias `MIGRATION_DATABASE_URL`, the job alone.
  - "Connection check" expects three lines, and its table of classes gains `migration_rights`: "`MIGRATION_DATABASE_URL` is missing on the job, or is not the admin string, or `DATABASE_URL`'s user does not exist". The `config_invalid` and `authentication_failed` rows name both variables: the check connects with `MIGRATION_DATABASE_URL` when it is set, and still validates `DATABASE_URL` to find the service's user.
  - "Connection check" also says how the run is made and by whom (section 4.5): a per-run override, not the job's own image.
  - Both are Pre-launch Checklist rows before the deploy's yes, as today.
  - "The users, the smoke token, the phone check and the spend" (for the `video-tools` part): the sentence "The smoke user needs no OpenRouter key" is replaced by "The smoke user needs no real OpenRouter key: smoke check 13 stores a fake-format one." The phone check (L7) gains three steps, after the upload: store a fake-format key (`sk-or-v1-` and 16 letters or digits, never a real key) on the owner's own user through the settings link; ask Claude to call `generate_video` with a short prompt, a duration and a resolution from `list_video_models`, and see it accepted; ask Claude to call it again with the same `request_id` and see the same job returned. The owner tells the Manager which of these passed.
- **What the deploy does** is unchanged: it runs the job with the image given per run, and the job reads its own variables. The deploy script's only change in this spec is the run summary's smoke-check count (section 4.3).

### 4.5 Release of this batch

No version is live, and the job `media-mcp-migrate` still points at `v1.0.0`'s Release Candidate image, which the old prune deleted (the v1-deploy-fix spec, section 7). The operator token's role, `media-mcp-operator`, may run the job but not update it (`docs/DEPLOY.md`, "Northflank: the role, the token, the job and the service"), so the job's own image is left alone ([decision 16](manager-decisions.md), which replaces decision 15 on this point). This batch's Pre-launch Checklist redoes these rows, in this order:

1. **The owner** links `MIGRATION_DATABASE_URL` to the job by the four clicks of section 4.4, and tells the Manager only that it is done.
2. **The Release Engineer** runs the connection check as one run of `media-mcp-migrate` with a per-run override that changes no setting of the job: the image by the Release Candidate's verified `build-<SHA>` digest, and the command `node dist/db/migrate.js --check`, as v1-deploy-fix's Pre-launch row 3.3 did with the operator token. It records the digest, the run's status and its three lines, `connected`, `0 applied` (nothing was applied) and `migration rights: ok`, never the token. Any failure goes to the Manager with its class only.

The owner's hands in these rows are the link alone. `docs/DEPLOY.md`'s "Connection check" changes to match: the Release Engineer, not the owner, starts the run, as a per-run override by digest and command, after the owner has linked `MIGRATION_DATABASE_URL`. The deploy gives the image per run as before (section 4.1, "After the deploy").

## 5. Success criteria

Each says how it is tested. No test or release makes a paid call (D13): every test uses the fake provider or a mocked `fetch`.

### `build-image-retention`

| # | Criterion | Test |
|---|---|---|
| R1 | Of more than five build versions, one beyond the newest five and more than 30 days old is picked; one beyond the newest five and 30 days old or younger is not | `tests/prune-build-images.test.mjs`: `selectForDeletion` with a fixed run time, on versions 31 days, exactly 30 days and 29 days old beyond the newest five; fails on today's code, which picks all three |
| R2 | The newest five are never picked, however old | Same file: seven versions all a year old; only the two oldest are picked |
| R3 | A version-tagged version is never picked nor counted, a bad listing or a non-finite run time deletes nothing, and the output line counts the young versions kept | Same file: today's version-tag and bad-listing tests still pass; a new test with a `NaN` run time ends with no deletion call; the output-line test asserts the `young` count (two of the three versions in R1's case) and no other new text |
| R4 | The runbook states the 30-day keep, what to do past it, and the check of other open Batch Branches; the comments match the rule | `tests/deploy-runbook.test.mjs` asserts the 30-day sentence and, under "Verify the Release Candidate's image", the open-branch check with "never by merging `main` alone". A test reads `release.yml` and `scripts/prune-build-images.mjs`, joins each file's consecutive comment lines into one text (so a phrase split across lines is matched), and asserts that no comment says "beyond the newest five" without "older than 30 days" |

### `video-admission` and `video-tools`

| # | Criterion | Test |
|---|---|---|
| V1 | Text, first and last frames, and references reach the fake provider with the right roles and bytes; an unsupported model, input or combination is refused before any reservation, with the compatible models | Integration: one accepted request per input mode, asserting what the fake received; refusal cases asserting no `video_jobs` row and no fake call |
| V2 | One per user and five in total hold under concurrency: of 10 concurrent requests by 10 users, exactly 5 are accepted; of 3 concurrent requests by one user, exactly 1 | Integration against PostgreSQL 18, with settings at their defaults. The interleaving is forced, not left to chance: a test-only hook holds the first reservation after its count, and releases it once each other request has either passed its own count (the same hook) or is seen waiting on a lock (`pg_stat_activity.wait_event_type = 'Lock'`). Without the locks every request passes its count before any insert and the test over-admits; with them the others wait, and no deadlock. The test is run once with the locks removed and must fail; that run is recorded in the Task's evidence |
| V3 | The limits are configurable and checked at start | Unit: config with 2 and 3 accepted; per-user greater than total, or 0, refused |
| V4 | Concurrent identical requests converge on one job, and a reused ID with other inputs is refused | Integration: 5 concurrent calls with one request ID and one input give one row and one fake call; the same with one uploaded image, with the second call held by a test hook until the first has claimed the upload, returns the first job and not "upload unavailable"; another prompt under that ID is a conflict |
| V5 | A retry never sends again, in every state: `reserved`, `submitted`, `submit_unknown`, `rejected`, `completed`, and returns the reply section 4.3 gives for that state | Integration: a job seeded in each state; the retry returns it with that reply, and the fake records no call |
| V6 | A lost answer leaves the job `submit_unknown`, holding the slot, never resubmitted | Integration with the fake set to time out: the job is `submit_unknown`, a new request is at capacity, the retry sends nothing |
| V7 | A provider refusal leaves `rejected`, frees the slot, and says the provider did not accept it | Integration with the fake set to refuse with 402 |
| V8 | A crash after the reservation leaves `reserved`, active, and never resubmitted | Integration: the fake throws a non-provider error after the reservation; the row stays `reserved`; a retry sends nothing |
| V9 | Missing duration or resolution reserves nothing and returns the options; a model that declares no resolutions is refused with that reason instead | Tool-level integration through MCP, two cases: a request without a duration returns the model's durations and resolutions, says nothing was reserved, and leaves no `video_jobs` row and no fake call; a request on a fixture model whose `resolutions` is `null` is refused with that reason, with no options reply, no row and no fake call |
| V10 | The audio warning appears exactly when audio is not requested and the model's audio flag is not `false` | Tool-level tests on `fixture/frame-video` (warning), `fixture/first-frame-video` (flag null: warning) and `fixture/text-video` (no warning) |
| V11 | A key change is refused while a job is reserved, submitted or ambiguous, allowed after a fake job's 5 seconds, and a concurrent reservation and key change serialize | Integration: each state blocks set, replace and clear. Both orders of a concurrent pair are forced by a test-only hook, released once the other side is seen waiting on a lock (`pg_stat_activity.wait_event_type = 'Lock'`): the reservation held after its `users` row lock ends with the job under the old revision and the change refused; the key change held after its row lock ends with the change applied and the job under the new revision. Never a job under a revision that no longer exists. The test is run once with the key change's lock removed and must fail; that run is recorded in the Task's evidence |
| V12 | No stored key, no reservation | Integration, two cases: a user with no key row, and a user whose key was cleared (the row kept, ciphertext `NULL`); each is refused with "set your OpenRouter key first" and no row |
| V13 | A fake job is `completed` 5 seconds after acceptance, which frees the slot; a fake job `reserved` over 60 seconds is `rejected` with `interrupted` and its uploads released; a real job is never moved by it | Integration with an injected clock at 4.9 and 5.0 seconds, and at 60 and 60.1 seconds for a seeded fake `reserved` job; `openrouter` jobs seeded `submitted` and `reserved` stay so |
| V14 | Completion across a restart: a fake job accepted before a restart is completed after it, and the slot freed | Integration: build the service, accept, close it, build it again on the same database with the clock moved 5 seconds; v1-shared-service assumption 7, option A |
| V15 | Uploads: claimed in the reservation, read back from storage before the submit, released as consumed after; an unreadable upload sends nothing | Integration with the S3 double used by the smoke tests' support; a failing read gives `rejected` with `input_unavailable` and no fake call, and the job's uploads are then consumed (`cleanup_after` set), as after an accepted job. A test-only fault between the state write and the upload release (injected at each of steps 5, 6, 7 and the completer's `interrupted`) leaves the job still `reserved` with its uploads claimed: no job is ever in another state with an upload claimed and not consumed |
| V16 | A user sees only their own jobs: another user's request ID is free to them and never returned | Integration with two users and one request ID |
| V17 | The real `submitVideo` sends `POST /videos` with exactly the documented fields and item shapes, with the client's protections, and maps each answer as section 4.2 says: a 202 and a 200 with a valid `id` and `status` are accepted; each refusal status is refused; `499`, `500`, `503`, another status, a timeout, a redirect, a non-JSON body, a 2xx without an `id`, a 2xx with a 257-character `id`, and a 2xx with a valid `id` and a missing or unknown `status` are unknown | Unit with a mocked `fetch`, as `tests/unit/openrouter.spec.ts` does today: one case per status and per failure; the body asserted field by field; no body or key in any error |
| V18 | `list_video_models` lists the offered models with their options and defaults, and refuses an unknown model | Unit and tool-level, on the fake catalog and the recorded fixture `openrouter-video-models.json` |
| V19 | Both tools are listed; the live smoke checks 12 to 17 pass against a local service and each fails when its behaviour breaks | `tests/integration/smoke-live.spec.ts`, with today's stub that breaks one check at a time extended to the new checks; a re-run with the same `SMOKE_RUN_ID` and another `SMOKE_RUN_ATTEMPT` passes check 16 again; without `SMOKE_RUN_ATTEMPT` the script refuses to start; with an injected clock more than 4 seconds past check 15's acceptance, check 16 sends nothing and fails with `value`; when check 15 fails, checks 16 and 17 fail and the stub records no request from them; checks 16 and 17's new requests carry no `images` |
| V20 | Live: from the phone, a fake request is accepted and a retry returns the same job | Release's smoke Proof Walk: smoke checks 15 and 16 against the live service, and the phone check's three new steps (section 4.4), whose result the owner reports |
| V21 | A full deploy run's summary lists checks 1 to 17, and a failing check 12 to 17 shows as failed | `tests/northflank-deploy.test.mjs`: the C21 and summary tests with 17 passing lines (17 rows), and with check 15 failing (that row failed); `basic` still counts 3. Fails on today's script, which drops lines 12 to 17 |
| V22 | The service's restricted database user can write and read `video_jobs` after a migration run as the migration user | Integration against PostgreSQL 18, in M1's setup (a migration role that owns the database, a restricted role with only `CONNECT`): after the migrations and grants, a fake job is accepted through the service on the restricted role's `DATABASE_URL`, and its row is read back. A `video-admission` criterion, since it needs that table; it also needs `migration-rights`' grants, so it is written in whichever of the two lands second |

### `migration-rights`

| # | Criterion | Test |
|---|---|---|
| M1 | With a migration user that may create and a service user that may not, the migrations apply as the migration user, and the service user can then read and write every table and read the journal, but cannot create a table | Integration against PostgreSQL 18: the test creates two non-superuser roles, a migration role that owns the test database and a restricted role with only `CONNECT` (as DRAFT-16's ordinary user). It migrates with the migration role as `MIGRATION_DATABASE_URL`, then builds the service on the restricted role's `DATABASE_URL`: readiness is ready; for every table in `public`, whatever migrations exist when the test runs, `has_table_privilege` gives the restricted role `SELECT`, `INSERT`, `UPDATE` and `DELETE`; a user and an upload are written and read for real; and a `CREATE TABLE` as that role fails with `42501`. The test names no table of `video-admission`, so `migration-rights` stays independent of it (V22 adds the `video_jobs` write). Why the owner: since PostgreSQL 15, `CREATE` on `public` is no longer granted to everyone and the schema belongs to `pg_database_owner`, so a role with only `CREATE` on the database could not create the tables; the addon's admin user is most likely the database's owner, and section 4.5's connection check and M8 confirm what matters (`CREATE` on the database and on `public`) |
| M2 | Without `MIGRATION_DATABASE_URL`, the migrator behaves as today and grants nothing | The existing migration-run integration tests pass unchanged; a test asserts no `GRANT` ran. The existing connection-check tests that assert exactly two lines (`migrate-check.spec.ts`, `database-tls-handshake.spec.ts`) move to three lines, as M3 and M4 say |
| M3 | Run on the restricted role alone, the migration fails as DRAFT-16 did, and the connection check catches it first; a `DATABASE_URL` naming a missing role is caught too | Integration: migrate with only the restricted `DATABASE_URL`: exit 1, nothing applied; `--check` with it: `connection check failed: migration_rights`, exit 1. Then `--check` with a migration role that may create and a `DATABASE_URL` naming a role that does not exist: `connection check failed: migration_rights`, exit 1. The check's test fails on today's code, which prints two lines and passes, as it did before DRAFT-16 |
| M4 | The connection check prints `connected`, the count and `migration rights: ok` with a migration user that may create, and changes nothing | Integration on a fresh database: the three lines; the schema list is the same before and after |
| M5 | The grants run again on a second migration run and cover a table added since; a failed grant exits 1 and the next run repairs it | Integration: migrate, add a table by a test-only migration folder, migrate again; the service role can read it. Then a run whose grant fails (the service role's name pointing at a role dropped for the test) prints only `migration grants failed` and exits 1; once the role exists again, the next run applies nothing, grants, and exits 0 |
| M6 | `MIGRATION_DATABASE_URL` is validated as `DATABASE_URL` is, and its value never appears in output | Unit: the config tests for `DATABASE_URL` repeated for it; a malformed value gives `config_invalid` naming the variable, not its value |
| M7 | The runbook names the owner step (a separate secret group, only the `_ADMIN` string, the alias `MIGRATION_DATABASE_URL`, the job alone) and the third line | `tests/deploy-runbook.test.mjs` asserts each of the four facts and the third line |
| M8 | Live: the migration job applies every migration and the service is ready | The Pre-launch connection check of section 4.5 (three lines, `migration rights: ok`), then Release's deploy run (`migration run: SUCCESS`, smoke checks 1 to 3, since no Release has passed and the deploy runs `checks: basic`), then the Smoke Proof Walk's first full smoke run, checks 6 to 11 |

## 6. Delivery steps this spec names

- **The one real submission** ([decision 11](manager-decisions.md)). In the Task that builds the real `submitVideo`, before that Task's Contract is fixed, and only in a local run on the owner's test key: read OpenRouter's "Video API error reference and billing" page, which the notes did not read (section 7, U4 and U5); read `GET /api/v1/key` for the allowance; make one submission with `tbc/mischief-1` (or the cheapest model the catalog then lists that accepts a first frame), 3 seconds, the lowest resolution it offers, no audio, and one tiny synthetic PNG (a few pixels, made by the test) as `first_frame` in a base64 data URL, so the call proves the least confirmed part of the request; read `GET /api/v1/key` again. **Ceiling:** if the catalog's price for the chosen model and settings is over 5 US cents, the call is not made and goes back to the Manager ([decision 15](manager-decisions.md)). The video is never retrieved. The model, settings and cost go in the task notes; if the answer differs from what the fakes and the mocked `fetch` assume, also in a dated section of `docs/MODELS.md`, and the Contract follows the real answer.
- **A package version's `created_at`** (U6). In the Task that changes the prune, before its Contract is fixed: read GitHub's REST documentation for package versions. If it contradicts section 7, the Task stops and tells the Team lead, which sends it up. The storage cost needs no step: a public package's storage is free (assumption 13, confirmed from GitHub's documentation by the Manager).

## 7. Facts not yet confirmed

The cloud session cannot read `docs.github.com` (refused by the network policy), and reaches `openrouter.ai` only with the test key, which Planning does not use. The Manager read the pages instead:

- **Settled:** the submit's path, body fields, image item shapes, data URLs in both image fields, the 202 answer, the statuses and the error statuses are in [the OpenRouter notes](openrouter-video-api-notes.md), read from OpenRouter's documentation on 11 December 2026 with no key; section 4.2 follows them. GHCR's storage cost is free for a public package, quoted from GitHub's documentation (assumption 13).
- **Still open,** each confirmed by the Delivery step of section 6:

| # | Fact assumed | Why it is assumed | If wrong |
|---|---|---|---|
| U4 | A refused submit (a refusal status in section 4.2) is not charged | The documentation says each video job holds its cost "from submit until the job finishes", which needs an accepted job; it does not say whether a refused submit or a failed job is billed | The `rejected` reply also says that a charge cannot be ruled out. The states and the slot rules do not change |
| U5 | A data URL of up to 4 MiB of image, the upload limit, is within the submit's size limit | The documentation names a `413` for the submit but no size | A request over the limit is `rejected` with `413`, which the reply explains; a lower limit, if documented, is checked before the reservation |
| U6 | A package version's `created_at` is when that version was pushed | `scripts/prune-build-images.mjs` already orders by it; the Manager's GitHub quote covers billing, not this field | The rule reads the documented field |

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
| DRAFT-7 | 4 | **4** | Two Milestones: `video-admission` (migration, settings, reservation, key lock, completer, uploads, `submitVideo` real and fake with the real call), then `video-tools` (the two tools, smoke checks 12 to 17 and the deploy summary's count of 17). Round 1's fixes add cases to existing criteria and one small criterion (V21), not a Milestone |
| DRAFT-16 | 2 | **2** | Two Tasks: the migration user and the grants with their tests (M1, M2, M5, M6); the connection check's third line and the runbook (M3, M4, M7) |

**Sum 7, Batch Size Cap 8.** None has the Split Size Score. Nothing leaves the batch.
