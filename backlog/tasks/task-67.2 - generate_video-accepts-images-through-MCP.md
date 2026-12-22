---
id: TASK-67.2
title: generate_video accepts images through MCP
status: In Progress
assignee: []
created_date: '2026-12-22T10:31:35Z'
updated_date: '2026-12-22T11:07:29Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-67.1
parent_task_id: TASK-67
ordinal: 185000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 3 (TASK-67), spec section 4.3's images field and section 4.2 step 2: generate_video takes up to 18 upload references, inspects each (the user's own, unclaimed, unexpired), lets each upload's recorded role decide its use, resolves the model and settings from the roles, and on an unavailable upload looks the request ID up once more before it refuses. createService takes an optional provider client (decision 35), so a test or a walk counts submissions through the real wiring.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a tool's input schema and replies, which outside clients and smoke check 15 use, and an option of createService. 2 yes: it decides what a paid request contains, and reads users' uploads. 3 yes: each refusal reply is what the caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V1, accepted (spec 5): a text request, first and last frames, and references each reach the fake provider with the right roles and bytes; images is optional, at most 18 references of at most 512 characters each, in one flat strict input with no anyOf. Proof: tool-level integration through MCP, one accepted request per input mode, asserting what the fake received
- [ ] #2 V1, refused (spec 5): an unsupported model, input or combination, and an upload reference that is unavailable, are refused before any reservation, with the compatible models where a model or setting is the reason; the reply says nothing was reserved or submitted. Proof: tool-level integration, each case asserting no video_jobs row, no fake call and the upload still unclaimed
- [ ] #3 V4 (spec 5): 5 concurrent calls with one request ID and one input give one row and one fake call; the same with one uploaded image, the second call held by a test hook until the first has claimed the upload, returns the first job and not 'upload unavailable'; another prompt, or other images, under that ID is a conflict. Proof: integration with the forced interleaving
- [ ] #4 createService takes an optional openRouter in ServiceResources, beside fetch, uploadObjects and now, and uses it in place of the client it would select; main.ts never passes it (decision 35). Proof: integration through createService with a recording fake; a unit or reading check that main.ts passes none
- [ ] #5 The reply for a job with images shows its input mode, and the tool's description says how images are given. Proof: tool-level integration on the reply; app.spec.ts on the listing
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit f0b15a8 (the Milestone's branch after TASK-67.1), 2026-12-22T10:52Z.

The approved Task Contract (written by the Implementer, examined and approved by the Team lead on 2026-12-22):

# Task Contract: TASK-67.2, generate_video accepts images through MCP

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2 "What `generate_video` does" step 2; 4.3 `generate_video` (`images`, Replies); section 5 V1, V4. Manager's decision 35.

Earlier clauses this contract **changes**, each written out below in its new form:

| Clause | Changed in |
|---|---|
| TASK-66.6 C1 (dependencies, input table, description) | C1, C2 |
| TASK-66.6 C2 (the three mappings, for images) | C3 |
| TASK-66.6 C3 steps 0, 2 and 4 | C4 |
| TASK-66.6 C4, the schema row (`images` is no longer an unknown key); four rows added | C5 |
| TASK-66.6 C5 (the client `createService` uses; what `buildServer` passes) | C2, C7 |
| TASK-66.6 C7 (`videoToolApp`) | C8 |
| TASK-66.6 C8 (two existing cases) | C9 |

Clauses it **depends on** (context, no new test): TASK-66.6 C3 steps 1, 3 and 5, C4's other rows with the "no key" row of its Examination, and "After Referee Round 1" (concurrent identical calls); TASK-67.1 C1 (`VideoRequestInput.images`, the fingerprint), C2 (`input.images` alone names the uploads), C3 (claims last, after the look-up; the `not_found` refusal), C4 (read back, sent in the order given); TASK-66.2 C4 and C5 (the look-up under the lock); TASK-66.3 C6 (`videoJobReply`).

Files: `shared/src/videos/generate-tool.ts`, `shared/src/mcp/server.ts`, `shared/src/service.ts`. **Not needed:** `app.ts` (it already passes `uploads` to the MCP endpoint) and `video-job-reply.ts` (C6). No new error code, migration or production test hook.

## C1. The input and the description

The strict object gains one optional field; the others stay:

| Field | Schema | Bounds |
|---|---|---|
| `images` | `z.array(z.string().max(512)).max(18).optional()` | 0 to 18 upload references. `[]` means the same as absent |

There is no minimum length: an empty string is a malformed reference, refused as unavailable (C5), as `inspect_upload` does.

It is listed as `{ type: 'array', maxItems: 18, items: { type: 'string', maxLength: 512 } }`. `required` stays `['request_id', 'prompt']`, `additionalProperties` stays `false`, and there is no `anyOf`.

The description becomes:

> Start a video job from a text prompt, with up to 18 images if wanted. Give images as the upload references that create_upload_link's page returns: each image is used in the role chosen at its upload (first frame, last frame or reference), and an upload serves one job only. Give each new request a request ID of your own: the same request ID with the same inputs, images in the same order included, returns the same job and never starts another, and the same request ID with other inputs is refused. Without a duration or a resolution the reply lists the model options and starts nothing: choose from them, then send the confirmed request under a new request ID. Without a model the configured default model for the kind of input is used. In fake mode the job is a fixture job that completes 5 seconds after acceptance, makes no video and spends no credits. A refused request or an options reply reserved nothing.

Tests pin these substrings, beside TASK-66.6 C1's six: `up to 18 images`, `upload references`, `create_upload_link`, `first frame, last frame or reference`, `same order`, `one job only`.

## C2. The dependency

`GenerateVideoToolDependencies` gains `uploads: Pick<UploadService, 'inspect'>` (required). `buildServer` (`mcp/server.ts`) passes `uploads: deps.uploads`.

## C3. The mappings

- **Input to `VideoRequestInput`:** `images` <- `images`, exactly as given, absent when absent. The same object goes to both look-ups and to the reservation.
- **Roles to `VideoRequest`:** from the `role` of each `UploadMetadata` that `inspect` returned, in the order given: `frameImages` = every role that is `first_frame` or `last_frame`, **repeats kept**, so that `resolveVideoRequest` refuses two first frames instead of one being dropped; `referenceImages` = the number of `reference` roles. The caller never states a role.
- **Resolved request to `VideoJobSettings`:** `mode`, `frameImages` and `referenceImages` <- the same fields of the `ResolvedVideoRequest`. A frame together with references is mode `image`.

An upload's role never changes after it is saved, so the roles resolved here are the ones the reservation's claims store.

## C4. The handler's order

0. Blank prompt, then NUL (unchanged), then **a reference given twice**: two equal strings in `images` are refused (C5). Nothing is read.
1. The first `lookup`, unchanged. It precedes every `inspect`, so a retry whose uploads its own job consumed returns the job.
2. **The inputs:**
   - a. `await uploads.inspect(principal.userId, reference)` for each image, one after the other, in the order given. The first refusal ends the loop.
   - b. When `inspect` throws an exposed `AppError` with code `not_found`, **the second look-up** runs, once: `videoJobs.lookup(principal.userId, request_id, input)`. A job is replied exactly as one found in step 1. The conflict refusal is refused as in step 1. `null` gives the unavailable refusal (C5). Any other throw of `inspect` passes on, with no look-up.
   - c. The catalog, then `resolveVideoRequest` with C3's roles, as today.
3. The price confirmation, unchanged. It now also serves image requests: the options are those of the model resolved for the roles, and the uploads stay unclaimed.
4. `start`, with C3's `input` and `settings`. Its `not_found` refusal is extended (C5). **There is no look-up after it.**
5. The reply, unchanged (C6).

Why step 2b suffices: a job's row and its claims commit together (TASK-67.1 C3). When an identical call's claim made `inspect` refuse, that call's row is therefore already visible.

## C5. The refusals added

Each is an exposed `AppError`, replied by `guarded`. In every row no `video_jobs` row is written, `submitVideo` is not called, and this call leaves no upload claimed.

| Case | From | Code, status | Text the caller sees |
|---|---|---|---|
| over 18 images, a reference over 512 characters | the SDK, schema | (tool result) | starts `Input validation error: Invalid arguments for tool generate_video:` |
| a reference given twice | the tool, step 0 | `invalid_request` 400 | `An upload reference is given more than once. Nothing was reserved or submitted.` |
| a reference that is malformed, unknown, another user's, claimed, consumed or expired, and no job under this request ID | `inspect`, step 2b | `not_found` 404 | `Upload reference is unavailable. Nothing was reserved or submitted.` |
| an upload taken or expired between `inspect` and the reservation | `start`, the claim | `not_found` 404 | the same text |
| the roles do not suit the model, or no model | `resolveVideoRequest` | `invalid_request` 400 | its text, then ` Nothing was reserved.` (TASK-66.6 C4's row, unchanged) |

The lower text `Upload reference is unavailable` has no full stop: the tool adds it. The lower layers' texts do not change.

## C6. The reply

`videoJobReply` is unchanged: `settings.mode` already shows `image` or `reference`. The reply carries no upload reference, role list or count: the caller sent them, and criterion 5 asks for the mode only.

## C7. `ServiceResources.openRouter` (`service.ts`)

```ts
  /** The OpenRouter client every service uses, in place of the one the config selects. Only a test or a walk gives one. */
  openRouter?: OpenRouterClient; // from ./openrouter/client.ts
```

When given, it is the one client of the whole service: the job service, the model catalog and `createApp` (key checks) all get it, `selectOpenRouterClient` is not called and `fetch` is unused. When absent, nothing changes. It changes no other setting: `config.mediaProvider` still decides the provider gate and the model policy. `main.ts` is not edited and passes `{ logger, database }` only.

## C8. Test support (`shared/tests/support/video-tool.ts`)

- `VideoToolAppOptions` gains `uploads?: UploadService` (`videoUploads(db)` unless given). `videoToolApp` gives that one service to both the job service and `buildTestApp`.
- A wrapper that forces the interleavings, with no production hook:

```ts
/** `uploads`, whose `inspect` signals `arrived`, then waits for `release()`: before it reads, or after it has read. */
export function holdInspect(uploads: UploadService, when: 'before' | 'after'):
  { uploads: UploadService; arrived: Promise<void>; release: () => void };
```

**How an interleaving is forced.** Two apps over one database and one upload service: `second` is built with the held `uploads`, `first` with the plain one. Start the second call; await `arrived` (it has passed the first look-up and found no job); do the competing act to its end; `release()`; await the second call. Release in a `finally`, so that a failure does not hang.

**Trap:** holding only the first call, in its `submitVideo`, does not test this. A second call that starts after the first has claimed the upload finds the job in step 1 and never reaches the second look-up.

## C9. Tests

One case for each row; no cross product. `inspect`'s own refusals, `resolveVideoRequest`'s matrix and the service's claims are pinned already. Every image has bytes of its own. PostgreSQL 18, the fake provider, synthetic images.

New `shared/tests/integration/generate-video-images.spec.ts`:

- **Accepted**, through MCP, 720p, 16:9. Each asserts the reply's `mode`, `model` and `default_model`, the row's `settings` (`uploads` included) and the one submission's `images` (role, content type, length and bytes, in the order given):

| Images, in order | Model given | Seconds | Expect |
|---|---|---|---|
| `last_frame`, `first_frame` | none | 5 | `image`, default `fixture/frame-video`, `frameImages` `['first_frame', 'last_frame']`, `referenceImages` 0 |
| `reference`, `reference` | none | 4 | `reference`, default `fixture/reference-video`, `[]`, 2 |
| `reference`, `first_frame` | `fixture/reference-video` | 4 | `image`, not default, `['first_frame']`, 1 |
| `images: []` | none | 5 | `text`, default `fixture/text-video`, no `uploads` key, submission `images: []` |

- **Options:** one `first_frame`, no duration: the options of `fixture/frame-video`, upload unclaimed; then the confirmed request with the same upload under a new request ID is accepted.
- **Refused**, each asserting the exact text, no row, no submission, and every upload of the request unclaimed:
  - a `last_frame` on `fixture/first-frame-video`, 5 seconds: `fixture/first-frame-video does not accept a last_frame image. It accepts only: first_frame. Models in the catalog that support this request: fixture/frame-video. Nothing was submitted: choose a model and settings, then try again. Nothing was reserved.`
  - two `first_frame` uploads: `Only one first_frame image can be supplied. Nothing was submitted. Nothing was reserved.`
  - the user's own free upload, then another user's
  - one reference twice
  - 19 references; one of 513 characters (schema; no upload needed)
- **Same request ID, after an accepted image job:** the identical call returns the same job, with one submission in all; another image under that ID is the conflict (`Request ID already has different inputs. Nothing was reserved or submitted.`), that image unclaimed.

New `shared/tests/integration/generate-video-concurrency.spec.ts`:

- Five concurrent identical text calls: no error, equal `request_id` and `created_at`, at least one `submitted`, one row, one submission. The replies are not compared whole (TASK-66.6, "After Referee Round 1").
- With one `first_frame` upload and C8's hold:

| Held | Competing act | The second call |
|---|---|---|
| `before` | the first, identical call is accepted (V4) | the first job, not an error; one row, one submission in all |
| `before` | a call with the same request ID and image, another prompt, is accepted | the conflict text, not "unavailable"; one row |
| `after` | the first, identical call is accepted | the first job, through `start`; one row, one submission in all |
| `after` | `uploads.claim(userId, reference, <another UUID>)` | the unavailable text; no row, no submission |

New `shared/tests/integration/service-openrouter-client.spec.ts` (C7), through `createService` in fake mode, with a `fetch` that throws and a recording fake whose `listVideoModels` returns one model of a name only it has: an image request on that model is accepted (upload seeded through the returned `uploads`), the fake has the one submission, and `get_openrouter_key_status` calls the given client's `verifyKey`.

`main.ts`: a reading check by the Team lead at Task Check: the file is not in the diff and does not contain `openRouter`. No test: one on its source text would only repeat the line.

**The two allowed edits to existing cases,** both in `generate-video-tool.spec.ts`: the listing case expects eight properties, `images` as C1 lists it, and C1's six substrings too; the schema-refusal row `an images field` is removed, since C5's schema cases replace it. Every other existing test passes unchanged, `app.spec.ts` and `smoke-live.spec.ts` among them: this Task adds no tool.

## C10. The decisions, with their reasons

- **A reference given twice is refused by the tool.** The service would claim it once and send it twice, so a paid request would hold an image the user most likely did not mean to repeat, and it would count twice against the model's limit. Two equal strings are the whole test: a reference has one accepted spelling. It comes before the look-up because no job can have such inputs.
- **A claim refused inside `start` is an ordinary refusal,** in the same words as `inspect`'s. The reservation has rolled back, so "nothing was reserved or submitted" is true. The text does not tell the two moments apart: the caller does the same for both.
- **No second look-up after `start`.** The reservation has already looked the request ID up, under the lock that every reservation takes and before its claims. An identical call that won is therefore returned as `existing` and never reaches the claim. A refused claim means that another request, or expiry, took the upload.
- **The refusal does not say which image it was.** The caller can ask `inspect_upload` about each.

## C11. Facts, run on a stand-in of this contract

With the installed packages and PostgreSQL 18.7:

- F1. zod and the MCP SDK list `images` as C1 says, with no `anyOf`.
- F2. The SDK answers 19 images and a 513-character reference with C5's text, before the handler. 18 references and one of 512 characters reach `inspect`.
- F3. Every text in C5 and every outcome in C9 came out as written, the four held interleavings and the `createService` case included. Two of C9's cases were not run: another user's upload (the unavailable text was seen with malformed references and with the refused claim) and the confirmed request after the options reply.
- F4. The full suite of `shared/` had exactly two failures, the two cases C9 allows to change.

## Criteria traced

- #1: C1, C3, C4; "Accepted" and the listing. The text case is TASK-66.6 C8's, unchanged.
- #2: C4, C5; "Refused" and the last held row. The unknown model is TASK-66.6 C8's case, unchanged.
- #3: C4 steps 1, 2b and 4, C8; the concurrency file and "Same request ID". Another prompt under the ID is TASK-66.6 C8's case, unchanged.
- #4: C7; `service-openrouter-client.spec.ts` and the reading check.
- #5: C1, C6; the `mode` in "Accepted", and the listing case. `app.spec.ts` pins the tool list only and stays as it is.

## Examination (Team lead, 2026-12-22)

Every criterion traces to a clause; each clause names its shapes and its texts; no clause asks for a cross product or for the matrix of resolveVideoRequest or of inspect, both pinned already; the earlier clauses it changes or depends on are cited by Task and clause and none is restated. The writer marked no fact about an outside system as not run: F1 and F2 (zod and the MCP SDK) and F3 and F4 were run on a stand-in with the installed packages and PostgreSQL 18.7. No clause was corrected. Decisions taken with it: a reference given twice is refused by the tool; a claim refused inside start is replied in the words of an inspect refusal, with no look-up after it; the interleavings of V4 are forced by a test wrapper round uploads.inspect, so production gets no hook; a given openRouter is the one client of the whole service.

## Task Check (Team lead, 2026-12-22)

Referee Rounds: 1, GREEN (joined work: code 060a588 and tests 293c188; the concurrency file run six times, no run differed). The Team lead read the code diff (generate-tool.ts, mcp/server.ts, service.ts) and the forced-interleaving tests against the contract, and ran in the Milestone's checkout, on the joined work: format (157 files, no fixes), lint (passed), typecheck (passed), pnpm test (1145 of 1145, 32 files), pnpm run test:integration on PostgreSQL 18.7 (500 of 500, 41 files). Each criterion's proof: #1 and #5 generate-video-images.spec.ts (Accepted, the reply's mode) and the listing case of generate-video-tool.spec.ts; #2 generate-video-images.spec.ts (Refused) and the claim-between case of generate-video-concurrency.spec.ts; #3 generate-video-concurrency.spec.ts (five concurrent calls, the held interleavings) and 'Same request ID' in generate-video-images.spec.ts; #4 service-openrouter-client.spec.ts, and by reading: shared/src/main.ts is not in the diff and does not contain openRouter. The Tester showed 22 new tests failing before the code, named 6 as passing before it (the two schema refusals, the five concurrent text calls, the gate with a given client, two support tests), and eight breaks of a stand-in each failing the tests meant for it.

For TASK-67.3: service-openrouter-client.spec.ts holds a case that the provider gate still refuses under openrouter with a given client; the Task that opens the gate changes it with the other gate tests.
<!-- SECTION:NOTES:END -->
