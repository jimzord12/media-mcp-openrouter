---
id: TASK-66.3
title: A reserved job is submitted once to the fake provider
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:45Z'
updated_date: '2026-12-12T01:48:10Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.2
parent_task_id: TASK-66
ordinal: 164000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 2 (TASK-66), spec section 4.2: steps 6 and 7, The provider's submitVideo (the fake, and the real client's placeholder), and the reply of section 4.3 for each state of a job. submitVideo joins the OpenRouterClient seam. The fake accepts with fixture-job-<UUID> and has a test-only option to refuse, time out or answer unreadably. The real client gets a placeholder that sends nothing, which the provider gate of TASK-66.2 keeps unreachable. After the reservation the service reads the key the job was accepted under and submits once; the outcome sets submitted, rejected or submit_unknown in one write. A function describes a job in any state as the reply the tool will give. Files: shared/src/openrouter/client.ts, shared/src/openrouter/fake.ts, the video_jobs service and a new reply module under shared/src/videos/; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the OpenRouterClient seam, which Milestone 3's real submitVideo implements, and the reply shapes the tool returns. 2 yes: one submission and never a second is the protection against a second charge. 3 yes: V6 and V7 are what the caller sees when the provider fails or refuses. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 V5 (spec 5): a retry never sends again, in every state. Proof: integration: a job seeded in each of reserved, submitted, submit_unknown, rejected and completed; the retry returns it with the reply section 4.3 gives for that state, and the fake records no call
- [x] #2 V6 (spec 5): a lost answer leaves the job submit_unknown, holding the slot, never resubmitted. Proof: integration with the fake set to time out: the job is submit_unknown, a new request is at capacity, the retry sends nothing
- [x] #3 V7 (spec 5): a provider refusal leaves the job rejected with the status, frees the slot, and its reply says the provider did not accept it. Proof: integration with the fake set to refuse with 402
- [x] #4 V8 (spec 5): a crash after the reservation leaves the job reserved, active, and never resubmitted. Proof: integration: the fake throws a non-provider error after the reservation; the row stays reserved; a retry sends nothing
- [x] #5 Step 6 (spec 4.2): when the key revision the job was accepted under is gone, the job is rejected with key_changed and nothing is sent. Proof: integration, with the key store's read made to return nothing for that revision
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 5b8a248 on task-66-fake-text-video-jobs, 2026-12-12T01:32:13Z.

Task Contract, approved by the Team lead:

# Task Contract: TASK-66.3, A reserved job is submitted once to the fake provider

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2 "States", "What `generate_video` does" steps 6, 7, 9 and the paragraphs after step 8, "The provider's `submitVideo`"; 4.3 `generate_video` Replies (the rows for a job in a state); section 5 V5 to V8.
Earlier clauses cited (context, no new tests unless changed below): TASK-66.1 C1 (`VideoJob`, `VideoJobStatus`, `VideoJobProvider`), C3 (the checks a written row must satisfy); TASK-66.2 C2 (`VideoRequestInput`, `videoRequestFingerprint`), C3 (`activeVideoJob`), C4 (`VideoJobSettings`, `VideoJobReservation`, `VideoJobReservationResult`, `VideoJobService.lookup`/`reserve`, the refusals), C5 (the reservation transaction), C6 (the provider gate).
Files: `shared/src/openrouter/client.ts`, `shared/src/openrouter/fake.ts`, `shared/src/videos/video-jobs.ts`, new `shared/src/videos/video-job-reply.ts`. Not in this Task: uploads and images (steps 5 and 8, Milestone 3), the fixture completer (TASK-66.5: a fake `submitted` job stays `submitted`), the key-change lock (TASK-66.4), the tool and `createService` (TASK-66.6), the real `POST /videos` (Milestone 3).

## C1. `submitVideo` on the seam (`shared/src/openrouter/client.ts`)

```ts
/** One image of a submission. Milestone 3 fills it from a claimed upload; this Milestone always passes []. */
export interface VideoSubmissionImage {
  role: 'first_frame' | 'last_frame' | 'reference'; // the upload's recorded role
  contentType: string;                               // the upload's recorded content type
  byteLength: number;                                // the length the upload recorded
  bytes: Uint8Array;                                 // as read back from storage
}
export interface VideoSubmissionSettings { duration: number; resolution: string; aspectRatio?: string; generateAudio: boolean }
export interface VideoSubmission {
  apiKey: string;
  model: string;
  prompt: string;
  settings: VideoSubmissionSettings;
  images: readonly VideoSubmissionImage[];
}
export type VideoSubmissionUnknownCause = 'timeout' | 'connection' | 'redirect' | 'status' | 'unreadable';
export type VideoSubmissionOutcome =
  | { outcome: 'accepted'; providerJobId: string }           // non-empty, at most 256 characters
  | { outcome: 'refused'; status: number }                   // an HTTP status, 400 to 499
  | { outcome: 'unknown'; cause: VideoSubmissionUnknownCause };
// added to OpenRouterClient:
  /** Sends one video job. Every provider answer, timeout, lost connection and redirect is an outcome, never a throw. */
  submitVideo(submission: VideoSubmission): Promise<VideoSubmissionOutcome>;
```

A thrown error is not an outcome: it means the call failed for a reason that is not a provider answer (a fault in the service, a placeholder, a test's injected fault). The caller treats it as "nothing known" (C5 step 4). `cause` is for logs and tests only; nothing stores it. `apiKey` never appears in an outcome or a thrown message.

## C2. The fake (`shared/src/openrouter/fake.ts`)

```ts
/** Test-only: how every submitVideo call of this fake answers. Default { answer: 'accept' }. */
export type FakeSubmitAnswer =
  | { answer: 'accept' }
  | { answer: 'refuse'; status: number } // a 4xx; not checked at run time
  | { answer: 'timeout' }
  | { answer: 'unreadable' }
  | { answer: 'throw'; error: Error };
export interface FakeOpenRouterOptions { submitVideo?: FakeSubmitAnswer }
export interface FakeOpenRouterClient extends OpenRouterClient {
  /** Every submitVideo argument, as received, in call order, also for a call that then throws. */
  readonly submissions: readonly VideoSubmission[];
}
export function createFakeOpenRouterClient(options?: FakeOpenRouterOptions): FakeOpenRouterClient;
```

| Answer | `submitVideo` returns |
|---|---|
| absent, `accept` | `{ outcome: 'accepted', providerJobId: 'fixture-job-' + randomUUID() }`, a new UUID each call |
| `refuse`, status `s` | `{ outcome: 'refused', status: s }` |
| `timeout` | `{ outcome: 'unknown', cause: 'timeout' }`, at once (it does not wait) |
| `unreadable` | `{ outcome: 'unknown', cause: 'unreadable' }` |
| `throw`, `error` | rejects with that same `error` instance |

The fake never touches the network and does not inspect `images` in this Task (Milestone 3 adds the byte check). `verifyKey` and `listVideoModels` behave as today whatever the options. Each call to `createFakeOpenRouterClient` has its own `submissions`. `selectOpenRouterClient` (`provider.ts`, unchanged) calls it with no option, so the service's fake always accepts; its return type stays `OpenRouterClient`. Every existing `createFakeOpenRouterClient()` caller keeps working unchanged.

## C3. The real client's placeholder (`createOpenRouterClient`)

`submitVideo` never calls `options.fetch` and rejects with `new AppError('internal', 'submitVideo is not implemented yet; nothing was sent')` (status 500, `expose: false`). Through C5 that leaves a job `reserved`, which is the safe state for a real job. It is unreachable: TASK-66.2 C6 refuses every `lookup` and `reserve` while `mediaProvider` is `openrouter`. Milestone 3 replaces it with the real `POST /videos`.

## C4. Changes to earlier clauses (TASK-66.2 C4)

- `createVideoJobService`'s options gain two **required** fields: `openRouter: Pick<OpenRouterClient, 'submitVideo'>` and `keyStore: Pick<KeyStore, 'readForJob'>` (`KeyStore` from `shared/src/openrouter/key-store.ts`). `config`, `now` and `hooks` are unchanged.
- `VideoJobService` gains `start` (C5). `lookup` and `reserve` are unchanged and stay public, for tests and later Tasks; no production code calls `reserve` alone, since a job reserved and never started is held until the completer (fake) or DRAFT-8 (real).

## C5. The submission: `start` (`shared/src/videos/video-jobs.ts`)

```ts
export type VideoJobStartResult =
  | { outcome: 'created'; job: VideoJob }   // this call reserved it; the row as it stands after steps 6 and 7
  | { outcome: 'existing'; job: VideoJob }; // as reserve's 'existing': unchanged, nothing read or sent
// in VideoJobService:
  /** Steps 4, 6 and 7, in that order. The tool calls lookup (step 1), resolves (steps 2, 3), then start. */
  start(reservation: VideoJobReservation): Promise<VideoJobStartResult>;
```

One entry point, so a submission cannot run without its reservation, before it commits, or twice. In order:

1. `reserve(reservation)`, unchanged (gate, refusals and transaction as TASK-66.2 C5/C6). A refusal is thrown as is; nothing is read or sent. When it returns, the reservation's transaction has committed.
2. `outcome: 'existing'`, in any state: return `{ outcome: 'existing', job }`. No key read, no `submitVideo`, no write (V5).
3. `outcome: 'reserved'` only. **Step 6:** `apiKey = await keyStore.readForJob(job.userId, job.keyRevision)`. `null`: write `rejected`, `rejection` `'key_changed'`, `finishedAt` `now()`; `submitVideo` is not called.
4. **Step 7:** exactly one `openRouter.submitVideo({ apiKey, model: job.model, prompt: job.prompt, settings: { duration, resolution, aspectRatio (only when present), generateAudio } from reservation.settings, images: [] })`. No retry, in any outcome. Then, with `at = now()` read after the call:

| Outcome | One write, `where id = job.id and status = 'reserved'` |
|---|---|
| `accepted`, `id` | `status 'submitted'`, `providerJobId id`, `submittedAt at` |
| `refused`, `s` | `status 'rejected'`, `rejection String(s)`, `finishedAt at` |
| `unknown` | `status 'submit_unknown'` (no other column) |

5. Returns `{ outcome: 'created', job }` with the row the write returned. When the write matches no row (something else moved the job out of `reserved` first), it reads the row by `id` and returns it as it is, with no error and no second write.
6. A throw from `readForJob`, from `submitVideo`, or from the write leaves the row `reserved` (and active) and `start` rethrows **the same error instance**, unwrapped (V8). The tool's `guarded` reports it. A retry under that request ID then gets `existing` at step 2 and sends nothing.

Every move out of `reserved` (step 3 and step 4's writes) goes through one private function in `video-jobs.ts` (for example `settle(jobId, change)`), one `update ... returning` statement today. That is where Milestone 3 opens one transaction for the state write and the uploads' release as consumed (spec, after step 8); this Task releases nothing.

- F1, verified on PostgreSQL 18.7 by the writer of this contract: under read committed, an `update ... where id = $1 and status = 'reserved' returning id` that waits on a concurrent transaction which changes `status` and commits re-checks its `where` on the new row version and updates 0 rows (docs 13.2.1). To verify: S1 `begin; update video_jobs set status = 'rejected', rejection = 'interrupted', finished_at = now() where id = '<id>';` S2 `update video_jobs set status = 'submit_unknown' where id = '<id>' and status = 'reserved' returning id;` (waits) S1 `commit;` S2 returns 0 rows.
- F2, to verify: drizzle's `update(...).set(...).where(...).returning()` resolves to `[]` when no row matches (C8's "still reserved" case shows it).

## C6. The reply (`shared/src/videos/video-job-reply.ts`)

```ts
export interface VideoJobReplyContext {
  usedDefaultModel: boolean; // ResolvedVideoRequest.usedDefaultModel; on a retry the caller recomputes it (no `model` in the input)
  audioWarning: boolean;     // audio not requested and the model's catalog audio flag is not false (V10)
}
export interface VideoJobReply {
  request_id: string;
  status: VideoJobStatus;
  provider: VideoJobProvider;
  model: string;
  default_model: boolean;
  settings: { mode: InputMode; duration: number; resolution: string; aspect_ratio?: string; audio: boolean };
  created_at: string;  // ISO 8601
  rejection?: string;  // present exactly for 'rejected'
  meaning: string;
  notes: string[];
}
/** Pure: reads only `job` (its `settings` as the VideoJobSettings reserve wrote) and `context`. */
export function videoJobReply(job: VideoJob, context: VideoJobReplyContext): VideoJobReply;
```

The row holds neither `usedDefaultModel` nor the catalog's audio flag; a retry carries the same inputs (same fingerprint), so the caller computes both again and TASK-66.6 passes them. Whether the aspect ratio was left out is read from the row: `settings.aspectRatio` is stored only when the user chose it (`resolveVideoRequest`), so `aspect_ratio` is absent exactly then. `audio` is `settings.generateAudio`.

`notes`, in this order, only for `reserved`, `submitted` and `submit_unknown` (a job the provider may run), else `[]`: `The provider chooses the aspect ratio.` when `settings.aspectRatio` is absent; `Audio was not requested, but a silent result is not guaranteed.` when `context.audioWarning`.

`meaning`, exactly:

| Job | `meaning` |
|---|---|
| `reserved`, `openrouter` | `The request may or may not have reached the provider. It will not be sent again, and it holds a generation slot.` |
| `reserved`, `fake` | the same, then ` This fixture job ends as rejected (interrupted) 60 seconds after it was reserved.` |
| `submitted`, `fake` | `Accepted. This is a fixture job: it completes 5 seconds after acceptance and makes no video.` |
| `submitted`, `openrouter` | `Accepted by the provider. The video cannot be retrieved yet.` |
| `submit_unknown` (either) | `The provider may have accepted the request. It will not be sent again, and it holds a generation slot.` |
| `completed` (either) | `The fixture job finished. It made no video, and its slot is free.` |
| `rejected`, a status `s` | `The provider did not accept this request as a job (HTTP <s>). <reason> Its slot is free. To try again, use a new request ID.` |
| `rejected`, `key_changed` | `Nothing was sent to the provider: the OpenRouter key this job was accepted under was changed. It was not accepted as a job. Its slot is free. To try again, use a new request ID.` |
| `rejected`, `interrupted` | `The service stopped before this job was submitted. It was not accepted as a job. Its slot is free. To try again, use a new request ID.` |
| `rejected`, `input_unavailable` | `Nothing was sent to the provider: an image of this job could not be read back from storage. It was not accepted as a job. Its slot is free. To try again, use a new request ID.` |

`<reason>`: 401 or 403 `The OpenRouter key was refused: check your key in the settings.`; 402 `There are not enough credits, or OpenRouter's in-flight budget is used up.`; 413 `The images are too large.`; 429 `Too many requests: wait before trying again.`; any other 4xx `The request was refused.`

## C7. What `start` and the reply mean for each state

The reply for a job is `videoJobReply(result.job, context)` whatever `start` returned. A job never leaves `start` in another state than C5's table gives, and nothing in this Task moves a `submitted` or `submit_unknown` job.

## C8. Tests

New files (all against the fake; no network; synthetic keys):

- `shared/tests/unit/submit-video.spec.ts`: C2's table, one case per answer (refuse with 402; `throw` rejects with the given instance and is still recorded); two accepts give two distinct IDs matching `fixtureProviderJobId`; `submissions` holds each argument in order; two fakes do not share `submissions`; `verifyKey` unchanged with an option set; `selectOpenRouterClient('fake', fetch).submitVideo` accepts with `fetch` not called. C3: `createOpenRouterClient({ fetch }).submitVideo(...)` and `selectOpenRouterClient('openrouter', fetch).submitVideo(...)` reject with `AppError` code `internal`, `expose` false, and `fetch` is never called.
- `shared/tests/unit/video-job-reply.spec.ts`: C6, one case per `meaning` row (and per `<reason>`: 401, 403, 402, 413, 429, 404), on rows built in memory; the fields of one full reply; `default_model` follows the context; `rejection` present only for `rejected`; `notes` both (no aspect ratio, warning), neither, and `[]` on a `rejected` and a `completed` job with both conditions.
- `shared/tests/integration/video-job-submission.spec.ts` (PostgreSQL 18, `createTestDatabase`, fixed clock): accepted: `created`, `submitted`, `providerJobId` matches `fixtureProviderJobId`, `submittedAt` the clock, the fake's one submission equals `expectedTextSubmission`; V6 (`timeout`): `submit_unknown`, one submission, a new request ID for that user is refused `perUserLimit(1)`, an identical retry is `existing` with no new submission; V7 (`refuse` 402): `rejected`, `rejection '402'`, `finishedAt` the clock, the reply's meaning says the provider did not accept it, and a second request ID is `created` (the slot is free); V8 (`throw`): `start` rejects with that instance, the row is `reserved` and counted by `activeVideoJob`, a retry is `existing` with no new submission; step 6: `keyStore: { readForJob: async () => null }` gives `rejected`, `key_changed`, `finishedAt` the clock, no submission; still reserved: a stub `openRouter` whose `submitVideo` first updates the row to `rejected`/`interrupted` then accepts: `start` returns that row unchanged; the gate: under `openrouter` `start` throws the gate refusal and the fake records nothing.
- `shared/tests/integration/video-job-retry.spec.ts`: V5. For each of `reserved` (fresh), `submitted`, `submit_unknown`, `rejected`, `completed`, a fake job seeded through `seedVideoJob` with `fingerprint: videoRequestFingerprint(input)`; `start` with the same input returns `existing`, the row unchanged, the fake records no call, and `videoJobReply` gives C6's meaning for that state.

The support module `shared/tests/support/video-jobs.ts` gains `fixtureProviderJobId` (a `RegExp`: `fixture-job-` and a v4 UUID, anchored) and `expectedTextSubmission` (the `VideoSubmission` the job of `textReservation` sends: `syntheticOpenRouterKey`, `textVideoModel`, `textVideoPrompt`, `textVideoSettings` without `mode`, `frameImages` and `referenceImages`, `images: []`).

Existing tests: the one allowed change is in `shared/tests/integration/video-job-reservation.spec.ts` and `video-job-concurrency.spec.ts`: each `createVideoJobService` call gains `openRouter: createFakeOpenRouterClient()` and `keyStore: videoKeyStore(<db>)` (C4), and nothing else. Every other file of `pnpm test` and `pnpm run test:integration` in `shared/` passes unchanged, among them `openrouter.spec.ts`, `catalog.spec.ts`, `catalog-cache.spec.ts` (its stub is a `Pick`), `provider.spec.ts`, `app.spec.ts`, `settings-page.spec.ts` (its clients spread the fake, so they gain `submitVideo`), `video-job-active.spec.ts` and `video-job-support.spec.ts`.

## Criteria traced

- #1 V5: C5 step 2, C6, C7; `video-job-retry.spec.ts`, and the reply texts in `video-job-reply.spec.ts`.
- #2 V6: C2 `timeout`, C5 steps 4 and 6 (no retry), TASK-66.2 C3 (`submit_unknown` active); `video-job-submission.spec.ts`.
- #3 V7: C2 `refuse`, C5 step 4, C6 status rows; `video-job-submission.spec.ts`.
- #4 V8: C1 (a throw is not an outcome), C2 `throw`, C5 step 6; `video-job-submission.spec.ts`.
- #5 Step 6: C4 (`keyStore` option), C5 step 3; `video-job-submission.spec.ts`.

## Examination (Team lead, 2026-12-12)

Approved as drafted, with these additions:

- F1 was run again by the Team lead on PostgreSQL 18.7 and holds: the guarded update that waited on a transaction which changed the status returned 0 rows. F2 is shown by C8's "still reserved" case.
- `readForJob(userId, revision): Promise<string | null>` and "the aspect ratio is stored only when the user chose it" were checked in `key-store.ts` and `capabilities.ts`.
- The Tester makes the allowed edits to the two existing test files (C8). Until the branches are joined, the Implementer's worktree fails `typecheck` in exactly those two files, for the two required options, and nowhere else.

Task Check (Team lead, 2026-12-12). Referee Rounds: 1, green (joined work 1890ac7 on the local branch task-66.3-referee). The Team lead's own run on the Milestone's branch after the squash: format no fixes; lint passed (124 files, 112 rules, 5 planted violations reported); typecheck passed; pnpm test 1070 of 1070 (28 files); test:integration 333 of 333 (25 files) on PostgreSQL 18.7.

Not tested, by the Tester's report: a throw from the state write itself (it would need drizzle's internals mocked); throws from the key read and from submitVideo are tested.
<!-- SECTION:NOTES:END -->
