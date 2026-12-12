# Milestone Notes: Milestone 2, Fake text video jobs, admitted safely (TASK-66)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-66 and its Tasks in the project's backlog, and each Task's entry holds its Task Contract.

## Options rejected

| Option | Why it was rejected |
|---|---|
| The limit settings in the table's Task, as the Milestone Map's estimate has them | Two outcomes in one Task. The settings go with the reservation, which is what reads them |
| The key-revision lock and the fixture completer as one Task, as the estimate has them | Two outcomes in different files. They share only the "active" predicate, which the reservation's Task builds first |
| V22 as a Task of its own | One test and no product code: the grants of Milestone 1 already cover every table. It goes with the Task that first accepts a job through the built service |
| The replies built in the tool's Task | V5 and V7 are about a reply and about what is sent. They can fail only once something is sent, so the reply for each state is built with the submission, as a function the tool wraps |
| An `images` field in the tool's input that is refused until Milestone 3 | A field that only refuses is code and tests that Milestone 3 deletes. The strict input refuses an unknown field already |

## Traps

- **The model catalog cache is wired into nothing yet.** `createModelCatalog` and `selectModelPolicy` exist with tests, but `service.ts` builds neither. The tool's Task wires both.
- **`createService` takes no clock and returns no job service.** V14 builds the service twice on one database with the clock moved, so both are added.
- **The lock order is fixed:** the `users` row `FOR UPDATE` first, then the advisory lock. The key change takes the same row lock. The upload reservation already uses `pg_advisory_xact_lock(71381656, 1)`, so the total limit takes another key.
- **One "active" predicate** serves the limits, the key change and the fixture completer: `reserved` unless a fake job reserved more than 60 seconds ago, `submit_unknown`, and `submitted` unless a fake job submitted 5 or more seconds ago. The boundaries differ: 5 seconds is already inactive, 60 seconds is still active.
- **The real client's `submitVideo` is a placeholder** that sends nothing. A request while the provider is `openrouter` is refused before any reservation, so no real job is ever reserved by it (decision 19, MR1-2). Seeded `openrouter` rows are how the tests reach real jobs.
- **Check 5 of the live smoke script asserts an exact tool count,** and `tests/unit/app.spec.ts` an exact ordered list. Both change in the Task that registers the tool, or the suite goes red.
- **`readForJob` checks neither the user's status nor a token,** on purpose. The reservation refuses a revoked user by its row lock.
- **drizzle wraps a query error,** with the pg error as its `cause`. `pgErrorCode` (`shared/src/db/errors.ts`) walks that chain and answers only for a `pg.DatabaseError`. The logger uses `errorField` instead, because it logs one link's own code of any origin.
- **`video_jobs` has no database default,** not for `id`, `status` or a time: the application writes every value, and every time from its own clock.
- **The table's checks tie the columns to the status:** `provider_job_id` and `submitted_at` exactly with `submitted` or `completed`, `rejection` exactly with `rejected`, `finished_at` exactly with `completed` or `rejected`. A row seeded for a test must satisfy them. A `rejection` is one of the three named reasons or a 4xx status.
- **Deleting a user who has a job raises `23001`,** PostgreSQL's code for a RESTRICT foreign key, not `23503`.
- **The reservation runs at read committed, named explicitly.** Each statement after the locks must see the row the previous holder committed; under repeatable read the count would miss it.
- **The video job service (`shared/src/videos/video-jobs.ts`) validates no input** and resolves no model: its caller does. It takes the user's inputs (for the fingerprint) and the resolved model and settings separately.
- **`lookup` is behind the provider gate too,** so under `openrouter` not even an existing job is returned. A later tool that reads a job's status needs a read of its own.
- **An identical retry is answered before the key and the limits are checked,** so it returns the job even when the user is at capacity or has cleared the key.
- **The fingerprint leaves an absent input out** and uses the tool's field names in sorted order. Milestone 3 adds `images` only when the list is not empty, so a text request's fingerprint stays the same.
- **The upload reservation takes its advisory lock before the users row; the job reservation takes the row first.** They use different advisory keys, so no cycle forms. A Task that makes one transaction take both keys must fix one order.
- **At capacity is `not_ready` with status 429; no key is `invalid_request` with 400; the gate is `not_ready` with 503.** No new error code.
- **Concurrency tests use the barrier in `shared/tests/support/video-jobs.ts`** (`createLockBarrier`): it opens once the calls that reached the hook plus the sessions waiting on a lock number N, and fails with a message if it does not open in 10 seconds. They need a handle with more connections than `createTestDatabase` gives (4).
- **`start` is the one entry point that submits.** It reserves, and only for a job this call reserved does it read the key and call `submitVideo` once. `reserve` alone leaves a job that holds its slot; no production code calls it alone.
- **Every move out of `reserved` goes through `settle` in `video-jobs.ts`,** one update guarded by `status = 'reserved'`. Milestone 3 opens the transaction there that also releases the uploads. A write that finds the job already moved returns the row as it stands.
- **A throw is not an outcome.** `submitVideo` returns accepted, refused or unknown; a thrown error leaves the job `reserved` and `start` rethrows the same instance. The real client's placeholder throws, so it could never mark a job as sent.
- **`createVideoJobService` requires `openRouter` and `keyStore`,** with no default, so production cannot get the fake by omission.
- **The reply (`videoJobReply`) takes two facts the row does not hold:** whether the model was the default, and the audio warning. A retry has the same inputs, so the caller computes them again. That the aspect ratio was left out is read from the row: it is stored only when the user chose it.
- **The fake's test-only answers** are an option of `createFakeOpenRouterClient` (`accept`, `refuse`, `timeout`, `unreadable`, `throw`), and it records every call in `submissions`. `selectOpenRouterClient` passes no option.
- **`noActiveJobs` is gone.** The key store is built with `hasActiveVideoJobs(clock)` (`shared/src/videos/active-jobs.ts`), in both providers; nothing in `shared/src` answers "no active jobs" without asking the table. A test that needs a key store uses `videoKeyStore` from the support module, or passes the query itself.
- **A key change and a reservation race on the `users` row alone.** The tests force each order by holding one side at its `afterUserLock` hook and starting the other only once the first has arrived (`waitForArrivals`); a clear instead of a replace would end the second order in "no key".
- **`service.ts` passes the key store `() => new Date()`** as its clock: the one value the Task that gives `createService` a clock replaces.
- **The fixture completer (`shared/src/videos/fixture-completer.ts`) has no time rule of its own:** it moves a fake `submitted` or `reserved` job exactly when `not activeVideoJob(at)`. A change to the predicate changes the completer with it.
- **A job read writes.** `lookup` runs one transaction: the reservation's advisory lock, the completer for every user's fake jobs, then the select. So a read waits behind a reservation in progress, and two completers never run at once.
- **`releaseClaimConsumed(userId, claimId, at, tx)`** releases every upload of a claim on the caller's transaction at the caller's instant. It is what Milestone 3's `settle` calls; `releaseConsumed` (one upload, its own statement and clock) is unchanged.
- **`createService` takes `now` and returns `videoJobs`.** One clock reaches the upload service, the key store's active-jobs query and the job service. It holds no state: a restart is a second `createService` on the same database.
- **A test that checks "nothing moves" passes before the code exists** (a real job is never moved; nothing moves behind the gate). The Tester showed each can fail with a wrong stand-in instead.
- **`generate_video` lives in `shared/src/videos/generate-tool.ts`.** Its order: blank prompt, `lookup` (the gate and the conflict fire before the catalog is read), the catalog and `resolveVideoRequest`, the price confirmation, `start`, the reply.
- **The tool adds the missing half of "nothing was reserved or submitted"** to a lower layer's refusal, by the error's code at that step, and leaves the lower texts alone. The schema's own refusal (an `images` field, an unknown key) is the SDK's text and cannot carry it.
- **The options reply is a successful reply** (`status: 'needs_confirmation'`) and stores nothing, so its request ID stays free.
- **Two concurrent identical calls need not get equal replies.** The second may find the job still `reserved` and is answered with it as it stands. One row and one submission always hold. A test that compares the two replies whole is flaky (about 1 run in 5): the first Referee Round found one.
- **On a retry the audio warning is computed again from the catalog;** when the catalog cannot be read or no longer lists the model, the warning shows and the job is still returned.
- **Tool-level tests build the app with `videoToolApp`** (`shared/tests/support/video-tool.ts`), which takes a catalog of its own: the fake catalog has no model with `resolutions: null`. Its total limit defaults to 100 so one file's cases do not use up the 5 slots.

## Left out on purpose

- **Images:** the upload inspection and claim, step 2's second look-up, steps 5 and 8, and the one-transaction release with a claimed upload (V1, V4 and V15 in full) are Milestone 3's. This Milestone covers the text cases of V1 and V4.
- **The real `submitVideo`,** `list_video_models`, smoke checks 12 to 17 and the deploy summary's count are Milestone 3's.
- **Building the image and the Compose smoke test:** a cloud session can do neither.

## How to prove the work

| Criterion | Proof |
|---|---|
| V3 | `pnpm test` in `shared/` |
| V2, V5 to V8, V11 to V14, V16, V22 | `pnpm run test:integration` in `shared/`, with `TEST_DATABASE_URL` on a disposable PostgreSQL 18 |
| V9, V10 | The tool-level integration tests, through MCP |
| V2 and V11 with the locks removed | Each run once, failing, recorded in its Task's entry and in the evidence |
| The whole | `pnpm run format`, `lint`, `typecheck`, `test` and `test:integration` in `shared/`; the Proof Walk |
