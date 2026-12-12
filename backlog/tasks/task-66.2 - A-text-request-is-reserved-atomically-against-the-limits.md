---
id: TASK-66.2
title: A text request is reserved atomically against the limits
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:44Z'
updated_date: '2026-12-12T01:32:02Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.1
parent_task_id: TASK-66
ordinal: 163000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 2 (TASK-66), spec section 4.2: Settings, The fingerprint, and steps 1 and 4 of What generate_video does (text requests, so no upload is claimed). A new video_jobs service in shared/src/videos/ looks a request ID up, and reserves in one transaction: the users row lock, the advisory lock, the second look-up, the key row, the count of active jobs by the one active predicate (with the injected clock), the insert as reserved with the key revision. It refuses, before any reservation, a request while MEDIA_PROVIDER is openrouter (decision 19, MR1-2). Nothing is sent yet: a new job stays reserved. Test-only hooks hold a reservation after its row lock and after its count. Files: shared/src/config.ts, new files under shared/src/videos/, shared/src/errors.ts if a new code is needed; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the service interface every later Task builds on, and two new environment variables the deployment uses. 2 yes: the limits and the key requirement are what stands between a request and a provider charge. 3 yes: at capacity, conflict and no key are what the caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 V2 (spec 5): of 10 concurrent requests by 10 users exactly 5 are reserved, and of 3 by one user exactly 1, with the interleaving forced by the test-only hook and pg_stat_activity, and no deadlock. Proof: a new integration test file against PostgreSQL 18, settings at their defaults; run once with the locks removed, where it must fail, and that run recorded in the Task's entry
- [x] #2 V3 (spec 5): GENERATION_LIMIT_PER_USER (default 1) and GENERATION_LIMIT_TOTAL (default 5) are configurable and checked at start. Proof: unit tests: 2 and 3 accepted; per-user greater than total, or 0, refused as config_invalid naming the variable
- [x] #3 V12 (spec 5): no stored key, no reservation. Proof: integration, two cases: a user with no key row, and a user whose key was cleared; each is refused with set your OpenRouter key first, and no video_jobs row
- [x] #4 V16 (spec 5): a user sees only their own jobs. Proof: integration with two users and one request ID: each gets a job of their own, and neither is returned the other's
- [x] #5 The text case of V4 and the provider gate (the Milestone Map, row 2): 5 concurrent calls with one request ID and one input give one row; another prompt under that ID is refused as a conflict; a request while the provider is openrouter is refused before any reservation, with no row. Proof: integration, in the same files
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 56869a3 on task-66-fake-text-video-jobs, 2026-12-12T01:10:50Z.

Task Contract, approved by the Team lead:

# Task Contract: TASK-66.2, A text request is reserved atomically against the limits

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2, "Settings", "The fingerprint", "What `generate_video` does" steps 1 and 4 (and "active" in "States"); section 5 rows V2, V3, V4 (text case), V12, V16.
Earlier clauses cited (context, no new tests): TASK-66.1 C1 and C2 (`videoJobs`, `VideoJob`, `VideoJobProvider`, the columns), C3 (constraints; a seeded row must satisfy them), C6 (`pgErrorCode`, `pgErrorCodes`).
Files: `shared/src/config.ts`; new `shared/src/videos/fingerprint.ts`, `shared/src/videos/active-jobs.ts`, `shared/src/videos/video-jobs.ts`. `shared/src/errors.ts` is not changed: every refusal reuses a code. Not in this Task: step 4.3 (the fixture completer, TASK-66.5, which goes between C5's steps 3 and 4), any submission, the key-change lock, `createService` wiring, any MCP tool, uploads and `images`.

## C1. The limit settings (`shared/src/config.ts`)

Two service variables (not in the migration config), declared in `serviceVariables`:

| Variable | Schema | Config field |
|---|---|---|
| `GENERATION_LIMIT_PER_USER` | `z.coerce.number().int().min(1).default(1)` | `generationLimitPerUser: number` |
| `GENERATION_LIMIT_TOTAL` | `z.coerce.number().int().min(1).default(5)` | `generationLimitTotal: number` |

`serviceSchema`'s `superRefine` adds, when `GENERATION_LIMIT_PER_USER > GENERATION_LIMIT_TOTAL`, an issue at path `['GENERATION_LIMIT_TOTAL']`, message `Must be at least GENERATION_LIMIT_PER_USER` (the `MODEL_CATALOG_MAX_STALE_SECONDS` pattern). Every refusal is the existing `AppError('config_invalid', 'Invalid configuration (<VARIABLE>: <issue code>)', { status: 500 })` from `parse`, naming the variable and never its value. Cases whose outcome differs:

| Env | Outcome |
|---|---|
| neither set | `generationLimitPerUser` 1, `generationLimitTotal` 5 |
| `2` and `3` | 2 and 3 |
| `3` and `3` | accepted (equal is allowed) |
| `3` and `2` | `config_invalid`, message contains `GENERATION_LIMIT_TOTAL` |
| per-user `0`; total `0`; per-user `-1` | `config_invalid`, message contains that variable |
| per-user `1.5`; total `many` | `config_invalid`, message contains that variable |

## C2. The fingerprint (`shared/src/videos/fingerprint.ts`)

```ts
/** What the user gave, before any default is resolved. Milestone 3 adds `images?: readonly string[]`. */
export interface VideoRequestInput {
  prompt: string;
  model?: string;
  duration?: number;
  resolution?: string;
  aspectRatio?: string;
  audio?: boolean;
}
/** SHA-256, 64 lowercase hex, of the canonical JSON of `input`. Pure; never throws for a valid input. */
export function videoRequestFingerprint(input: VideoRequestInput): string;
```

The canonical JSON is `JSON.stringify` of an object holding exactly these keys, inserted in sorted order: `aspect_ratio`, `audio`, `duration`, `model`, `prompt`, `resolution` (the `generate_video` field names). A key whose input is `undefined` is left out; every given value is kept exactly as given (no trim, no case change, no Unicode normalisation; `audio: false` is kept). The hash is over its UTF-8 bytes. An empty upload list is absent, so the key `images`, which Milestone 3 adds and leaves out when the list is empty, never changes a text request's value. Pinned values:

| Input | Canonical JSON | Fingerprint |
|---|---|---|
| `{ prompt: 'A red fox at dawn' }` | `{"prompt":"A red fox at dawn"}` | `99f535a0b7ee931e3deeec14b7a62a84864e324343e1289a2b85f26321be5d21` |
| `{ prompt: 'A red fox at dawn', model: 'fixture/text-video', duration: 5, resolution: '720p', aspectRatio: '16:9', audio: false }` | `{"aspect_ratio":"16:9","audio":false,"duration":5,"model":"fixture/text-video","prompt":"A red fox at dawn","resolution":"720p"}` | `921a0277d5cc6840924c727a288f0b1b9c31157a0d9b939956a0068c0f6431b7` |

Other cases whose outcome differs: the same fields in another property order give the same value; `{ prompt, model: undefined }` equals `{ prompt }`; `audio: false` differs from no `audio`; a prompt with a trailing space differs; a changed model differs. Every result matches `^[0-9a-f]{64}$`.

## C3. The one active predicate (`shared/src/videos/active-jobs.ts`)

```ts
/** A fake `reserved` job stops being active when reserved more than this long ago. */
export const fakeReservationActiveMs = 60_000;
/** A fake `submitted` job stops being active this long after it was submitted. */
export const fakeSubmissionActiveMs = 5_000;
/** The SQL condition on `video_jobs` that a job is active at `now` (the injected clock's value, never the database's). */
export function activeVideoJob(now: Date): SQL; // SQL from drizzle-orm
```

It is, with the two cut-offs computed in JavaScript and passed as timestamp parameters:
`status = 'submit_unknown'`
`or (status = 'reserved' and (provider <> 'fake' or created_at >= now - 60 s))`
`or (status = 'submitted' and (provider <> 'fake' or submitted_at > now - 5 s))`.
So a fake job reserved exactly 60 s ago is still active and at 60.1 s is not; a fake job submitted 4.9 s ago is active and at 5.0 s is not. `rejected` and `completed` are never active. TASK-66.4 (key change) and TASK-66.5 (completer) reuse it. Cases (rows seeded through `db.insert(videoJobs)`, counted with `where(activeVideoJob(now))`): fake `reserved` at 60 s / 60.1 s; `openrouter` `reserved` at 1 hour (active); fake `submitted` at 4.9 s / 5.0 s; `openrouter` `submitted` at 1 hour (active); fake `submit_unknown` at 1 hour (active); `rejected`; `completed`.

## C4. The video job service (`shared/src/videos/video-jobs.ts`)

```ts
export interface VideoJobSettings { // the resolved settings, stored as `settings`; Milestone 3 adds the uploads
  mode: InputMode;                   // from ./capabilities.ts; 'text' in this Milestone
  frameImages: readonly FrameRole[]; // [] for text
  referenceImages: number;           // 0 for text
  duration: number;
  resolution: string;
  aspectRatio?: string;
  generateAudio: boolean;
}
export interface VideoJobReservation {
  userId: string;
  requestId: string;
  input: VideoRequestInput; // the fingerprint is computed from it; `prompt` is stored from it
  model: string;            // resolved by the caller
  settings: VideoJobSettings;
}
export type VideoJobReservationResult =
  | { outcome: 'reserved'; job: VideoJob }   // a new row, status 'reserved'
  | { outcome: 'existing'; job: VideoJob };  // the user's job with this request ID and fingerprint, in any state, unchanged
export interface VideoJobHookContext { userId: string; requestId: string }
/** Test-only. Production wiring never passes them; no setting enables them. Each runs inside the transaction. */
export interface VideoJobTestHooks {
  afterUserLock?: (context: VideoJobHookContext) => Promise<void>;
  afterCount?: (context: VideoJobHookContext) => Promise<void>;
}
export interface VideoJobService {
  /** Step 1: the user's job with this request ID and the same fingerprint, or null when the user has none. */
  lookup(userId: string, requestId: string, input: VideoRequestInput): Promise<VideoJob | null>;
  /** Step 4. */
  reserve(reservation: VideoJobReservation): Promise<VideoJobReservationResult>;
}
export function createVideoJobService(
  db: Database,
  options: {
    config: Pick<Config, 'mediaProvider' | 'generationLimitPerUser' | 'generationLimitTotal'>;
    now?: () => Date; // default () => new Date()
    hooks?: VideoJobTestHooks;
  },
): VideoJobService;
```

The service validates no input: request ID and prompt rules, model and settings are the caller's (TASK-66.6). Every statement filters on `userId` except the total count, so another user's request ID is never seen. Refusals, each thrown with `expose: true`:

| Refusal | Code | Status | Exact message |
|---|---|---|---|
| provider gate (C6) | `not_ready` | 503 | `Video generation through OpenRouter is not available yet. Nothing was reserved or submitted.` |
| unknown or revoked user | `unauthorized` | 401 | `Unknown or revoked user` (as `key-store.ts`) |
| same request ID, other fingerprint | `conflict` | 409 | `Request ID already has different inputs.` (as `fixture-jobs.ts`) |
| no key row, or a cleared key (`ciphertext` null) | `invalid_request` | 400 | `Set your OpenRouter key first. Nothing was reserved.` |
| user at `generationLimitPerUser` | `not_ready` | 429 | `At capacity: your limit of active video jobs (<n>) is reached. Nothing was reserved.` |
| all users at `generationLimitTotal` | `not_ready` | 429 | `At capacity: the service's limit of active video jobs (<n>) is reached. Nothing was reserved.` |

`lookup`: the gate (C6), then one select by `(user_id, request_id)`: no row gives `null`; a row with the same fingerprint gives it; another fingerprint throws the conflict. It does not check the user's status.

## C5. The reservation, one transaction

`reserve` runs the gate (C6), then `db.transaction(..., { isolationLevel: 'read committed' })`, in this order:

1. `select id from users where id = $userId and status = 'active' for update`; no row: the `unauthorized` refusal. Then `hooks.afterUserLock?.(context)`.
2. `select pg_advisory_xact_lock(71381656, 2)`: this service's key (uploads use `(71381656, 1)`).
3. `now = now()`, read once, here, and used for the count and `created_at`.
4. The second look-up, as `lookup` without the gate: same fingerprint returns `{ outcome: 'existing', job }` (before the key and the count, so an identical retry is never "at capacity"); another fingerprint throws the conflict.
5. `select revision, ciphertext from openrouter_keys where user_id = $userId`: no row, or `ciphertext` null, throws the no-key refusal.
6. Count the user's active jobs, then all users' (every provider), each `where activeVideoJob(now)` (C3). User's `>= generationLimitPerUser`: per-user refusal (checked first); else total `>= generationLimitTotal`: total refusal. Then `hooks.afterCount?.(context)`.
7. Insert `{ id: randomUUID(), userId, requestId, fingerprint: videoRequestFingerprint(input), provider: config.mediaProvider, status: 'reserved', keyRevision: <revision of step 5>, prompt: input.prompt, model, settings, providerJobId: null, rejection: null, createdAt: now, submittedAt: null, finishedAt: null }`, returning the row as `{ outcome: 'reserved', job }`.

A refusal at any step rolls the transaction back: no row. Nothing is sent to a provider. Facts this relies on, each to verify on PostgreSQL 18:

- F1. Read committed: each statement sees rows committed before that statement began, so step 4 and step 6, run after the locks, see the previous holder's committed insert (docs 13.2.1; under repeatable read the snapshot is the first statement's, which is why the level is named). To verify: S1 `begin isolation level read committed; select 1;`, S2 inserts and commits a `video_jobs` row, S1 `select count(*) from video_jobs;` counts it.
- F2. A transaction-level advisory lock is released at commit or rollback, and `(71381656, 2)` does not conflict with `(71381656, 1)` (docs 13.3.5, and "Advisory Lock Functions" in "System Administration Functions"). To verify: S1 `begin; select pg_advisory_xact_lock(71381656, 1);`, S2 `select pg_advisory_xact_lock(71381656, 2);` returns at once.

## C6. The provider gate

While `config.mediaProvider` is `openrouter`, `lookup` and `reserve` throw the gate refusal before any database statement: no look-up, no lock, no row, even when the user already has a matching job. The real `submitVideo` sends nothing yet (decision 19, MR1-2).

## C7. The test-only hooks and the forced interleaving

`afterUserLock` fires once the users row lock of step 1 is held, for an active user only; `afterCount` fires after step 6 found the request under both limits, just before the insert. Both are absent in production wiring: no file outside `shared/tests/` passes `hooks`.

How a test forces the interleaving (one support helper, C8): a barrier for N concurrent calls. Every hook arrival increments `arrived` and awaits one shared gate. A poller on its own connection runs, every 20 ms, `select count(*)::int from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and wait_event_type = 'Lock'`, and opens the gate once `arrived + waiting >= N`; later arrivals pass at once. With the locks, one call holds the hook while the others wait on a lock; without them, every call reaches its hook first, so all count before any insert. The test builds its own handle with enough connections: `connectDatabase(testConnectionConfig(url, 12))` on the `url` from `createTestDatabase()`, then `runMigrations`.

- F3. To verify: a session blocked in `pg_advisory_xact_lock(71381656, 2)` held by another open transaction shows `wait_event_type = 'Lock'`, `wait_event = 'advisory'`; a session blocked in `select ... from users where id = $1 for update` on a row another open transaction holds `for update` shows `wait_event_type = 'Lock'` (`wait_event` `transactionid` for the first waiter, `tuple` for later ones). Check: S1 `begin; select pg_advisory_xact_lock(71381656, 2);` (then likewise `select id from users where id = '<id>' for update;`), S2 the same statement, S3 `select wait_event_type, wait_event from pg_stat_activity where state = 'active' and pid <> pg_backend_pid();`.

**The locks removed**, for the recorded run of criterion 1: in `video-jobs.ts`, step 1 without `.for('update')` (a plain select) and step 2's `pg_advisory_xact_lock` statement deleted; nothing else. `video-job-concurrency.spec.ts` then fails: 10 users give 10 rows, one user's 3 give 3, and the 5 identical calls get `23505` errors.

## C8. Tests

New files:

- `shared/tests/unit/config-generation-limits.spec.ts`: C1's table, with `required` and `failureOf` from `tests/support/config.ts`.
- `shared/tests/unit/video-fingerprint.spec.ts`: C2's pinned values and cases.
- `shared/tests/integration/video-job-active.spec.ts`: C3's cases.
- `shared/tests/integration/video-job-reservation.spec.ts`, against PostgreSQL 18 (`createTestDatabase`), limits from `loadConfig(required)` unless stated: a new request is `reserved` with C5 step 7's values (`created_at` the injected clock's, `key_revision` the key row's, `provider` `fake`); `lookup` before (null) and after (the job), and with another prompt (conflict); a reserve with another prompt under the same ID (conflict, still one row); an identical reserve of a seeded `completed` job returns it as `existing`, unchanged; V12 (no key row; a key set then cleared through `createKeyStore`): the no-key refusal, no row; V16: users A and B, one request ID, other prompts: B's `lookup` is null, each `reserve` gives its own job, each `lookup` returns only its own; a revoked user and an unknown user ID: `unauthorized`, no row; the per-user refusal (a seeded active job) and the total refusal (limits 2 and 3, three other users' active jobs seeded), each with its message and no new row; an inactive job (a fake `reserved` at 61 s) does not count; C6 with `mediaProvider: 'openrouter'`: `reserve` and `lookup` refused with the gate error, no row, also for a seeded matching job.
- `shared/tests/integration/video-job-concurrency.spec.ts`, settings at their defaults (`loadConfig(required)`), each case through C7's barrier: V2, 10 users each with a key, 10 concurrent `reserve`s held at `afterCount`: exactly 5 `reserved`, 5 rows, the other 5 rejected with the total refusal; one user, 3 concurrent `reserve`s with 3 request IDs held at `afterCount`: exactly 1 `reserved`, 2 per-user refusals; V4 text, 5 concurrent identical `reserve`s held at `afterUserLock`: one `reserved`, four `existing`, one job ID, one row. In each, every call settles within the test's timeout, and none rejects with SQLSTATE `40P01` (read with `pgErrorCode`).
- Shared support, new `shared/tests/support/video-jobs.ts`: a user with a stored synthetic key (`createUserService(db).create`, `createKeyStore(...).change(userId, 'initial', 'sk-or-v1-fixture...')`), a text `VideoJobReservation` builder, a `seedVideoJob(db, overrides)` that writes a row satisfying TASK-66.1 C3 for each status, and C7's barrier with its poller.

Existing tests: `shared/tests/unit/config.spec.ts` "applies fixture-safe defaults" gains exactly two entries in its expected object, `generationLimitPerUser: 1` and `generationLimitTotal: 5`, and no other change. Every other file of `pnpm test` and `pnpm run test:integration` in `shared/` passes unchanged, among them `config-storage.spec.ts`, `key-store.spec.ts`, `upload-lifecycle.spec.ts`, `video-jobs-schema.spec.ts` and `fixture-jobs.spec.ts`. `tests/support/config.ts` needs no change.

## Criteria traced

- #1 V2: C5 (lock order, F1, F2), C7 (hooks, barrier, F3, the locks removed); `video-job-concurrency.spec.ts`.
- #2 V3: C1; `config-generation-limits.spec.ts`.
- #3 V12: C4 (no-key refusal), C5 step 5; `video-job-reservation.spec.ts`.
- #4 V16: C4 (`lookup`, user filter), C5 step 4; `video-job-reservation.spec.ts`.
- #5 V4 text and the gate: C2, C4, C5 step 4, C6; the identical and conflict cases in both integration files, the gate in `video-job-reservation.spec.ts`.

## Examination (Team lead, 2026-12-12)

Approved as drafted, with these additions:

- F1, F2 and F3 were run by the Team lead on PostgreSQL 18.7 and hold as written: a read committed transaction counted a row committed after its first statement and a repeatable read one did not; advisory key `(71381656, 1)` held by one session did not block another key; a session waiting on the advisory lock showed `Lock | advisory`, the first waiter on a `FOR UPDATE` row `Lock | transactionid`, a later one `Lock | tuple`.
- The Tester makes the one allowed edit to `shared/tests/unit/config.spec.ts` (C8).
- C2's two pinned fingerprints were recomputed and match.

Task Check (Team lead, 2026-12-12). Referee Rounds: 1, green (joined work 4f9ea9a on the local branch task-66.2-referee). The Team lead's own run on the Milestone's branch after the squash: format no fixes; lint passed (119 files, 112 rules, 5 planted violations reported); typecheck passed; pnpm test 1027 of 1027 (26 files); test:integration 318 of 318 (23 files) on PostgreSQL 18.7.

The locks removed (criterion 1): in a throwaway copy of video-jobs.ts, step 1 without .for('update') and the pg_advisory_xact_lock statement deleted, nothing else; then tests/integration/video-job-concurrency.spec.ts, run once: 3 of 3 failed, by assertion and in under a second. 10 users gave 10 reserved (5 expected); one user's 3 requests gave 3 reserved (1 expected); the 5 identical calls gave one job and 4 errors with SQLSTATE 23505 (4 existing expected). The file was restored, and with the locks the same file passes, 4 runs of 4.

Beyond the contract's list, the Tester added tests/integration/video-job-support.spec.ts: tests of the shared test support (seedVideoJob and the barrier).
<!-- SECTION:NOTES:END -->
