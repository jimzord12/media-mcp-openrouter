---
id: TASK-66.6
title: generate_video accepts text requests through MCP
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:46Z'
updated_date: '2026-12-12T03:02:00Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.5
  - TASK-66.4
parent_task_id: TASK-66
ordinal: 167000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 6 of Milestone 2 (TASK-66), spec section 4.3, generate_video for text requests, and steps 2, 3 and 9 of section 4.2. The tool is registered with one flat strict input. It returns an existing job first; then reads the catalog (the model catalog cache and the model policy are wired into the service here) and resolves the model and settings or refuses with the compatible models; then confirms the price; then reserves and submits through the video_jobs service; then replies. generate_video joins smoke check 5's tool list (TOOL_NAMES, 10 tools) and the ordered list in app.spec.ts. The input has no images field until Milestone 3 adds it, so the strict schema refuses a request that carries one. Files: shared/src/videos/tools.ts or a new tool file beside it, shared/src/mcp/server.ts, shared/src/app.ts, shared/src/service.ts, shared/scripts/smoke-live.mjs; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a tool schema and its replies, which outside clients and Milestone 3's smoke checks use. 2 yes: the price confirmation is what stops an unconfirmed cost, and V22 rests on database permissions. 3 yes: every refusal reply is what the caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The tool is listed and accepts (spec 4.3): generate_video is the tenth tool, with one flat strict input and no anyOf; a confirmed text request is accepted and the reply holds request_id, status, model, whether the model was the default, the settings, created_at, that it is a fixture job that completes 5 seconds after acceptance and makes no video, and, when the aspect ratio was left out, that the provider chooses it. Proof: tool-level integration through MCP; app.spec.ts's ordered list and smoke-live.spec.ts's check 5 pass with 10 tools
- [x] #2 Refused before any reservation (the Milestone Map, row 2: the text case of V1, and the provider gate): a model, setting or combination the catalog does not support is refused with the compatible models, and a request while the provider is openrouter is refused; each reply says nothing was reserved or submitted. Proof: tool-level integration through MCP, each case asserting no video_jobs row and no fake call
- [x] #3 V9 (spec 5): missing duration or resolution reserves nothing and returns the options; a model that declares no resolutions is refused with that reason instead. Proof: tool-level integration through MCP, two cases: without a duration, the reply lists the model's durations and resolutions and says nothing was reserved, with no row and no fake call; on a fixture model whose resolutions is null, refused with that reason, no options reply, no row, no fake call
- [x] #4 V10 (spec 5): the audio warning appears exactly when audio is not requested and the model's audio flag is not false. Proof: tool-level tests on fixture/frame-video (warning), fixture/first-frame-video (flag null: warning) and fixture/text-video (no warning)
- [x] #5 V22 (spec 5): the service's restricted database user can write and read video_jobs after a migration run as the migration user. Proof: integration against PostgreSQL 18 in Milestone 1's setup (tests/support/database-roles.ts): after the migrations and grants, a fake job is accepted through the service on the restricted role's DATABASE_URL, and its row is read back
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 877a304 on task-66-fake-text-video-jobs, 2026-12-12T02:33:50Z.

Task Contract, approved by the Team lead:

# Task Contract: TASK-66.6, generate_video accepts text requests through MCP

Spec: `docs/specs/v1-video-submissions/spec.md` 4.2 "What `generate_video` does" steps 1, 2, 3, 9; 4.3 `generate_video` (input, Replies); section 5 V1 (text and refusals), V9, V10, V22. Assumptions 5 and 6.
Earlier clauses cited (context, no new tests): TASK-66.2 C2 (`VideoRequestInput`, the fingerprint), C4 (`lookup`, the refusals and their texts), C6 (the provider gate); TASK-66.3 C5 (`start`, `VideoJobStartResult`), C6 (`videoJobReply`, `VideoJobReplyContext`, `meaning`, `notes`), C7; TASK-66.5 C3 (`lookup` runs the completer), C5 (`createService`, `now`, `videoJobs`).
Files: new `shared/src/videos/generate-tool.ts`; `shared/src/mcp/server.ts`, `shared/src/app.ts`, `shared/src/service.ts`, `shared/scripts/smoke-live.mjs`. Not changed: `capabilities.ts`, `video-jobs.ts`, `video-job-reply.ts`, `catalog-cache.ts`, `provider.ts`, `errors.ts`. Not in this Task: `images`, `list_video_models`, the real `submitVideo`.

## C1. The tool and its input (`shared/src/videos/generate-tool.ts`)

```ts
export interface GenerateVideoToolDependencies {
  videoJobs: Pick<VideoJobService, 'lookup' | 'start'>;
  modelCatalog: ModelCatalog;   // from ../openrouter/catalog-cache.ts
  modelPolicy: ModelPolicy;     // from ./capabilities.ts
  logger: Logger;
  principal: Principal;
}
export function registerGenerateVideoTool(server: McpServer, deps: GenerateVideoToolDependencies): void;
```

One `server.registerTool('generate_video', ...)` whose handler is `guarded(logger, 'generate_video', handler)` (`shared/src/mcp/tools.ts`). Input, one flat `z.strictObject` (no union, no `images`):

| Field | Schema | Bounds |
|---|---|---|
| `request_id` | `requestIdSchema` (`db/schema.ts`) | 1 to 80 of `[A-Za-z0-9_-]` |
| `prompt` | `promptSchema` | 1 to 4000 characters; blank refused by the handler (C3) |
| `model` | `z.string().min(1).max(200).optional()` | as the config's model ID length; the catalog decides validity |
| `duration` | `z.number().int().positive().optional()` | a positive safe integer of seconds |
| `resolution` | `z.string().min(1).max(32).optional()` | |
| `aspect_ratio` | `z.string().min(1).max(32).optional()` | |
| `audio` | `z.boolean().optional()` | absent: no audio requested |

- Title `Generate a video`. Annotations `{ readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }` (real mode calls OpenRouter).
- Description, one paragraph, which must contain each of these substrings: `request ID`, `new request ID`, `5 seconds`, `no video`, `no credits`, `reserved nothing`. Its sense: starts a video job from a text prompt; the same request ID with the same inputs returns the same job and never starts another; without a duration or a resolution the reply lists the model's options, to be sent confirmed under a new request ID; without a model the configured default is used; in fake mode the job is a fixture job that completes 5 seconds after acceptance, makes no video and spends no credits; a refused request or an options reply reserved nothing.
- Library facts, to verify by C8's listing case (no existing test shows them): the SDK lists a Zod strict object as JSON Schema with `additionalProperties: false`, `required: ["request_id", "prompt"]` and no `anyOf` for optional fields; an argument outside the schema (`images`, or any unknown key) is answered by the SDK (`@modelcontextprotocol/server` 2.4.0, `validateToolInput`, read in `dist/mcp-*.mjs`) before the handler runs, as a tool result `isError: true` whose text starts `Input validation error: Invalid arguments for tool generate_video:`.

## C2. The two mappings

**Input to `VideoRequestInput`** (decides the fingerprint, TASK-66.2 C2): `prompt` <- `prompt` exactly as given; `model` <- `model`; `duration` <- `duration`; `resolution` <- `resolution`; `aspectRatio` <- `aspect_ratio`; `audio` <- `audio`. A field absent in the input is absent as a key (`exactOptionalPropertyTypes`); nothing is trimmed or defaulted. The same object goes to `lookup` (step 1) and in the reservation (step 4).

**Input to `VideoRequest`** (for `resolveVideoRequest`): `{ model, frameImages: [], referenceImages: 0, duration, resolution, aspectRatio: aspect_ratio, generateAudio: audio }`, absent fields absent.

**Resolved request to `VideoJobReservation`** (step 4): `{ userId: principal.userId, requestId: request_id, input: <the VideoRequestInput above>, model: resolved.model, settings }`, with `settings: VideoJobSettings = { mode: resolved.mode /* 'text' */, frameImages: [], referenceImages: 0, duration: resolved.duration, resolution: resolved.resolution /* catalog spelling */, aspectRatio: resolved.aspectRatio /* key only when present */, generateAudio: resolved.generateAudio }`. So `resolution: '720P'` is fingerprinted as `720P` and stored as `720p`.

## C3. The handler, in order

0. **Blank prompt:** `prompt.trim() === ''` throws `invalid_request` 400 `The prompt must not be blank. Nothing was reserved or submitted.` Nothing is read.
1. **Step 1:** `job = await videoJobs.lookup(principal.userId, request_id, input)`. The gate (TASK-66.2 C6) and the conflict throw here, before any catalog read. A job found goes straight to step 9 (existing job): nothing is resolved, reserved or sent, whatever the catalog now says and however complete the input is.
2. **Step 2:** `models = await modelCatalog.models()`; then `resolved = resolveVideoRequest(models, modelPolicy, request)`. Either throw is a refusal (C4). `entry = models.find((m) => m.id === resolved.model)` (always found).
3. **Step 3, the price confirmation**, in this order:
   - `entry.resolutions === null` (reachable only with no `resolution` in the input; with one, `resolveVideoRequest` already refused): refused, C4 row "no resolutions".
   - else, `resolved.providerChooses` includes `'duration'` or `'resolution'`: return `jsonResult(<the options reply>)`, a **successful** reply (`isError` absent). Nothing is written: no row, the request ID stays free, so a later complete request under the same ID is a new job.

```ts
interface VideoOptionsReply {
  request_id: string;
  status: 'needs_confirmation';
  model: string;                      // resolved.model
  default_model: boolean;             // resolved.usedDefaultModel
  missing: ('duration' | 'resolution')[]; // in that order, from providerChooses
  durations: number[];                // entry.durations
  resolutions: string[];              // entry.resolutions
  aspect_ratios: string[] | null;     // entry.aspectRatios; null when the catalog lists none
  meaning: 'Nothing was reserved or submitted. Choose a duration and a resolution from these options, then send the confirmed request under a new request ID.';
}
```

   `durations` is never null here: `resolveVideoRequest` refuses a model whose `durations` is null (`<id> cannot be used: the catalog does not show that this model generates video from a prompt.`), so such a model never reaches step 3 (assumption 6 asks confirmation of declared options only). A missing `aspect_ratio` alone does not ask for confirmation.
4. **Steps 4 to 8:** `result = await videoJobs.start(reservation)` (C2). `created` and `existing` (a concurrent identical call) are replied alike. A non-exposed throw (TASK-66.3 C5 step 6) reaches `guarded`: logged, reply `Media service unavailable`.
5. **Step 9:** `jsonResult({ ...videoJobReply(job, context) })` with:
   - `usedDefaultModel = input.model === undefined`, for a new job and an existing one.
   - `audioWarning = input.audio !== true && flag !== false`. For a new job `flag = entry.audio`. For an existing job (step 1) the tool then calls `modelCatalog.models()` and takes `flag` = the `audio` of the entry whose `id === job.model`; when that call rejects, or no entry has that ID, `flag = null` (a warning) and the job is still returned, never an error. A catalog failure here is not logged by the tool (the cache logs its own).

## C4. Every refusal the caller sees

Each is an exposed `AppError` turned into `isError: true` text by `guarded`, except the schema row. "+S" means the tool rethrows the error as `new AppError(code, message + ' ' + S, { status, expose: true })`, same code and status; the texts of `capabilities.ts`, `catalog-cache.ts` and `video-jobs.ts` are not changed. Today's texts say "Nothing was submitted" (resolver, catalog) or "Nothing was reserved" (service), so the tool adds the missing half; the gate's text already says both.

| Case | From | Code, status | Text the caller sees |
|---|---|---|---|
| unknown key, `images`, wrong type, bounds | the SDK, schema | (tool result) | starts `Input validation error: Invalid arguments for tool generate_video:` |
| blank prompt | the tool, step 0 | `invalid_request` 400 | `The prompt must not be blank. Nothing was reserved or submitted.` |
| provider `openrouter` | `lookup`, gate | `not_ready` 503 | `Video generation through OpenRouter is not available yet. Nothing was reserved or submitted.` (unchanged) |
| same request ID, other inputs | `lookup` or `start`, conflict | `conflict` 409 | `Request ID already has different inputs.` +S `Nothing was reserved or submitted.` |
| no usable catalog copy | `modelCatalog.models()` | `catalog_unavailable` 503 | its text +S `Nothing was reserved.` |
| unknown model; unsupported setting or combination; no default | `resolveVideoRequest` | `invalid_request` 400 | its text (reason, compatible models, `Nothing was submitted: ...`) +S `Nothing was reserved.` |
| model declares no resolutions | the tool, step 3 | `invalid_request` 400 | `The catalog declares no resolutions for <id>, so no resolution can be confirmed. <list> Nothing was reserved or submitted.` |
| no key | `start`, reserve | `invalid_request` 400 | `Set your OpenRouter key first. Nothing was reserved.` (unchanged: refused before any submission) |
| at capacity, per user / total | `start`, reserve | `not_ready` 429 | TASK-66.2 C4 texts, unchanged (the spec's at-capacity row asks only "nothing reserved") |
| revoked user | `start`, reserve | `unauthorized` 401 | unchanged; reachable only if revoked between the route's authentication and the reservation; no test |

`<list>` for the no-resolutions row: the IDs of `compatibleModels(models, modelPolicy, request)` (exported by `capabilities.ts`) whose entry has `resolutions !== null`, in catalog order, written as `resolveVideoRequest` writes its list: `Models in the catalog that support this request: a, b.`, at most 10 IDs then `, and <n> more`; with none, `No model in the catalog supports this combination of inputs and settings.` In every row before `start`, and in each `start` refusal, no row is written and the fake records no call.

## C5. Wiring

- **`shared/src/service.ts`:** `createService` builds, once per service: `modelCatalog = createModelCatalog({ client: openRouter /* the selected client */, ttlMs: config.modelCatalogTtlSeconds * 1000, maxStaleMs: config.modelCatalogMaxStaleSeconds * 1000, logger, now: () => now().getTime() })` and `modelPolicy = selectModelPolicy(config)`, and passes both and the `videoJobs` it already builds to `createApp`. It still returns `{ app, uploads, videoJobs }`; the "does not use it yet" comment goes.
- **`shared/src/app.ts`:** `AppDependencies` gains required `videoJobs: VideoJobService`, `modelCatalog: ModelCatalog`, `modelPolicy: ModelPolicy`, passed on to `createMcpEndpoint`.
- **`shared/src/mcp/server.ts`:** `McpDependencies` gains the same three. `buildServer` calls, after `registerUploadTools`, `registerGenerateVideoTool(server, { videoJobs, modelCatalog, modelPolicy, logger /* the per-request child */, principal })`. The tool list's order: `get_service_info`, `get_account`, `mobile_fixture`, `get_openrouter_key_status`, `set_openrouter_key`, `replace_openrouter_key`, `clear_openrouter_key`, `create_upload_link`, `inspect_upload`, `generate_video` (tenth).
- **`shared/scripts/smoke-live.mjs`:** `TOOL_NAMES` gains `'generate_video'` as its last entry (10 names); nothing else in the script changes.

## C6. V22: the restricted role accepts a job

On `createRoleDatabase()` (`tests/support/database-roles.ts`): as the migration role, `runMigrations` then `grantServiceAccess(db, database.serviceRole)` (`src/db/grants.ts`) on a handle to `migrationUrl`; then a handle on `serviceUrl` only; `createService(loadConfig(required), { logger, database: <service handle> })`; `createUserWithKey(<service handle>.db)`; `videoJobs.start(textReservation(userId, 'restricted-role'))` gives `created`, status `submitted`; the row selected from `video_jobs` by its `id` on the same service handle has `status 'submitted'`, `user_id` the user, `provider 'fake'`. No product code changes for this clause.

## C7. Tool-level test harness (new `shared/tests/support/video-tool.ts`)

- `nullResolutionModel: VideoModel`: `{ id: 'fixture/no-resolution-video', name: 'Fixture: No Resolution Video', inputs: ['text'], frameRoles: [], durations: [4, 8], resolutions: null, aspectRatios: ['16:9'], sizes: null, audio: false }`.
- `videoToolApp(db, options?: { mediaProvider?: 'fake' | 'openrouter'; models?: readonly VideoModel[]; modelCatalog?: ModelCatalog; generationLimitTotal?: number })` returns `{ app, fake, log }`: `buildTestApp` with `users: createUserService(db)`, `keyStore: videoKeyStore(db)`, `config.mediaProvider`, `videoJobs: createVideoJobService(db, { config: { mediaProvider, generationLimitPerUser: 1, generationLimitTotal: <given, default 100> }, openRouter: fake, keyStore, uploads: videoUploads(db) })` with `fake = createFakeOpenRouterClient()`, `modelCatalog` given or `{ models: async () => models ?? fakeVideoModels }`, `modelPolicy: selectModelPolicy({ mediaProvider: 'fake', videoDefaultModels: { text: null, image: null, reference: null }, videoReferenceModels: [] })`. A failing catalog is a real one: `createModelCatalog({ client: { listVideoModels: async () => { throw new Error('down') } }, ttlMs: 60_000, maxStaleMs: 60_000, logger })`.
- `createToolUser(db, { withKey = true })`: `{ userId, token }` from `createUserService(db).create`, then the key through `videoKeyStore(db).change` when `withKey`.
- `callGenerateVideo(app, token, args)`: `connectClient(app, token, 'auto')`, `callTool({ name: 'generate_video', arguments: args })`, closes the client, returns the result.
- `videoJobRowCount(db, userId)`.
`tests/support/app.ts` gains `stubVideoJobs: VideoJobService` (every method `unused`) and `stubModelCatalog: ModelCatalog` (`models: unused`), and `buildTestApp`'s defaults gain `videoJobs: stubVideoJobs`, `modelCatalog: stubModelCatalog`, `modelPolicy` (the fixture policy above).

## C8. Tests

New files (PostgreSQL 18 through `createTestDatabase`, the fake provider, synthetic keys; each case a user of its own):

- `shared/tests/integration/generate-video-tool.spec.ts` (C1 to C4, criteria 1 and 2):
  - listing: `generate_video` is the tenth name; its `inputSchema` has exactly the seven properties, `required` `['request_id', 'prompt']`, `additionalProperties: false`, and its JSON has no `anyOf`; title, annotations, the description's six substrings.
  - accepted: `fixture/text-video`, 5, `720p`, `16:9`: `isError` falsy; `structuredContent` is `videoJobReply` of the row with `default_model: false`, `status: 'submitted'`, `provider: 'fake'`, settings `{ mode: 'text', duration: 5, resolution: '720p', aspect_ratio: '16:9', audio: false }`, the fixture `meaning`, `notes: []`; `content` is the same JSON as text; one row; the fake's one submission has that model, prompt and settings, `images: []`.
  - no model and no aspect ratio: `model: 'fixture/text-video'`, `default_model: true`, no `aspect_ratio`, `notes: ['The provider chooses the aspect ratio.']`.
  - `resolution: '720P'`: stored `720p`; the same call again returns the same job (C2).
  - identical retry: the same reply's `request_id`, `created_at`, one row, still one fake submission.
  - refusals, each asserting `isError: true`, its C4 text, no new row and no new fake call: `images: ['x']`; blank prompt `'   '`; `mediaProvider: 'openrouter'` (also with a seeded matching job: still refused); conflict (another prompt under an accepted ID: one row); failing catalog; unknown model `fixture/none`; duration 7 on `fixture/text-video` (text holds `fixture/frame-video`); `audio: true` on `fixture/text-video`; no key; a second request ID while the first job is active (`perUserLimit(1)` text).
- `shared/tests/integration/generate-video-confirmation.spec.ts` (V9, criterion 3): no `duration`: the options reply exactly (`missing: ['duration']`, durations `[3, 5]`, resolutions `['480p', '720p']`, aspect ratios `['16:9', '9:16']`), no row, no call; no `resolution`: `missing: ['resolution']`; neither: both; after an options reply, a complete request under the same ID is accepted; with `models: [...fakeVideoModels, nullResolutionModel]`, `fixture/no-resolution-video`, duration 4, no resolution: the no-resolutions refusal with the list `fixture/frame-video, fixture/reference-video`, no options, no row, no call; with `resolution: '720p'`: `resolveVideoRequest`'s text +S.
- `shared/tests/integration/generate-video-audio.spec.ts` (V10, criterion 4), each with duration 5, `720p`, `16:9`, no `audio`: `fixture/frame-video` warns; `fixture/first-frame-video` warns; `fixture/text-video` does not; `fixture/frame-video` with `audio: true` does not. Existing job: the `frame-video` retry warns again; the same retry on an app over the same database with the failing catalog returns the job (`isError` falsy) with the warning.
- `shared/tests/integration/video-job-restricted-role.spec.ts` (V22, criterion 5): C6.

Allowed edits to existing files, each only this: `shared/tests/unit/app.spec.ts`'s ordered tool list gains `'generate_video'` last; `shared/tests/support/app.ts` as C7 says. Every other file of `pnpm test` and `pnpm run test:integration` in `shared/` passes unchanged, among them `smoke-live.spec.ts` (check 5 passes with 10 names against `createService`; its "extra tool" case still fails check 5), `service.spec.ts`, `service-restart.spec.ts`, `service-info-storage.spec.ts`, `migration-grants.spec.ts`, `catalog-cache.spec.ts`, `capabilities.spec.ts`, `provider.spec.ts`. `tests/support/smoke.ts` pins no tool list and needs no change. No root test pins this tool list (root `tests/t01.test.mjs` lists the root server's tools). Until the branches are joined, the Implementer's worktree fails `typecheck` in `tests/support/app.ts` only.

## Criteria traced

- #1 listed and accepted: C1, C2, C3 steps 4 and 5, C5; `generate-video-tool.spec.ts`, `app.spec.ts`, `smoke-live.spec.ts`.
- #2 refused before any reservation: C3 steps 0 to 2, C4; the refusal cases of `generate-video-tool.spec.ts`.
- #3 V9: C3 step 3, C4 "no resolutions"; `generate-video-confirmation.spec.ts`.
- #4 V10: C3 step 5; `generate-video-audio.spec.ts`.
- #5 V22: C5 (`createService`), C6; `video-job-restricted-role.spec.ts`.

## Examination (Team lead, 2026-12-12)

Approved, with one change and these additions:

- **Changed, C4's "no key" row:** the spec's Replies table lists "no key" among the refusals that say nothing was reserved or submitted. So the tool rethrows it +S `Nothing was submitted.`, and the caller sees `Set your OpenRouter key first. Nothing was reserved. Nothing was submitted.` (same code and status; the service's text is unchanged). The "no key" case of `generate-video-tool.spec.ts` asserts that text. The at-capacity rows stay unchanged, as the spec's at-capacity row asks only that nothing was reserved.
- The schema's refusal (an `images` field, an unknown key) is the SDK's own text and cannot say that nothing was reserved; nothing runs before it, and its test asserts no row and no call.
- The Tester makes the allowed edits to `app.spec.ts` and `tests/support/app.ts` (C8). Until the branches are joined, the Implementer's worktree fails `typecheck` in `tests/support/app.ts` and fails `app.spec.ts`'s ordered tool list, and any test that builds the app through `buildTestApp` may fail there for the three missing dependencies.
- The library facts of C1 are shown by C8's listing case; if the SDK emits the schema otherwise, the Tester reports it before going on, and does not bend the test to it.

Task Contract, added by the Team lead after Referee Round 1:

## After Referee Round 1 (Team lead, 2026-12-12)

- C3 step 4, "`created` and `existing` (a concurrent identical call) are replied alike", means the tool handles both outcomes the same way: it replies with `videoJobReply` of the job it was given. It does not mean two concurrent callers get equal replies. A concurrent identical call may find the job at step 1 or in `start` while it is still `reserved`, before the first call's submission, and is then answered with the job as it stands (TASK-66.3 C5 step 2; the spec's reply for a retry of a `reserved` job). What holds for two concurrent identical calls: neither is an error; both replies have the same `request_id`, `created_at`, `model`, `default_model` and `settings`; each reply's `status` is `submitted` or `reserved`, with that state's `meaning`, and at least one is `submitted`; one row; one fake submission.

Task Check (Team lead, 2026-12-12). Referee Rounds: 2. Round 1: one failure, Test Side: the case of two concurrent identical calls compared the two replies whole and failed about 1 run in 5 (2 of 10 alone), because the second call may be answered with the job still reserved; the code followed the contract. The Team lead added the section above to the contract, and the Tester changed that one case. Round 2: green (joined work e879d88 on the local branch task-66.6-referee; the changed case 25 of 25; the whole integration suite twice).
The Team lead's own run on the Milestone's branch after the squash: format no fixes; lint passed (138 files, 112 rules, 5 planted violations reported); typecheck passed; pnpm test 1070 of 1070 (28 files); test:integration 445 of 445 (36 files) on PostgreSQL 18.7.

Beyond the contract's list, the Tester added tests/integration/video-tool-support.spec.ts (the new support helpers). The V22 test and those support tests passed before the Task's code existed: V22 needs no product change in this Task. Not tested, by the Tester's report: the TTL, max-stale and clock that createService passes to the catalog cache (read in the diff by the Team lead); the revoked-user refusal through the tool.
<!-- SECTION:NOTES:END -->
