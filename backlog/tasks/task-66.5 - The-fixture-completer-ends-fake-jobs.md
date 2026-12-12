---
id: TASK-66.5
title: The fixture completer ends fake jobs
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:46Z'
updated_date: '2026-12-12T02:33:46Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.3
parent_task_id: TASK-66
ordinal: 166000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 2 (TASK-66), spec section 4.2, The fixture completer. In fake mode only, inside the reservation before the count and on each job read: a fake job submitted 5 or more seconds ago becomes completed; a fake job still reserved more than 60 seconds after it was created becomes rejected with interrupted, and its uploads are released as consumed in the same transaction, so releaseConsumed takes a transaction. The times are the row's own against the injected clock, which createService takes. It never touches an openrouter job. Files: the video_jobs service under shared/src/videos/, shared/src/uploads/service.ts, shared/src/service.ts; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: releaseConsumed's signature, which Milestone 3 uses for steps 5 to 8, and what createService takes and returns. 2 yes: it ends jobs and releases their uploads for deletion, and it frees the slot that gates a submission. 3 no. 4 yes, but 1 and 2 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 V13 (spec 5), completion: a fake job is completed 5 seconds after acceptance, which frees the slot. Proof: integration with the injected clock at 4.9 seconds (still submitted, a new request at capacity) and at 5.0 seconds (completed with finished_at, a new request reserved)
- [x] #2 V13 (spec 5), interruption: a fake job reserved over 60 seconds is rejected with interrupted, and its uploads are released as consumed in the same transaction. Proof: integration with a seeded fake reserved job that holds a claimed upload, the clock at 60 seconds (unchanged) and at 60.1 seconds (rejected, finished_at set, the upload consumed with cleanup_after set)
- [x] #3 V13 (spec 5), real jobs: an openrouter job is never moved. Proof: integration: openrouter jobs seeded submitted and reserved stay so, whatever the clock
- [x] #4 V14 (spec 5): a fake job accepted before a restart is completed after it, and the slot freed. Proof: integration: build the service with createService, accept a job, close it, build it again on the same database with the clock moved 5 seconds; the job is completed and a new request is accepted
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit ac2c2e6 on task-66-fake-text-video-jobs, 2026-12-12T02:09:53Z.

Task Contract, approved by the Team lead:

# Task Contract: TASK-66.5, The fixture completer ends fake jobs

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2 "States", "What `generate_video` does" step 4.3 and the paragraph after step 8, "The fixture completer"; section 5 rows V13, V14.
Earlier clauses cited (context, no new tests unless changed below): TASK-66.1 C3 (the row checks: `completed` keeps `provider_job_id` and `submitted_at`; `rejected` needs `rejection`; both need `finished_at`); TASK-66.2 C3 (`activeVideoJob`, `fakeReservationActiveMs`, `fakeSubmissionActiveMs`), C5 (the reservation's order), C6 (the provider gate), C7 (hooks); TASK-66.3 C4 (the factory's options), C5 (`start`, `settle`, step 5: a guarded write that matches no row returns the row as it stands); TASK-66.4 C1 (`hasActiveVideoJobs`), C3 (the key store's wiring).
Files: new `shared/src/videos/fixture-completer.ts`; `shared/src/videos/video-jobs.ts`, `shared/src/uploads/service.ts`, `shared/src/service.ts`; tests under `shared/tests/`. Not in this Task: any MCP tool, the app's use of the job service (TASK-66.6), a timer or background loop, a real job claiming an upload (Milestone 3).

## C1. The uploads' release by claim (`shared/src/uploads/service.ts`)

```ts
import type { DatabaseTransaction } from '../db/client.ts';
// added to UploadService, beside releaseConsumed (which is unchanged):
  /**
   * Releases as consumed every upload `userId` owns that is claimed by `claimId` and not yet consumed, on the
   * caller's transaction, at the caller's `at`. Returns how many it released; 0 is not an error.
   */
  releaseClaimConsumed(userId: string, claimId: string, at: Date, tx: DatabaseTransaction): Promise<number>;
```

One statement on `tx`: `update uploads set consumed_at = $at, cleanup_after = $at where user_id = $userId and claim_id = $claimId and consumed_at is null`; the result is its row count. "Released as consumed" writes exactly what `releaseConsumed` writes (`consumed_at` and `cleanup_after`, both the same instant, so the next `cleanup` reclaims the bytes); `claim_id` stays. Like `releaseConsumed` it does not filter on the storage target and reads no bytes. The instant is the caller's, never the upload service's own `now()`: the caller writes the job's state at that same instant in that same transaction (the completer here; Milestone 3's steps 5 to 8 through `settle`). It opens no transaction, so a rollback of `tx` undoes it. `releaseConsumed`'s signature and behaviour, and every existing caller and test of it, are unchanged.

| Case | Outcome |
|---|---|
| two uploads of the user claimed by `claimId` | returns 2; both `consumed_at` = `cleanup_after` = `at` |
| an upload claimed by another claim; another user's upload claimed by the same `claimId` value; an unclaimed upload | untouched |
| called again for the same claim | returns 0; the first `at` stays |
| `tx` rolled back after the call | nothing released |

## C2. The completer (`shared/src/videos/fixture-completer.ts`)

```ts
export type FixtureCompleterUploads = Pick<UploadService, 'releaseClaimConsumed'>;
export interface FixtureCompletion { completed: string[]; interrupted: string[] } // the IDs it moved
/** Ends the fake jobs that are no longer active at `at`, every user's. Runs on `tx`; reads no clock itself. */
export function completeFixtureJobs(
  tx: DatabaseTransaction, at: Date, uploads: FixtureCompleterUploads,
): Promise<FixtureCompletion>;
```

Two guarded statements on `tx`, in this order, each over every matching row of every user, with no `user_id` filter:

1. **Complete:** `update video_jobs set status = 'completed', finished_at = $at where provider = 'fake' and status = 'submitted' and not activeVideoJob(at) returning id`. `provider_job_id` and `submitted_at` stay.
2. **Interrupt:** `update video_jobs set status = 'rejected', rejection = 'interrupted', finished_at = $at where provider = 'fake' and status = 'reserved' and not activeVideoJob(at) returning id, user_id`; then, for each returned row, `uploads.releaseClaimConsumed(row.user_id, row.id, at, tx)` (a job's ID is the claim ID of its uploads).

`finished_at` is `at` in both, the value the caller read from its clock once. Nothing else is written. A throw from any step rejects with that same error, and the caller's transaction rolls back: no job moved without its uploads released, and none released without its job moved.

**No drift.** The completer's only time condition is `not activeVideoJob(at)` (TASK-66.2 C3): it names neither constant and computes no cut-off, so there is no third definition. `not` is never null there: `provider`, `status` and `created_at` are not null, and `submitted_at` is not null for `submitted` (TASK-66.1 C3). So for a `fake` job in `reserved` or `submitted`, the predicate calls it inactive at `at` exactly when the completer moves it at `at`: a submitted job at 5.0 s and a reserved job at 60.1 s move; at 4.9 s and at 60 s nothing moves. `submit_unknown`, `rejected` and `completed` rows and every `openrouter` row are never matched, whatever their age.

## C3. Where it runs (`shared/src/videos/video-jobs.ts`)

Only in the two places below, and only when `config.mediaProvider === 'fake'`. It has no timer and no loop.

**In the reservation.** TASK-66.2 C5 gains step 3b, after step 3 (`at = now()`, read once, after the advisory lock) and before step 4: `await completeFixtureJobs(tx, at, uploads)`. Then step 4's look-up returns an `existing` job as it stands after the completer (a fake job submitted 5 s before `at` comes back `completed`), and step 6's counts count what it left. This covers `start` (its step 1 is `reserve`, so its `existing` is the row after the completer).

**On a job read.** `lookup` becomes, after the gate: one `db.transaction(..., { isolationLevel: 'read committed' })` that takes `select pg_advisory_xact_lock(71381656, 2)`, reads `at = now()` once, runs `completeFixtureJobs(tx, at, uploads)`, then the select by `(user_id, request_id)` of TASK-66.2 C4 on `tx`; it commits and returns that row (the job after the completer), `null`, or throws the conflict. No `users` row lock; the user's status is still not checked. When the provider is not `fake` (unreachable behind the gate today) `lookup` stays the single select.

## C4. Two at once: no deadlock, no double move

- **Completer and completer.** Every run holds `pg_advisory_xact_lock(71381656, 2)` (C3, in both places), so two never run at once. Known: TASK-66.2 F2 and F3, verified.
- **Completer and `settle`.** Each moves a job only by an update guarded on its status, so of two moves of one job the first to commit wins and the other updates 0 rows: under read committed, an update that waited on a row re-checks its whole `where` on the new version (docs 13.2.1). The completer second: the job is now `submitted` or `rejected`, so step 2 skips it; `settle` second: TASK-66.3 C5 step 5 returns the row as it stands, with no error and no second write.
- **No cycle.** `settle` is one statement on one row and holds no other lock while waiting. A key change's active-jobs query is a plain select, which never waits on a row lock. The upload cleanup locks only rows with `cleanup_after <= tick` (`skip locked`), and an upload claimed and not consumed has `cleanup_after` null, so it never holds a row the completer releases.
- F1, verified on PostgreSQL 18.7 by the writer of this contract; to verify: S1 `begin; update video_jobs set status = 'submitted', provider_job_id = 'x', submitted_at = $now where id = $id and status = 'reserved';` S2 runs C2 step 2's statement for the same `at` (it waits); S1 `commit;` S2 returns 0 rows.
- F2, verified the same way; to verify: while S1 holds that update open, S2 `select status from video_jobs where id = $id;` returns at once, with the old status.

## C5. `createService` (`shared/src/service.ts`)

```ts
export interface ServiceResources {
  // logger, database, fetch, uploadObjects: unchanged
  /** The clock every service reads. The real one unless a test injects one. */
  now?: () => Date;
}
// returns { app, uploads, videoJobs }, videoJobs: VideoJobService
```

One `now = resources.now ?? (() => new Date())`, passed to: `createUploadService` (its `now` option, beside the existing two); the key store's `hasActiveVideoJobs(now)`, replacing `() => new Date()`; and the job service. The key store and the OpenRouter client are built once and the same instances go to `createApp` and to `createVideoJobService(database.db, { config, openRouter: <the selected client>, keyStore: <the key store>, uploads: <the upload service>, now })`, with no `hooks`. The app and `main.ts` do not use `videoJobs` yet (TASK-66.6); `main.ts` is unchanged. Nothing else changes. That the key store gets this clock is checked by reading the diff.

## C6. The restart (V14)

`createService` holds no state of its own: no timer, no connection of its own, nothing in memory a job depends on. "Closing" a service is dropping the returned object; the database handle is the test's and stays open. A job lives only in its row, and the completer reads the row's own times against the clock, so a second service on the same database sees it as the first left it.

## C7. Changes to earlier clauses

- TASK-66.2 C5: step 3b inserted (C3). Steps 1 to 3 and 4 to 7 unchanged.
- TASK-66.2 C4, the `lookup` paragraph: replaced by C3's "On a job read".
- TASK-66.3 C4: `createVideoJobService`'s options gain a **required** `uploads: Pick<UploadService, 'releaseClaimConsumed'>`, so no wiring can end a job and leave its uploads claimed by omission. The other options are unchanged.
- TASK-66.4 C3: `hasActiveVideoJobs(() => new Date())` becomes `hasActiveVideoJobs(now)` (C5).

## C8. Tests

New files (PostgreSQL 18, `createTestDatabase`; the fake provider; synthetic keys and images):

- `shared/tests/integration/upload-release-claim.spec.ts`: C1's table.
- `shared/tests/integration/fixture-completer.spec.ts`, one service built with `createVideoJobService` and a mutable clock `T + offset`, `loadConfig(required)`, `videoKeyStore(db)`, `videoUploads(db, { now })`; each case starts with no jobs; a seeded job that `lookup` reads carries the fingerprint and prompt of the input it is read with:
  - completion (V13): `start` at `T` gives `submitted`; at `T + 4.9 s` `lookup` gives it `submitted` and `start` of a new request ID is refused `perUserLimit(1)`; at `T + 5.0 s` `start` of a new request ID is `created`, and `lookup` gives the first `completed` with `finishedAt` `T + 5.0 s` and its `providerJobId` and `submittedAt` unchanged. Separately: at `T + 5.0 s` `lookup` alone completes it; an identical `start` at `T + 5.0 s` returns `existing` with the job `completed`.
  - interruption (V13): a fake `reserved` job seeded at `T` holding one upload (`seedClaimedUpload`); at `T + 60 s` `lookup` gives it `reserved` and the upload still claimed (`consumed_at` and `cleanup_after` null); at `T + 60.1 s` `lookup` gives `rejected`, `interrupted`, `finishedAt` `T + 60.1 s`, and the upload has `consumed_at` = `cleanup_after` = `T + 60.1 s`, `claim_id` the job's ID. Another upload claimed by an active job stays claimed.
  - every user: user A's stale fake jobs (one `reserved` at `T - 60.1 s`, one `submitted` at `T - 5 s`) are moved by user B's `start` at `T`.
  - one transaction: a service whose `uploads.releaseClaimConsumed` rejects with an error: `lookup` at `T + 60.1 s` rejects with that same instance, and the job is still `reserved`.
  - real jobs: `openrouter` jobs seeded `submitted` (`submittedAt` `T - 1 h`) and `reserved` (`createdAt` `T - 1 h`); `lookup` and `start` at `T`: both rows unchanged.
  - fake mode only: under `mediaProvider: 'openrouter'`, `lookup` and `reserve` throw the gate refusal and a stale fake `reserved` row stays `reserved`.
  - no drift: fake `reserved` rows at `T - 60 s`, `T - 60.1 s` and fake `submitted` at `T - 4.9 s`, `T - 5.0 s`; after a `lookup` at `T`, no fake `reserved` or `submitted` row is matched by `not activeVideoJob(T)`, and exactly the 60.1 s and 5.0 s rows moved.
- `shared/tests/integration/service-restart.spec.ts` (V14): `createService(loadConfig(required), { logger, database: handle, now: () => T })`; a user from `createUserWithKey`; `videoJobs.start(textReservation(userId, 'before-restart'))` is `created`, `submitted`; a new request ID is refused `perUserLimit(1)`. Drop that service; build another on the same handle with `now: () => T + 5 s`; its `videoJobs.lookup` gives the job `completed` with `finishedAt` `T + 5 s`, and `start(textReservation(userId, 'after-restart'))` is `created`. Also: `uploads.issueGrant` on a built service returns `expiresAt` `T + 10 min` (the clock reaches the upload service).

The support module `shared/tests/support/video-jobs.ts` gains:
- `videoUploads(db, options: { now?: () => Date } = {}): UploadService`: `createUploadService(db, createFakeUploadObjectStore(), { now })`, the real clock unless given.
- `seedClaimedUpload(db, uploads, { userId, claimId }): Promise<UploadMetadata>`: reads the user's `token_hash`, `issueGrant`, `saveUpload` of a small synthetic PNG (role `reference`), then `claim(userId, reference, claimId)`, all at `uploads`' clock.

Allowed edits to existing files, each only this:
- each `createVideoJobService` call gains `uploads: videoUploads(<its db>)` and the import, in `video-job-reservation.spec.ts`, `video-job-concurrency.spec.ts`, `video-job-submission.spec.ts`, `video-job-retry.spec.ts` and `key-change-active-jobs.spec.ts`;
- `shared/tests/support/app.ts`: `stubUploads` gains `releaseClaimConsumed: unused`.

No expectation of an existing test changes. Read against this contract: `video-job-reservation.spec.ts` "does not count an inactive job toward the limit" now interrupts its 61 s row, and still sees 2 rows and `reserved`; every other seeded fake row in those files is active at its service's clock, and `key-change-active-jobs.spec.ts`'s forced orders each use a database of their own. Every other file of `pnpm test` and `pnpm run test:integration` in `shared/` passes unchanged, among them `upload-lifecycle.spec.ts`, `video-job-active.spec.ts`, `video-job-support.spec.ts`, `service.spec.ts` and `service-info-storage.spec.ts`. Until the branches are joined, the Implementer's worktree fails `typecheck` in exactly the six files above.

## Criteria traced

- #1 V13 completion: C2 step 1, C3 (both places), C2 "No drift"; `fixture-completer.spec.ts`.
- #2 V13 interruption: C1, C2 step 2 and its one transaction, C4; `upload-release-claim.spec.ts`, `fixture-completer.spec.ts`.
- #3 V13 real jobs: C2 (`provider = 'fake'`), C3 (fake mode only); `fixture-completer.spec.ts`.
- #4 V14: C5, C6; `service-restart.spec.ts`.

## Examination (Team lead, 2026-12-12)

Approved as drafted, with these additions:

- F1 and F2 were run again by the Team lead on PostgreSQL 18.7 and hold: the completer's guarded update, with `not (active)`, waited on a concurrent move to `submitted` and then updated 0 rows; a plain select of the held row returned at once with the old status.
- `DatabaseTransaction` is exported by `shared/src/db/client.ts` (checked).
- `readClaimed` holds a `FOR SHARE` lock on one upload row while it reads storage, and no other lock: a release that meets it waits and cannot form a cycle.
- The Tester makes the allowed edits to the six existing files (C8). Until the branches are joined, the Implementer's worktree fails `typecheck` in exactly those files.
- A job read now waits behind a reservation in progress (the advisory lock) and writes: TASK-66.6's tool is built on that.

Task Check (Team lead, 2026-12-12). Referee Rounds: 1, green (joined work cc33d4e on the local branch task-66.5-referee; the whole integration suite run twice, no flake). The Team lead's own run on the Milestone's branch after the squash: format no fixes; lint passed (131 files, 112 rules, 5 planted violations reported); typecheck passed; pnpm test 1070 of 1070 (28 files); test:integration 388 of 388 (31 files) on PostgreSQL 18.7.

Beyond the contract's list, the Tester added tests/integration/complete-fixture-jobs.spec.ts (the completer called directly), tests/integration/fixture-completer-support.spec.ts (the support module's new helpers, with seedUpload and waitForLockWaiters beside the two the contract names), and three tests of a read beside other writers. Not tested, by the Tester's report: the order of the completer's two statements (no job matches both), and that the key store gets the service's clock (read in the diff by the Referee and the Team lead).
<!-- SECTION:NOTES:END -->
