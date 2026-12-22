---
id: TASK-67.1
title: A job's uploads are held by the job until it leaves reserved
status: In Progress
assignee: []
created_date: '2026-12-22T10:31:34Z'
updated_date: '2026-12-22T10:51:17Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-67
ordinal: 184000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 3 (TASK-67), spec section 4.2: step 4.7's claim, steps 5 and 8, and the one-transaction rule, in the video job service (shared/src/videos/video-jobs.ts), with images in the fingerprint and the fake's byte check. The reservation takes the job's upload references, claims each with the job's ID inside its transaction, and stores each reference with its role in settings. start reads each claimed upload back from storage before the key read, hands the images to submitVideo, and every move out of reserved (settle) sets the state and releases the job's uploads as consumed in one transaction. The tool still passes no images: 67.2 adds them.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the reservation's input, the stored settings and the fingerprint are interfaces 67.2's tool and DRAFT-8 use. 2 yes: it is the paid-submission path, and it releases users' uploads for deletion. 3 yes: an unreadable upload ends as a rejected job the caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Claimed with the reservation (V15, spec 4.2 step 4.7): a reserved job's uploads carry the job's ID as their claim, in the reservation's transaction; a reservation that is refused or returns an existing job claims nothing; an upload that is not the user's own, unclaimed and unexpired refuses the reservation with no row. Proof: integration against PostgreSQL 18 with the S3 double
- [ ] #2 Read back and sent (V15, the service half of V1): each claimed upload's bytes are read from storage and reach submitVideo with the upload's role, content type, recorded length and bytes, in the order given; the fake accepts only when each image has the bytes the upload recorded. Proof: integration, asserting what a recording fake received; unit for the fake's byte check
- [ ] #3 An unreadable upload sends nothing (V15, step 5): a failing read leaves the job rejected with input_unavailable, no submitVideo call, and the job's uploads consumed (cleanup_after set), as after an accepted job. Proof: integration with the S3 double failing the read
- [ ] #4 One transaction (V15, spec 4.2): every write that moves a job out of reserved (steps 5, 6, 7, and the completer's interrupted) sets the state and releases its uploads as consumed together; a test-only fault between the state write and the release, injected at each of the four, leaves the job reserved with its uploads claimed. Proof: integration, one case per step
- [ ] #5 The fingerprint holds the upload references in the order given, only when there are any, so a text request's fingerprint is unchanged and another order or another image is a conflict. Proof: unit (video-fingerprint.spec.ts) and one integration conflict case
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 848bf6b (the Milestone's branch after Research), 2026-12-22T10:34Z. Manager's notes at Task Examination (decision 36): criterion 3's failing reads include one whose bytes have another length than the upload recorded, not only a storage error.

The approved Task Contract (written by the Implementer, examined and approved by the Team lead on 2026-12-22):

# Task Contract: TASK-67.1, A job's uploads are held by the job until it leaves reserved

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2, "The job" (`settings`), "The fingerprint", "What `generate_video` does" steps 4.7, 5, 6, 7, 8 and the paragraph after step 8, "The provider's `submitVideo`" (the fake); section 5 V15 and the service half of V1.

Earlier clauses this contract **changes**, each written out below in its new form:

| Clause | Changed in |
|---|---|
| TASK-66.2 C2 (the fingerprint's input and keys) | C1 |
| TASK-66.2 C4 (what is stored as `settings`; the refusals gain one) | C2, C3 |
| TASK-66.2 C5 step 7 (the insert) | C3 |
| TASK-66.3 C5 steps 3 to 6, and its paragraph on `settle` | C4, C5 |
| TASK-66.3 C2, "does not inspect `images`" | C7 |
| TASK-66.5 C7 (the `uploads` option), C4 "No cycle" | C2, C8 |

Clauses it **depends on** (context, no new test): TASK-66.2 C4 (the other refusals), C5 steps 1 to 6, C6 (the gate), C7 (hooks); TASK-66.3 C1 (`VideoSubmission`, `VideoSubmissionImage`; a throw is not an outcome), C2 (the answers, `submissions`), C5 steps 1 and 2, C6 (the `input_unavailable` reply); TASK-66.5 C1 (`releaseClaimConsumed`), C2 (the completer), C3 (where it runs).

Files: `shared/src/videos/video-jobs.ts`, `shared/src/videos/fingerprint.ts`, `shared/src/openrouter/fake.ts`. `uploads/service.ts`, `fixture-completer.ts` and `service.ts` need no change: the methods exist, the completer already releases on its transaction, and `createService` already passes the whole upload service. Not in this Task: the tool, `inspect`, the real `submitVideo`, the gate, the reply, a migration.

## C1. The fingerprint (`fingerprint.ts`)

`VideoRequestInput` gains one optional field:

```ts
  /** The upload references, in the order given. Absent and [] are the same: no images. */
  images?: readonly string[];
```

The canonical JSON's keys, in sorted order, are now `aspect_ratio`, `audio`, `duration`, `images`, `model`, `prompt`, `resolution`. `images` is the array exactly as given (order kept, nothing removed), and is left out when it is absent or empty. Pinned values, with `A` = `mmup_11111111-1111-4111-8111-111111111111` and `B` = `mmup_22222222-2222-4222-8222-222222222222`:

| Input | Fingerprint |
|---|---|
| `{ prompt: 'A red fox at dawn', images: [A, B] }` | `c9f733288e102d2022e2db677a4c22af15a5e25077c08b92b879d57f7f34f0fe` |
| the same with `images: [B, A]` | `5dce4164e85e7c5b95636156bd57f0c385fc05addce66f34ff423e029a732f87` |
| `{ prompt: 'A red fox at dawn', model: 'fixture/frame-video', duration: 5, resolution: '720p', aspectRatio: '16:9', audio: false, images: [A] }` | `fe0363e88719ef3f49a0284e9d817f1e0f56de1949644ba015eddf141485245a` |
| `{ prompt: 'A red fox at dawn', images: [] }` | TASK-66.2 C2's value for the prompt alone |

## C2. The interface (`video-jobs.ts`)

```ts
/** One upload of a job, as `settings` stores it. */
export interface VideoJobUpload {
  reference: string;
  /** The upload's recorded role. */
  role: UploadRole; // from ../uploads/service.ts
}
/** What the `settings` column holds. */
export interface StoredVideoJobSettings extends VideoJobSettings {
  /** In the order given. Absent for a job without images. */
  uploads?: readonly VideoJobUpload[];
}
export type VideoJobUploads = Pick<UploadService, 'claim' | 'readClaimed' | 'releaseClaimConsumed'>;
// createVideoJobService's options: `uploads: VideoJobUploads` (required), in place of FixtureCompleterUploads.
```

- **How a reservation names its uploads:** `reservation.input.images`, and nowhere else. `VideoJobReservation` has no new field, so what is fingerprinted, claimed, stored and sent is one list.
- `VideoJobSettings`, which the caller passes, keeps its shape: the caller sets `mode`, `frameImages` and `referenceImages` for the images it resolved. The service adds `uploads` itself, with the roles its claims return.
- The service still validates no input. It does not compare `settings` with the claimed roles, limit the list, or refuse a reference given twice (it is claimed once, and stored and sent twice, as given). Those are the caller's, TASK-67.2.

## C3. The reservation (`reserve`)

TASK-66.2 C5 step 7 becomes, after `hooks.afterCount`:

7. `id = randomUUID()`. For each reference of `input.images`, in order, `await uploads.claim(userId, reference, id, tx)`. Then insert the row of TASK-66.2 C5 step 7 with that `id` and `settings` = the caller's `settings`, plus `uploads: [{ reference, role }, ...]` in the order given, from what each claim returned. With no images nothing is claimed and `settings` is stored exactly as passed, with no `uploads` key.

After the commit each upload has `claim_id` = the job's ID, `consumed_at` null and `cleanup_after` null.

One refusal is added, thrown by `claim` and passed on as it is:

| Refusal | Code | Status | Message |
|---|---|---|---|
| a reference that is malformed, unknown, another user's, expired, consumed or claimed by another job | `not_found` | 404 | `Upload reference is unavailable` |

It rolls the transaction back: no row, and no upload of the list stays claimed, an earlier one in the list included. Because the claims come last, every other refusal, and an `existing` result, claims nothing. An identical retry whose uploads are claimed or consumed by its own job is therefore `existing`, never "unavailable", and the same request ID with other images or another order is the `conflict` refusal.

## C4. The submission (`start`)

TASK-66.3 C5 steps 1 and 2 stand. For a job this call reserved, in order:

3. **Step 5 of the spec.** Only when the job has images: `await uploads.readClaimed(job.userId, reference, job.id)` for each, one after the other, in the order given, outside any transaction of this service. The first read that rejects ends it: no further read, no key read, no `submitVideo`; the job is settled (C5) as `rejected`, `rejection` `'input_unavailable'`, at `now()`, and `start` **returns** `{ outcome: 'created', job }`. It throws nothing.
4. **Step 6.** As TASK-66.3 C5 step 3, settled through C5: `null` gives `rejected`, `'key_changed'`.
5. **Step 7.** The one `submitVideo` call of TASK-66.3 C5 step 4, with `images`: for each upload in the order given, exactly `{ role, contentType, byteLength, bytes }` of what `readClaimed` returned; `[]` for a job without images. Each outcome is settled through C5, with that step's columns.
6. A throw from `readForJob`, from `submitVideo` or from the settling transaction leaves the job `reserved` **with its uploads claimed and not consumed**, and `start` rethrows the same instance.

**What a thrown read is.** Any rejection of `readClaimed`, whatever its class: a storage error or timeout, bytes of another length than the upload recorded (the object store refuses them, so `start` has no length check of its own), or an upload no longer readable under this claim. Nothing has been sent at that point, so ending the job cannot hide a charge, while a real job left `reserved` would hold its slot until DRAFT-8. This is the one throw in `start` that is an outcome. When the database itself is down, the settling write throws too, and step 6 holds.

## C5. `settle`: one transaction

`settle` stays the one private way out of `reserved` in `video-jobs.ts`. It takes the job's `id` and `userId`, the change, and one instant `at`, which `submitted_at` or `finished_at` also holds. It runs one `db.transaction(..., { isolationLevel: 'read committed' })`:

1. the guarded update of TASK-66.3 C5 step 4 (`where id and status = 'reserved'`, returning the row);
2. when it moved the row: `await uploads.releaseClaimConsumed(userId, id, at, tx)`, for every change (`submitted`, `rejected` for any reason, `submit_unknown`) and also for a job without images, where it releases 0; then return the row;
3. when it moved nothing: select the row by `id` on `tx` and return it as it stands. No second write and no release: whatever moved the job released its uploads in its own transaction.

So once `start` has returned a job it settled, each of its uploads has `consumed_at` = `cleanup_after` = `at`, with `claim_id` still the job's ID. A throw from any statement rolls both writes back and rejects with that same error.

Facts, run on PostgreSQL 18.7 with the project's drizzle:

- F1. The update that waited on a concurrent move updates 0 rows, and the next select in the same transaction returns the winner's row.
- F2. An error thrown in the callback after the update and the release rolls both back, and `db.transaction` rejects with the same instance. A select on `tx` before that sees the new status.
- F3. `jsonb` returns the `uploads` array in the order written, repeated entries included.

## C6. The test-only fault between the state write and the release

**No new hook and no production code.** The point V15 names is the call of `releaseClaimConsumed`: `settle` (C5) and the completer (TASK-66.5 C2) both reach it after the state write, on the same `tx`, through the `uploads` option. The fault is a wrapper in `shared/tests/support/video-jobs.ts`:

```ts
/** `uploads`, but releaseClaimConsumed records the job's status as `tx` sees it, releases nothing and throws `fault`. */
export function faultBeforeRelease(uploads: UploadService, fault: Error): { uploads: UploadService; seen: VideoJobStatus[] };
```

It selects `status` from `video_jobs` where `id = claimId` **on the `tx` it is given**. `seen` proves that the fault fell after the state write and inside its transaction; without it, a release made before the write, or in a transaction of its own, would pass too.

| Fault at | How the job gets there | `seen` | The call rejects with `fault`; afterwards |
|---|---|---|---|
| step 5 | a failing read | `['rejected']` | job `reserved`, uploads claimed and not consumed |
| step 6 | `keyStore: { readForJob: async () => null }` | `['rejected']` | the same |
| step 7 | the fake accepts | `['submitted']` | the same; the fake recorded one submission, and an identical `start` is `existing` and sends nothing |
| the completer | a fake `reserved` job at 60.1 s, `lookup` | `['rejected']` | the same |

Step 7's other outcomes go through the same write, so they get no fault case.

## C7. The fake's byte check (`fake.ts`)

`submitVideo` records the submission (as today, when `record` is on), then checks every image, then answers. An image passes when `image.bytes.length === image.byteLength`: the length is all an upload records about its bytes, so other bytes of the same length pass. On the first image that fails it rejects, whatever answer the fake is set to give, with

`new AppError('internal', 'Fixture submission image <n> does not have the length its upload recorded')` (status 500, `expose` false; `<n>` counts from 1).

It is a throw and not a refusal because it is a fault of the service, not a provider's answer (TASK-66.3 C1). Through C4 step 6 the job stays `reserved`. The service cannot cause it with the object stores it has, since C4 step 3 comes first. A submission with no image, or with only matching ones, gets the answers of TASK-66.3 C2 unchanged.

## C8. Lock order

The reservation takes: the `users` row `FOR UPDATE`; the advisory lock `(71381656, 2)`; the job and upload rows the completer moves; then **each claimed upload's row `FOR UPDATE`**, in the order given; then the insert. It never takes `(71381656, 1)`. TASK-66.5 C4's "No cycle" becomes:

- **Two reservations** never hold claims at once: the advisory lock comes first, so the order of references within a list cannot deadlock.
- **`settle` and the completer** both take the job's row first, then its uploads. A `settle` waiting on the job's row holds nothing.
- **A claim against a `settle`.** A reservation that names another job's upload may wait on that row. It holds only free uploads and rows `settle` does not want, then is refused and rolls back.
- **`readClaimed`** holds a share lock on one upload row, and waits for no lock after it. A release that meets it waits for that one storage read. The next `readClaimed` is then refused, and `settle` returns the job as the other move left it.
- **The upload cleanup** locks one expired or consumed row with `skip locked` and waits for no lock after it. A claim that meets it waits for that one deletion, then is refused.
- **`saveUpload`** locks its upload's row and then the `users` row, the reverse order. It cannot meet a claim: its reference is returned only after it commits.

F4, run on PostgreSQL 18.7: a release waited for a `readClaimed` in progress, then released 1; the next `readClaimed` was refused with `not_found`.

F5, run by the Team lead at Examination on PostgreSQL 18.7 (plain `psql`, read committed): a `SELECT ... FOR UPDATE` that met another transaction's uncommitted update of the row waited for its commit and then returned the updated row (so `claim` sees `consumed_at` set and refuses); one that met an uncommitted delete waited and then returned no row (so `claim` refuses).

Not run: that no cycle forms is argued from the lock order above, not shown by a forced interleaving. The Milestone's Edge-case Search is told so.

## C9. Tests

One case for each row; no cross product. "Consumed" is C5's state, "claimed" is C3's.

- `shared/tests/unit/video-fingerprint.spec.ts`: C1's four rows.
- New `shared/tests/unit/fake-image-check.spec.ts`: C7. Two matching images are accepted and recorded as received; a second image one byte short rejects with the error, is still recorded, and does so on a fake set to `refuse` too.
- New `shared/tests/integration/video-job-uploads.spec.ts`, with the S3 double (`s3Double`, `tests/support/smoke.ts`), a recording fake and a fixed clock:
  - **Claim (C3):** `reserve` with two uploads: both claimed by the job's ID, `settings` deep-equal to the caller's plus `uploads`. A text `reserve`: `settings` has no `uploads` key.
  - **Refused (C3):** a list of a free upload, then one that is (a) another user's, (b) claimed by another job, with a per-user limit of 2, (c) expired: the refusal, no new row, the free one still unclaimed. At the per-user limit: the capacity refusal, the free upload unclaimed.
  - **Retry (C3):** after an accepted job, the same `start` is `existing` with one submission in all; the same ID with the images in the other order is the conflict.
  - **Sent (C4):** three uploads with roles `reference`, `first_frame`, `last_frame`, in that order, each with bytes of its own: the one submission's `images` deep-equal the four fields of each, in that order.
  - **Consumed (C5):** with the fake accepting, refusing with 402, and timing out: the state, and the uploads consumed at the clock.
  - **Unreadable (C4 step 3):** the second of two uploads fails, by (a) a double whose `read` rejects, (b) `uploads.byte_length` raised by 1 in the row: `created`, `rejected`, `input_unavailable`, `finished_at` the clock, no key read, no submission, **both** uploads consumed, and a new request is reserved.
  - **A throw (C4 step 6):** the fake throws: the same instance, `reserved`, the uploads claimed.
  - **Moved first (C5 step 3):** a stub `submitVideo` that moves the job to `interrupted` and releases its uploads at another instant, then accepts: that row is returned, and `consumed_at` keeps that instant.
- New `shared/tests/integration/video-job-upload-fault.spec.ts`: C6's four rows.

Support, in `shared/tests/support/video-jobs.ts`: `faultBeforeRelease`; `videoUploads` takes an optional object store; `seedUpload` takes an optional role and image. Defaults stay as they are.

The one allowed edit to an existing test: in `shared/tests/integration/fixture-completer.spec.ts`, `serviceWith`'s `uploads` option takes `VideoJobUploads`, and the failing stub spreads the suite's `uploads` before its `releaseClaimConsumed`. No expectation changes. Until the branches are joined, the Implementer's worktree fails `typecheck` in that file only. Every other existing test passes unchanged.

## Criteria traced

- #1: C2, C3, C8. #2: C2, C4 step 5, C7. #3: C4 step 3, C5. #4: C5, C6. #5: C1, C3 (the conflict).

## Examination (Team lead, 2026-12-22)

Every criterion traces to a clause; each clause names its shapes; no clause asks for a cross product; the earlier clauses it changes or depends on are cited by Task and clause and none is restated. Facts: F1 to F4 and the two C9 facts were run by the Implementer on PostgreSQL 18.7; the one fact its report marked as not run (a claim that meets an uncommitted update or delete of the upload row) was run by the Team lead and is F5. That no cycle forms is an argument from the lock order, recorded in the Milestone Notes for the Edge-case Search. No clause was corrected. Decisions taken with it: a rejected read of any kind ends the job as input_unavailable (spec step 5); the fault of V15 is a test wrapper round the uploads option, so production gets no hook; the fake throws on an image of the wrong length, which leaves the job reserved.

## Task Check (Team lead, 2026-12-22)

Referee Rounds: 1, GREEN (joined work: code 0ec1ebe and tests 5a6e379). The Team lead read the code diff (fake.ts, fingerprint.ts, video-jobs.ts) and the fault spec against the contract, and ran in the Milestone's checkout, on the joined work: format (154 files, no fixes), lint (passed), typecheck (passed), pnpm test (1145 of 1145, 32 files), pnpm run test:integration on PostgreSQL 18.7 (474 of 474, 38 files). Each criterion's proof: #1, #2, #3 video-job-uploads.spec.ts (20 tests) and fake-image-check.spec.ts (3); #4 video-job-upload-fault.spec.ts (4, one per step); #5 video-fingerprint.spec.ts (17) and the conflict case in video-job-uploads.spec.ts. The Tester showed all 32 new tests failing before the code, and nine breaks of a stand-in each turning a test red.

Left for later Steps: a stale comment in shared/src/openrouter/client.ts ('passes [] until Milestone 3'), outside this Task's files, for TASK-67.3 or Milestone Tidying; the test helpers of fixture-completer.spec.ts that the new shared ones duplicate, for Milestone Tidying; no forced interleaving shows that no lock cycle forms (the Milestone Notes, for the Edge-case Search); a failed image read leaves no log, since the job service has no logger.
<!-- SECTION:NOTES:END -->
