---
id: TASK-67.3
title: The real submitVideo sends one POST /videos
status: In Progress
assignee: []
created_date: '2026-12-22T10:31:35Z'
updated_date: '2026-12-22T11:26:16Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-67
ordinal: 186000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 3 (TASK-67), spec section 4.2, 'The provider's submitVideo: the real client', with the one real submission already made (real-submission.md; its model, settings and cost are copied into this Task's notes). The real client's placeholder is replaced; the video job service's refusal while the provider is openrouter goes, so lookup's path for a provider other than the fake can run and gets its test; the refusal replies for 403 and 413 are widened (decision 34). No request goes to openrouter.ai: every test uses a mocked fetch.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the request body and the answer mapping are the interface to OpenRouter, and the outcome type is what the job service reads. 2 yes: it is the call that spends a user's money, and it carries the user's key. 3 yes: each provider failure becomes an outcome and a reply the caller sees, and no error may carry the key or the body. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V17, the request (spec 5): POST /videos under the fixed base, with exactly model, prompt, duration, resolution, aspect_ratio when chosen, generate_audio, and frame_images and input_references in the documented item shapes with base64 data URLs; redirect manual, no credentials, a 60-second timeout. Proof: unit with a mocked fetch, the body asserted field by field
- [ ] #2 V17, the answers (spec 5): a 202 and a 200 with a valid id and status are accepted; 400, 401, 402, 403, 404, 413 and 429 are refused; 499, 500, 503, another status, a timeout, a lost connection, a redirect, a non-JSON body, a 2xx without an id, with a 257-character id, or with a missing or unknown status are unknown; no body and no key in any error or log. Proof: unit with a mocked fetch, one case per status and per failure
- [ ] #3 The gate is open: with MEDIA_PROVIDER=openrouter and a mocked fetch, a request is reserved and submitted exactly once, an identical retry returns the job and sends nothing, and the fixture completer never runs for it; the placeholder and the 'not available yet' refusal are gone. Proof: integration through the job service and through createService with a mocked fetch
- [ ] #4 The refusal replies are widened (decision 34): a 413 says the request is too large, its prompt or its images; a 403 says the key was refused, a spending limit is reached, or the prompt was flagged; states, slots and the status mapping are unchanged. Proof: unit (video-job-reply.spec.ts)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 84ae352 (the Milestone's branch after TASK-67.2), 2026-12-22T11:07Z.

The one real submission (spec section 6), copied from docs/specs/v1-video-submissions/real-submission.md: made once by the Manager on 22 December 2026 on the owner's test key, before this Task's contract. Model tbc/mischief-1; 3 seconds, 480p, 16:9, generate_audio false; one synthetic 854 by 480 PNG of 1,945 bytes as first_frame in a data:image/png;base64 URL. Answer: 202, application/json, with id, polling_url and status (pending) and no other field; no redirect. Cost: 1.5 US cents, charged when the job completed. The answer is what the spec, the fakes and the documentation assume, so docs/MODELS.md needs no dated section. It is never made again.

The approved Task Contract (written by the Implementer, examined and approved by the Team lead on 2026-12-22):

# Task Contract: TASK-67.3, The real submitVideo sends one POST /videos

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2 "The provider's `submitVideo`" (the real client), section 5 V17. Manager's decision 34.

Earlier clauses this contract **changes**, each written out below in its new form:

| Clause | Changed in |
|---|---|
| TASK-66.3 C3 (the real client's placeholder) | C1 to C5: it goes |
| TASK-66.3 C1, the comments on `refused` and on `VideoSubmissionImage` only; no type changes | C8 |
| TASK-66.2 C6 (the provider gate), and the "provider gate" row of TASK-66.2 C4's refusals | C6: both go |
| TASK-66.3 C6, `<reason>` for `403` and `413` | C7 |

Clauses it **depends on** (context, no new test): TASK-66.3 C1 (the seam's types; a throw is not an outcome), C5 steps 1 and 2 (`start`, `existing`), C6 (the rest of the reply); TASK-67.1 C4 (the images handed over, the one call, what a throw leaves), C5 (`settle`); TASK-66.2 C3 (`activeVideoJob`), C4 (the other refusals), C5 (the reservation); TASK-67.2 C7 (`ServiceResources.openRouter`).

Sources: **N** = `docs/specs/v1-video-submissions/openrouter-video-api-notes.md`, by section, each with its page's URL. **R** = `real-submission.md` beside it.

Files: `shared/src/openrouter/client.ts`, `shared/src/videos/video-jobs.ts`, `shared/src/videos/video-job-reply.ts`. `provider.ts`, `generate-tool.ts` and `fake.ts` need no change: nothing they say becomes untrue. No new export, error code or migration.

**For everyone who runs code:** nothing goes to `openrouter.ai`. `createService` uses the global `fetch` when none is given, so every `createService` with `MEDIA_PROVIDER=openrouter` gets a mocked `fetch`.

## C1. The request

`createOpenRouterClient(options).submitVideo(submission)` calls `options.fetch` **exactly once**, for every outcome:

| Part | Value |
|---|---|
| URL (first argument, a string) | `https://openrouter.ai/api/v1/videos`: the fixed base and a path |
| `method` | `POST` |
| `headers`, exactly four | `authorization: Bearer <apiKey>`, `content-type: application/json`, `accept: application/json`, `content-length: <the body's length in bytes>` |
| `body` | a `ReadableStream` of the UTF-8 bytes of C2's JSON |
| `duplex` | `'half'`, which `fetch` requires with a stream |
| `redirect`, `credentials` | `'manual'`, `'omit'` |
| `signal` | `AbortSignal.timeout(options.timeoutMs ?? 60_000)`, also in force while the answer's body is read |

- N1: "`POST https://openrouter.ai/api/v1/videos`. Auth: `Authorization: Bearer <key>`, required. Body: `application/json`." R: this request was answered `202`.
- `timeoutMs` stays the one option and overrides both defaults. The `GET`s keep theirs, 18 seconds.
- **Why a stream and not a string: Node's `fetch` sends a string or byte body a second time, by itself, when the answer is `421`** (F1). A stream cannot be replayed, so it is sent once. With the explicit `content-length` the server receives the same headers and bytes as for a string, not a chunked body.
- **What the submit shares with the client's `request` helper:** the base and the protections, by a common sender or by the same values. It does not share that helper's failure handling, which turns every failure into an `OpenRouterError` that cannot tell a timeout, a lost connection and a redirect apart. So C4 is a matrix of its own, pinned here once. The `GET`s' behaviour does not change.

## C2. The body

One JSON object, with these fields and no other:

| Field | Value | Present |
|---|---|---|
| `model`, `prompt` | `submission.model`, `submission.prompt`, unchanged | always |
| `duration`, `resolution` | `settings.duration` (number), `settings.resolution` | always |
| `aspect_ratio` | `settings.aspectRatio` | only when defined |
| `generate_audio` | `settings.generateAudio` | always, `false` included. N1: when it is not set "some providers (e.g. xAI) generate audio, so send `false` for silence" |
| `frame_images` | one item for each image of role `first_frame` or `last_frame`, in the order given | only when there is one |
| `input_references` | one item for each image of role `reference`, in the order given | only when there is one |

```jsonc
{ "type": "image_url", "image_url": { "url": "<data URL>" }, "frame_type": "first_frame" }  // frame_images; or "last_frame"
{ "type": "image_url", "image_url": { "url": "<data URL>" } }                               // input_references
```

The data URL is `data:<image.contentType>;base64,<standard base64, padded, of image.bytes>`.

- Shapes: N1, "`frame_images` items" and "`input_references` items". Data URLs in both: N7, "Each url is a public https:// URL or a base64 data URL" and "images also accept base64 data URLs".
- **An empty list is left out, not sent as `[]`.** Both fields are optional (N1), no page says what an empty array does, and the one real call sent `frame_images` and no `input_references` (R).
- `role` decides the list, and nothing is reordered within one. `byteLength` is not sent and not checked: storage already refuses bytes of another length (TASK-67.1 C4). The client validates nothing else of the submission.

## C3. A key that cannot travel in a header

When `apiKey` does not match `sendableKey`, `fetch` is not called and `submitVideo` rejects with `new AppError('internal', 'The stored OpenRouter key cannot be sent in a header; nothing was sent')` (status 500, `expose` false).

- A throw, because this is a fault of the service and not a provider's answer (TASK-66.3 C1); `refused` with 401 would report an answer nobody gave. The job stays `reserved`. It is unreachable through the settings page, whose own key format is narrower.
- Without the check, `fetch` throws an error that quotes the header, key included (F3).

This is the only rejection `submitVideo` makes on purpose. The body is built before the `try` round `fetch`, so a fault in building it is thrown too and never reported as a lost connection.

## C4. The answers

| Answer | Outcome |
|---|---|
| status 200 to 299, body valid (C5) | `{ outcome: 'accepted', providerJobId: <id> }` |
| exactly `400`, `401`, `402`, `403`, `404`, `413`, `429` | `{ outcome: 'refused', status }` |
| status 300 to 399, or status 0 | `{ outcome: 'unknown', cause: 'redirect' }` |
| every other status, `408`, `409`, `421`, `422`, `499`, `500` and `503` among them | `{ outcome: 'unknown', cause: 'status' }` |
| status 200 to 299, body read but not valid (C5) | `{ outcome: 'unknown', cause: 'unreadable' }` |
| `fetch`, or the read of a 2xx body, fails once the signal has aborted | `{ outcome: 'unknown', cause: 'timeout' }` |
| `fetch`, or the read of a 2xx body, fails otherwise | `{ outcome: 'unknown', cause: 'connection' }` |

- **Refused is safe to free the slot.** N8, over the table of submit errors: "These errors are returned before the job is created, so no job ID is issued and you are not charged."
- **`5xx` is unknown.** N8: "A `5xx` from submit can leave the outcome unknown: the job may still have started and can complete and bill. Don't blindly resubmit after a `5xx`". A `4xx` outside the seven is unknown because the spec names the seven; an unknown answer costs a held slot, a wrong refusal could cost a second charge.
- **A 3xx and an opaque redirect are both unknown, as `redirect`.** Node answers a manual redirect with its real 3xx status (F2). The Fetch standard's opaque redirect has status 0, so both forms get one answer. It is never followed, and `Location` is not read: following would send the key and the job to an address we did not choose. Something answered, so it is not `connection`.
- **No retry of any kind,** and `Retry-After` is not read.

## C5. The answer's body

**Read only for a 2xx.** For every other answer the status alone decides. The body is not read: it can echo the key or the prompt. It is cancelled, and a cancel that fails or never settles does not change or delay the outcome.

A 2xx body is valid when it parses as JSON and has:

- `id`: a string of 1 to 256 characters (`string.length`);
- `status`: one of `pending`, `in_progress`, `completed`, `failed`, `cancelled`, `expired` (N1, "Response `202`").

Only `id` is kept, unchanged. Other fields are ignored, whatever they hold. The `gen-vid-` format is not required: N1 describes it, and its own example `id` does not match it. A 2xx with status `failed` is accepted: it names a job.

**No size cap on a 2xx body.** It comes from one fixed HTTPS host, the timeout bounds it, and the client's other reads have no cap. A cap would turn an accepted, paid job into an unknown one and lose its ID.

**Nothing leaks.** The client logs nothing and gives no logger the `cause`. The caught error is dropped, not wrapped. An outcome holds only C4's fields. The key, the prompt, image data, the provider's body and `polling_url` appear in no outcome, thrown error or log.

## C6. The gate is open (`video-jobs.ts`)

`requireProvider`, its two calls, its comment and its refusal (`not_ready` 503, "Video generation through OpenRouter is not available yet...") go. While `config.mediaProvider` is `openrouter`:

- **`lookup`** is one select by user and request ID on `db`, with no transaction, no advisory lock and no completer. `null`, the job as it stands, or the conflict (TASK-66.2 C4).
- **`reserve`** is TASK-66.2 C5 with TASK-67.1 C3, with no completer. The row has `provider` `'openrouter'`.
- **`start`** is unchanged (TASK-67.1 C4). The provider's outcome settles the job as `submitted`, `rejected` or `submit_unknown`.

No code moves a real job out of `submitted` or `submit_unknown`, or out of a `reserved` that `start` left, and nothing submits it again. It stays active (TASK-66.2 C3), so it holds its slot and blocks a key change until DRAFT-8. The completer does not run for a fake job either while the provider is `openrouter`.

## C7. The refusal replies (`video-job-reply.ts`)

TASK-66.3 C6's `<reason>`, for two statuses:

| Status | `<reason>`, exactly |
|---|---|
| `403` | `The OpenRouter key was refused, a spending limit is reached, or the prompt was flagged: check your key and its limits, or change the prompt.` |
| `413` | `The request is too large, its prompt or its images: shorten the prompt, or use fewer or smaller images.` |

`401` keeps `The OpenRouter key was refused: check your key in the settings.` Every other text stays, and so do the states, the slots and the status mapping. Source: N8's table (403: "a key or guardrail spending limit is reached; or moderation flagged the prompt"; 413: "The text in the request exceeds the moderation budget for the endpoint."); the images' size is the spec's U5.

## C8. Comments brought up to date (`client.ts`)

`VideoSubmissionImage` no longer says the service passes `[]` until Milestone 3. `refused` says one of the seven statuses, not "400 to 499". `timeoutMs` says the default differs for the submit.

## C9. Tests

One case for each row; no cross product. Keys and images are synthetic.

**New `shared/tests/unit/submit-video-real.spec.ts`**, with a mocked `fetch`:

- **The request (C1, C2):** a prompt with non-ASCII characters and four images in the order `reference`, `last_frame`, `first_frame`, `reference`, each with a content type or bytes of its own: one call; every row of C1's table, `content-length` equal to the byte length; `body` is a `ReadableStream`, and its parsed JSON (`new Response(init.body).json()`) strictly equals the whole expected object. `AbortSignal.timeout` was called with 60 000 (`vi.spyOn`), and with 18 000 for `listVideoModels`.
- **What is left out (C2):** a text submission without an aspect ratio: strictly `model`, `prompt`, `duration`, `resolution`, `generate_audio`. One with only a `first_frame`: `frame_images`, no `input_references`.
- **Accepted:** a `202` with the real answer's three fields; a `200` with a 256-character `id`; each of the six statuses.
- **Refused:** each of the seven.
- **Unknown, with its cause:** `301`, `307`, and status 0 (`Response.error()`); `409`, `421`, `422`, `499`, `500`, `503`; not JSON; JSON `null`; `id` absent, empty, a number, 257 characters; `status` absent, unknown; a `fetch` that rejects; one that rejects on abort (short `timeoutMs`); a `202` whose body stream fails, and one whose body fails on abort. `fetch` is called once in each.
- **The body of a refusal is not read (C5):** a `400` whose stream counts pulls (`highWaterMark: 0`) and whose `cancel` never settles: refused, no pull, one cancel.
- **Secrecy (C5):** the key, the prompt and the base64 of an image, echoed by a `401` body, a `500` body, a `202` with a bad `status`, a `202` that is not JSON, a valid `202`'s extra fields and a rejecting `fetch`: in none of the outcomes.
- **C3:** a key with CR LF: the error, without the key in its message or stack; `fetch` not called.
- `selectOpenRouterClient('openrouter', fetch).submitVideo` sends through that `fetch`.

**New `shared/tests/integration/service-openrouter-submit.spec.ts`:** `createService` with `loadConfig({ ...required, MEDIA_PROVIDER: 'openrouter' })`, `uploadObjects: createFakeUploadObjectStore()`, `captureLog()`, and a mocked `fetch` that answers `GET .../videos/models` and `POST .../videos` and throws on anything else. The catalog body has one record:

```json
{ "data": [{ "id": "fixture/live-path-video", "name": "Fixture: Live Path Video", "supported_durations": [5], "supported_resolutions": ["720p"], "supported_aspect_ratios": ["16:9"], "supported_frame_images": ["first_frame"], "generate_audio": false, "input_modalities": [{ "type": "text" }, { "type": "image", "supported_inputs": { "role": { "values": ["first_frame"] } } }] }] }
```

- **Accepted:** `generate_video` with that model and one `first_frame` upload, answered `202`: the reply is `submitted`, `provider` `openrouter`, with TASK-66.3 C6's real meaning; the row holds the `id`; the one `POST` carries the stored key and the upload's bytes. The identical call returns the same job, still one `POST`.
- **Unknown:** the `POST` rejects with an error that quotes the key: `submit_unknown`; the identical call sends nothing; a new request ID is refused at capacity; still one `POST`.
- In both, the log and the replies hold no key and no image base64, and the log no prompt.

**`shared/tests/unit/video-job-reply.spec.ts`:** the `403` and `413` rows expect C7's texts. No other row changes.

**The tests that pin the closed gate or the placeholder,** and what each becomes. No other existing test changes.

| File | Case | Becomes |
|---|---|---|
| `unit/submit-video.spec.ts` | "rejects through the openrouter provider as an internal error, without calling fetch"; "rejects as not implemented, sends nothing and leaves the key out of the message" | removed, with the `AppError` and `createOpenRouterClient` imports and the header comment's mention; the new unit file replaces them |
| `integration/video-job-reservation.spec.ts`, `provider gate` | "refuses reserve and lookup while the provider is openrouter, before any statement" | under `openrouter`: `lookup` is `null`; `reserve` gives a `reserved` row with `provider` `openrouter`; `lookup` then returns it, and is the conflict for another prompt |
| the same | "refuses reserve and lookup even for a matching job, which stays unchanged" | `lookup` returns the seeded job and `reserve` gives it as `existing`, unchanged |
| `integration/video-job-submission.spec.ts` | "throws the provider gate refusal under openrouter and sends nothing" | under `openrouter`, with the recording fake as client: `created`, `submitted`, `provider` `openrouter`. With the clock one hour on, the identical `start` is `existing` and unchanged, a new request ID is refused `perUserLimit(1)`, and there is one submission in all |
| `integration/fixture-completer.spec.ts` | "moves nothing while the provider is openrouter: lookup and reserve are refused at the gate" | under `openrouter`, `lookup` returns the stale fake job (reserved 120 seconds ago) unchanged, a new `reserve` is `reserved`, and the stale row is still unchanged |
| `integration/generate-video-tool.spec.ts` | "refuses in openrouter mode at the provider gate, before reading the catalog" | in `openrouter` mode the request is accepted: `provider` `openrouter`, the real meaning, one row, one submission |
| the same | "refuses in openrouter mode even when a job with the same request ID and inputs exists" | that job (seeded with `provider: 'openrouter'`) is returned; one row, no submission |
| `integration/service-openrouter-client.spec.ts` | "leaves the provider gate to the config" | "leaves the provider to the config": under `openrouter` with a given client, a text request on `givenModel.id` is accepted by that client, the row's `provider` is `openrouter`, and `fetch` is not called |
| `support/video-jobs.ts`, `support/video-tool.ts` | `videoJobRefusals.providerGate`, `generateVideoRefusals.providerGate` | removed, with the count in the comment "The tool passes these three on unchanged" |

## C10. Facts run

On Node 26.15.1 (undici 8.14.1) against a server on 127.0.0.1, with no project client and no other host:

- F1. A `POST` answered `421`: with a string or byte body the server received it **twice**; with a stream, once. With a stream and `content-length`, the server saw that `content-length` and no `transfer-encoding`. `202`, `401`, `408`, `413`, `425`, `429`, `500` and `503` were each received once with a string.
- F2. With `redirect: 'manual'`, `301`, `302`, `303`, `304`, `307` and `308` resolve with that status, type `basic`, and one request.
- F3. A header value with CR LF makes `fetch` reject with a `TypeError` that quotes the whole value.
- F4. `AbortSignal.timeout` rejects `fetch`, or the read of a body already started, and `signal.aborted` is then true. A reset connection and a body cut short reject with it false.

On a stand-in of C1 to C7 in a copy of the repository, with a mocked `fetch`:

- F5. Every outcome of C4 and C5 and the error of C3 came out as written, and the body read back as C2 says. `Response.error()` has status 0.
- F6. The stand-in passes `typecheck`. The existing unit suite then fails in exactly four cases: the two of `submit-video.spec.ts` above and the `403` and `413` rows of `video-job-reply.spec.ts`.

Not run: the integration suite against the stand-in. The integration rows of C9's table come from reading the tests.

## Criteria traced

- #1: C1, C2. #2: C3, C4, C5. #3: C6, and C1's stream (exactly once). #4: C7.

## Examination (Team lead, 2026-12-22)

Every criterion traces to a clause; each clause names its shapes and texts; V17 gets one case per status and per failure and no cross product; the submit does not share the request helper of the GETs, so its failure matrix is pinned once, here; the earlier clauses it changes or depends on are cited by Task and clause and none is restated.

Facts. F1 was run again by the Team lead on Node 26.15.1 against a server on 127.0.0.1: a POST with a string body answered 421 was received twice, and with a stream body and content-length once. F2 to F6 were run by the Implementer on loopback or with a mocked fetch. Each fact about OpenRouter cannot be run (the one real call is made, and no request may go to that host), so the Team lead checked each against the documentation notes: the path, the bearer header and the JSON body (notes section 1; the real call was answered 202); the item shapes (section 1) and data URLs in both image fields (section 7, and section 8: a base64 data URL works on every model that accepts the image input or frame role); the six statuses and the id (section 1; the real answer); that the seven refusals create no job and are not charged, and that a 5xx can leave the outcome unknown (section 8, quoted in C4); the causes of 403 and 413 (section 8). Each quote in the contract matches the notes. No clause was corrected.

Recorded in the Milestone Notes as not run, for the Manager, since only a real call could show them: that OpenRouter accepts the accept header and a body sent as a stream with an explicit content-length (on loopback the server saw the same headers and bytes as for a string body, and no chunked encoding); that OpenRouter answers each of the seven refusal statuses, and a 5xx, as documented; that a data URL is accepted for last_frame and for input_references (the real call sent a first_frame only).

Decisions taken with it: the body is a stream, so that Node cannot send the submit a second time on a 421; an empty image list is left out; the body of an answer that is not 2xx is never read; a 2xx body has no size cap; a 3xx and status 0 are unknown as redirect; a key that cannot travel in a header is a thrown internal error with nothing sent.

## Task Check (Team lead, 2026-12-22)

Referee Rounds: 1, GREEN (joined work: code 282683c and tests 469d603). Before any test ran, the Referee and then the Team lead read every place the tests build the real client or a service in openrouter mode: each gets a mocked fetch or a given fake client, and the one createService with MEDIA_PROVIDER=openrouter (service-openrouter-submit.spec.ts) passes a fetch that answers the two provider routes and throws on anything else. Nothing was sent to openrouter.ai by any agent of this Task.

The Team lead read the code diff (client.ts, video-jobs.ts, video-job-reply.ts) against the contract, and ran in the Milestone's checkout, on the joined work: format (159 files, no fixes), lint (passed), typecheck (passed), pnpm test (1196 of 1196, 33 files), pnpm run test:integration on PostgreSQL 18.7 (503 of 503, 42 files). Each criterion's proof: #1 and #2 unit/submit-video-real.spec.ts (53 tests: the request field by field, each accepted, refused and unknown answer, the unread body, secrecy, the unsendable key); #3 integration/service-openrouter-submit.spec.ts (2), and the changed cases of video-job-reservation, video-job-submission, fixture-completer, generate-video-tool and service-openrouter-client; #4 unit/video-job-reply.spec.ts (the 403 and 413 rows). The Tester showed 64 new or changed tests failing before the code, one passing before it (the 18-second default of the reads), the whole suites passing on a stand-in, and ten faults in the stand-in each failing a test.

What no test shows: that Node resends a string body on a 421 (a mocked fetch cannot; run on loopback by the Implementer and again by the Team lead), and what OpenRouter really answers (the Milestone Notes, 'Facts recorded as not run').
<!-- SECTION:NOTES:END -->
