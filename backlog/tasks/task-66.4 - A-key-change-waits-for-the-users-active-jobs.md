---
id: TASK-66.4
title: A key change waits for the user's active jobs
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:45Z'
updated_date: '2026-12-12T02:09:49Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.2
parent_task_id: TASK-66
ordinal: 165000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 2 (TASK-66), spec section 4.2, The key-revision lock. noActiveJobs is replaced by a query over the user's active jobs, by the same active predicate the limits use, inside the key change's transaction after its users row lock, in both providers. A test-only hook holds a key change after its row lock. Files: shared/src/openrouter/key-store.ts, shared/src/service.ts, the video_jobs service under shared/src/videos/; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: it changes what the key store is built with, and the predicate the video_jobs service gives it. 2 yes: it decides when a user's stored credential may change. 3 yes: the active_jobs refusal is what the settings page's caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 V11 (spec 5), the states: a set, a replace and a clear are each refused with active_jobs while the user has a job reserved, submitted or submit_unknown, in both providers, and allowed once a fake job was submitted 5 or more seconds ago. Proof: a new integration test file against PostgreSQL 18, with jobs seeded in each state and the injected clock
- [x] #2 V11 (spec 5), the concurrency: a concurrent reservation and key change serialize, in both orders, each forced by a test-only hook released once the other side is seen waiting on a lock (pg_stat_activity): the reservation held after its row lock ends with the job under the old revision and the change refused; the key change held after its row lock ends with the change applied and the job under the new revision. Proof: the same file; run once with the key change's lock removed, where it must fail, and that run recorded in the Task's entry
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit da2e1e3 on task-66-fake-text-video-jobs, 2026-12-12T01:48:14Z.

Task Contract, approved by the Team lead:

# Task Contract: TASK-66.4, A key change waits for the user's active jobs

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2 "States" (Active) and "The key-revision lock"; section 5 row V11.
Earlier clauses cited (context, no new tests): TASK-66.2 C3 (`activeVideoJob(now)`), C4 (`createVideoJobService`, `VideoJobTestHooks`, `reserve`), C5 (the reservation's order: the `users` row `FOR UPDATE` first), C7 (`afterUserLock`, the barrier); TASK-66.3 C4 (the required `openRouter` and `keyStore` options). `start` (TASK-66.3 C5) is not used by this Task's tests.
Files: `shared/src/openrouter/key-store.ts`, `shared/src/service.ts`, `shared/src/videos/active-jobs.ts`; tests under `shared/tests/`. Not in this Task: a `createService` clock option and the fixture completer (TASK-66.5), the tool (TASK-66.6).

## C1. The query (`shared/src/videos/active-jobs.ts`)

```ts
import type { HasActiveJobs } from '../openrouter/key-store.ts'; // (tx, userId) => Promise<boolean>, unchanged
/** Whether the user has a video job that is active at `now()`, in any provider. Runs on the key change's transaction. */
export function hasActiveVideoJobs(now: () => Date): HasActiveJobs;
```

Each call of the returned function reads `now()` exactly once, then runs one select on the `tx` it is given: `video_jobs` where `user_id = $userId and activeVideoJob(<that value>)` (TASK-66.2 C3), `limit 1`; it answers `true` when a row is found. No filter on `provider`: `fake` and `openrouter` jobs count alike. It writes nothing and takes no lock of its own. `key-store.ts` does not import from `shared/src/videos/` (no import cycle). This is the only definition of "active" the key change uses; no second one is written.

## C2. `noActiveJobs` is removed

`noActiveJobs` and its doc comment are deleted from `key-store.ts`; nothing in `shared/src` exports a check that always answers `false`. Every `createKeyStore` caller passes a real query or, in tests, a stand-in of its own. `HasActiveJobs`'s doc comment says "video jobs" instead of "OpenRouter jobs"; its type is unchanged. The allowed edits to existing test files are in C9.

## C3. The wiring (`shared/src/service.ts`)

`createKeyStore(database.db, { encryptionSecret: config.openrouterKeyEncryptionSecret, hasActiveJobs: hasActiveVideoJobs(() => new Date()) })`, and no `hooks`. `() => new Date()` is the one value TASK-66.5 replaces with `createService`'s clock option. Nothing else in `service.ts` changes.

## C4. The key change's test-only hook (`shared/src/openrouter/key-store.ts`)

```ts
export interface KeyChangeHookContext { userId: string }
/** Test-only. Production wiring never passes it; no setting enables it. Runs inside the change's transaction. */
export interface KeyStoreTestHooks {
  afterUserLock?: (context: KeyChangeHookContext) => Promise<void>;
}
export function createKeyStore(
  db: Database,
  options: { encryptionSecret: string; hasActiveJobs: HasActiveJobs; hooks?: KeyStoreTestHooks },
): KeyStore;
```

`afterUserLock` is awaited in `change` once the `users` row select of step 1 (C5) has returned a row (an active user), before the revision is read; for an unknown or revoked user it is not called. A rejection from it rolls the change back and `change` rejects with it. `status`, `readCurrent` and `readForJob` never call it. No file outside `shared/tests/` passes `hooks`.

## C5. `change`: the order and the refusal (unchanged except the hook and the named level)

`change` runs `db.transaction(..., { isolationLevel: 'read committed' })` (named, as the reservation's is, so a statement after a lock wait sees what the holder committed whatever the server default), in this order:

1. `select id from users where id = $userId and status = 'active' for update`; no row: `AppError('unauthorized', 'Unknown or revoked user', { status: 401, expose: true })`. Then `hooks.afterUserLock?.({ userId })`.
2. Read the key row; its revision (`initial` when there is none) differs from `expectedRevision`: the existing `stale_revision` refusal (409), unchanged.
3. `await options.hasActiveJobs(tx, userId)` is `true`: the existing refusal, unchanged: `AppError('active_jobs', 'The OpenRouter key cannot change while video jobs are active', { status: 409, expose: true })`. It applies alike to a set (`apiKey` given, no stored key), a replace (`apiKey` given, a stored key) and a clear (`apiKey` null). The key row is not written.
4. The upsert under a new revision, unchanged.

The key change takes no advisory lock. A refusal at any step leaves the key row as it was.

## C6. Which states block (criterion 1)

What decides the outcome is whether the user has a job active at the key store's clock; the kind of change and the job's provider only reach the same check. TASK-66.2 C3 already pins the predicate's boundaries, so these cases are enough, each with the key store's clock fixed at `T` (via `videoKeyStore(db, { now })`, C9) and rows seeded with `seedVideoJob` relative to `T`:

| # | Change | The user's jobs | Outcome |
|---|---|---|---|
| 1 | set (no key row, `initial`) | fake `reserved`, created `T` | `active_jobs` |
| 2 | replace | fake `submitted`, submitted `T - 4.9 s` | `active_jobs` |
| 3 | clear | fake `submit_unknown`, created `T - 1 h` | `active_jobs` |
| 4 | clear | `openrouter` `reserved`, created `T - 1 h` | `active_jobs` |
| 5 | set | `openrouter` `submitted`, submitted `T - 1 h` | `active_jobs` |
| 6 | replace | `openrouter` `submit_unknown`, created `T - 1 h` | `active_jobs` |
| 7 | replace | fake `submitted`, submitted `T - 5.0 s` | applied |
| 8 | clear | fake `reserved`, created `T - 60.1 s` | applied |
| 9 | set | one `rejected` and one `completed` (fake), created `T` | applied |
| 10 | replace | none; another user has a fake `reserved` created `T` | applied |
| 11 | replace | fake `submitted` at `S`; clock `S + 4.9 s`, then the same store with the clock moved to `S + 5.0 s` | `active_jobs`, then applied (the clock is read at each call) |
| 12 | replace with a stale revision | fake `reserved`, created `T` | `stale_revision` (the revision check comes first) |

Each refusal asserts exactly C5's fields (`activeJobsRefusal`, C9) and that the key status (revision, `configured`, `lastFour`) is as before. Each applied change returns a new revision, which `status` then shows. No fixture completer runs: a seeded row stays as seeded, and only the predicate lets 7 to 9 through. The hook: a revoked user and an unknown user ID are refused `unauthorized` and the hook is not called; for an active user it is called once with `{ userId }`, also when the change is then refused `stale_revision`.

## C7. The two forced orders (criterion 2)

Each test: `createTestDatabase()` (its handle's 4 connections are enough: two open transactions, plus the barrier's own `pg.Client` on `url`), `runMigrations`, one user from `createUserWithKey` (revision `R0`), one shared fixed clock `T` passed as `now` to both `createVideoJobService` (with `loadConfig(required)` settings, `openRouter: createFakeOpenRouterClient()`, `keyStore: videoKeyStore(db)`) and `videoKeyStore(db, { now })`. The reservation is `reserve(textReservation(userId, <id>))`; the key change is a replace, `change(userId, R0, <another synthetic key>)`. One `createLockBarrier(url, 2)`; only the held side gets `barrier.arrive` as its `afterUserLock`; the other side gets no hook. The held side is started first; the other side is started only after `waitForArrivals(barrier, 1)` (C9), so it is the one that meets the row lock. Both are awaited with `Promise.allSettled`, and the barrier is closed in `finally`.

| Order | Held at its hook | The other side | Ends with |
|---|---|---|---|
| A | the reservation | the key change, waits on the `users` row | `reserve` gives `reserved` with `keyRevision` `R0`; `change` rejects with `activeJobsRefusal`; the key status is still `R0` |
| B | the key change | the reservation, waits on the `users` row | `change` resolves with a revision `R1 != R0`; `reserve` gives `reserved` with `keyRevision` `R1` |

In both: one `video_jobs` row for the user; its `key_revision` equals the key store's current revision and `readForJob(userId, job.keyRevision)` is not null (never a job under a revision that no longer exists); no rejection carries SQLSTATE `40P01` (read with `pgErrorCode`).

Facts (known, checked by the Team lead on PostgreSQL 18): a session waiting on a row held `FOR UPDATE` shows `wait_event_type = 'Lock'`; under read committed a statement after the wait sees what the holder committed (order A's active-jobs query sees the job; order B's key read sees `R1`). C5 names the level, so neither depends on the server's default. No other database fact is relied on.

**The key change's lock removed**, for the run recorded in the Task's entry: in `key-store.ts`, `change`'s step 1 select without its `.for('update')` (the statement ends at its `.where(...)`); nothing else, the hook still fires after it. Then, in the new file, C6's cases pass and both order tests fail, each within the barrier's 10 s timeout and the 30 s test timeout:
- A: the change takes no lock, its active-jobs query runs before the job exists, and it is applied: the assertion that it is refused fails (and if its write waits on a lock the barrier opens, the job is written under `R0` and the revision assertion fails too).
- B: the reservation takes the row at once and writes the job under `R0`; the barrier never sees a waiter, so the key change's hook rejects with `Barrier for 2 calls did not open within 10000 ms: ...`, and the assertion that the change resolves fails.

## C8. Production paths

After this Task every `createKeyStore` call in `shared/src` passes `hasActiveVideoJobs`, and none passes `hooks`, so no production path can skip the check or hold a change. This is checked by reading the diff, not by a test.

## C9. Tests

New file: `shared/tests/integration/key-change-active-jobs.spec.ts` (PostgreSQL 18, `createTestDatabase`): C6's cases and hook cases, and C7's two orders.

The support module `shared/tests/support/video-jobs.ts`:
- `videoKeyStore(db, options: { now?: () => Date; hooks?: KeyStoreTestHooks } = {})` builds `createKeyStore` with `hasActiveJobs: hasActiveVideoJobs(options.now ?? (() => new Date()))` and the hooks when given. Its existing callers pass no options and are unchanged.
- `activeJobsRefusal`: `{ code: 'active_jobs', status: 409, expose: true, message: 'The OpenRouter key cannot change while video jobs are active' }`, for `expectRefusal`.
- `LockBarrier.arrive`'s parameter type widens from `VideoJobHookContext` to `{ userId: string }`, so one barrier serves both hooks; its behaviour is unchanged.
- `waitForArrivals(barrier: LockBarrier, count: number, options?: { timeoutMs?: number; pollMs?: number }): Promise<void>` (defaults 10 000 and 10 ms): resolves once `barrier.arrivals() >= count`; otherwise rejects with `Barrier: <arrivals> of <count> arrivals within <timeoutMs> ms`. Its two cases (resolves; rejects with that message) go in `video-job-support.spec.ts`, added to it, nothing else in it changed.

Allowed edits to existing files, each only this: the import of `noActiveJobs` from `key-store.ts` is dropped, `hasActiveVideoJobs` is imported from `src/videos/active-jobs.ts`, and each `hasActiveJobs: noActiveJobs` becomes `hasActiveJobs: hasActiveVideoJobs(() => new Date())`:
- `shared/tests/integration/key-store.spec.ts` (three uses: the shared store, "fails closed when the encryption secret changes", "refuses to start with a secret that is not 32 bytes");
- `shared/tests/integration/key-tools.spec.ts` (two uses);
- `shared/tests/integration/settings-page.spec.ts` (one use; its `async () => true` stand-in stays);
- `shared/tests/support/video-jobs.ts` (in `videoKeyStore`, as above).

The injected `HasActiveJobs` tests of `key-store.spec.ts` (inside the transaction; the race of two changes) and `settings-page.spec.ts`'s "refuses a change while a video is in progress" pass unchanged. Every other file of `pnpm test` and `pnpm run test:integration` in `shared/` passes unchanged, among them `video-job-reservation.spec.ts` (its key changes come before any job is seeded), `video-job-concurrency.spec.ts`, `video-job-submission.spec.ts`, `video-job-retry.spec.ts` and `video-job-active.spec.ts`. Until the branches are joined, the Implementer's worktree fails `typecheck` in exactly the four files above, for the removed export.

## Changes to earlier clauses

None of TASK-66.1 to 66.3. `noActiveJobs` came from TASK-6, before this batch; C2 removes it.

## Criteria traced

- #1 V11, the states: C1, C2, C5 steps 2 and 3, C6; `key-change-active-jobs.spec.ts`.
- #2 V11, the concurrency: C4 (the hook), C5 step 1 and the named level, C7 (both orders, the lock removed), C9 (barrier changes, `waitForArrivals`); `key-change-active-jobs.spec.ts`.

## Examination (Team lead, 2026-12-12)

Approved as drafted, with these additions:

- The named isolation level in `change` (C5) is accepted: it is the level the server already defaults to, and naming it makes order A independent of that default.
- The Tester makes the allowed edits to the existing test files and the support module (C9). Until the branches are joined, the Implementer's worktree fails `typecheck` in exactly those four files, and a test file that imports `noActiveJobs`, directly or through the support module, may fail there for that reason alone.
- With the key change's lock removed, order A fails whether or not the change's write waits on the `users` row (C7 covers both); which of the two happens is not pinned.

Task Check (Team lead, 2026-12-12). Referee Rounds: 1, green (joined work 033b397 on the local branch task-66.4-referee). The Team lead's own run on the Milestone's branch after the squash: format no fixes; lint passed (125 files, 112 rules, 5 planted violations reported); typecheck passed; pnpm test 1070 of 1070 (28 files); test:integration 362 of 362 (26 files) on PostgreSQL 18.7.

The key change's lock removed (criterion 2): in a throwaway copy of key-store.ts, change's users row select without its .for('update'), nothing else; then tests/integration/key-change-active-jobs.spec.ts, run once: 2 failed, 25 passed. The reservation holding the row first: the change was applied where it must be refused (expected 'fulfilled' to be 'rejected'). The key change holding the row first: the reservation did not wait, so the barrier failed after its 10 seconds ('Barrier for 2 calls did not open within 10000 ms: 1 arrived at the hook and 0 waited on a lock'). The file was restored, and with the lock the same file passes, 4 runs of 4.

Beyond the contract's list, the Tester added one test through createService and the settings page (C3), and tests that the change runs at read committed, takes no advisory lock, and that the query takes no lock and writes nothing.
<!-- SECTION:NOTES:END -->
