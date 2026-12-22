---
id: TASK-67.4
title: list_video_models lists the offered models
status: In Progress
assignee: []
created_date: '2026-12-22T10:31:36Z'
updated_date: '2026-12-22T11:40:53Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-67
ordinal: 187000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 3 (TASK-67), spec section 4.3, list_video_models: a read-only tool with an optional model input. It lists the catalog models offered for prompt-to-video, each with its frame roles, durations, resolutions, aspect ratios, audio flag, whether and how many reference images it accepts (from the model policy), and which input modes it is the configured default for; no prices. It is the eleventh tool, so TOOL_NAMES in shared/scripts/smoke-live.mjs and the ordered list in app.spec.ts change in the same commit.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a new tool schema and reply, which outside clients and the phone check use. 2 no. 3 yes: the refusal of a model that is not offered, and the 503 when the catalog has no usable copy, are what the caller sees. 4 yes, but 1 and 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V18, the list (spec 5): the tool lists exactly the models generate_video accepts for prompt-to-video, each with its options, its reference capability and the input modes it is the default for, and no price. Proof: unit on the fake catalog and on the recorded fixture openrouter-video-models.json; tool-level integration through MCP
- [ ] #2 V18, one model (spec 5): with model, only that model; a model that is not offered is refused; with no usable catalog copy, the existing 503 refusal. Proof: tool-level integration
- [ ] #3 Both tools are listed (V19's first half): list_video_models is the eleventh tool, read-only (readOnlyHint true), with one flat input. Proof: app.spec.ts's ordered list and smoke-live.spec.ts's check 5 pass with 11 tools
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit d13c076 (the Milestone's branch after TASK-67.3), 2026-12-22T11:26Z.

The approved Task Contract (written by the Implementer, examined and approved by the Team lead on 2026-12-22):

# Task Contract: TASK-67.4, list_video_models lists the offered models

Spec section 4.3 "`list_video_models`", V18, and the first half of V19. Written at commit d13c076.

**Earlier clauses.** Changed: the tool list's order in TASK-66.6 C5 (new form in C5 below). Depended on, unchanged: TASK-66.6 C1 (how a tool is registered), C3 step 3 and C4 "model declares no resolutions" (why such a model is refused), C4 "no usable catalog copy" (the cache's own text, here without the suffix), C5 (wiring of the catalog and the policy), C7 (`videoToolApp`); TASK-67.2 C3 (which images make mode `image` or `reference`).

## C1. The tool and its input (new `shared/src/videos/models-tool.ts`)

```ts
export interface ListVideoModelsToolDependencies {
  modelCatalog: ModelCatalog;
  modelPolicy: ModelPolicy;
  logger: Logger;
}
export function registerListVideoModelsTool(server: McpServer, deps: ListVideoModelsToolDependencies): void;
```

- Name `list_video_models`. Title `Video models`. The handler is wrapped in `guarded(logger, 'list_video_models', ...)`.
- Input: `z.strictObject({ model: z.string().min(1).max(200).optional() })`, the bounds of `generate_video`'s `model`. It is listed as `type: 'object'`, `properties: { model: { type: 'string', minLength: 1, maxLength: 200 } }`, `additionalProperties: false`, with no `required` and no `anyOf`. A call without `arguments` is the same as `{}`.
- Annotations: `{ readOnlyHint: true, idempotentHint: true, openWorldHint: true }`. Open world because a catalog refresh reads OpenRouter in real mode, as `get_openrouter_key_status` has it.
- Description:

> List the video models generate_video can use for a prompt, each with the frame image roles, durations in seconds, resolutions and aspect ratios it offers, whether it can make audio, how many reference images it accepts, and the kinds of input it is the default model for. Use it to choose a duration and a resolution before calling generate_video. Give a model ID to see only that model. Some models offer a resolution only at some aspect ratios, so choose an aspect ratio too. An option shown as null cannot be requested. For a kind of input that no model in the full list is the default for, generate_video needs a model named. Prices are not shown. It starts nothing and spends no credits.

Tests pin these substrings: `generate_video`, `a duration and a resolution`, `aspect ratio too`, `null cannot be requested`, `needs a model named`, `Prices are not shown`, `starts nothing`.

The tool needs no OpenRouter key and works alike in both provider modes. It reads the catalog once per call, and touches no job, upload or key.

## C2. What "offered" is: one rule, shared with `generate_video`

A model is offered when `generate_video`'s own resolver accepts a request that names it and nothing else: no image, no setting. With the code as it stands that is exactly "text input and declared durations" (docs/MODELS.md). The tool states no condition of its own; it calls `capabilities.ts`, **which does not change**:

```ts
const promptOnly: VideoRequest = { frameImages: [], referenceImages: 0 };
```

- **The list:** the models whose ID is in `compatibleModels(models, policy, promptOnly)`.
- **One model:** `resolveVideoRequest(models, policy, { ...promptOnly, model })`. It returns that model or throws the refusal (C4). `model` is matched exactly, as `generate_video` matches it.

Both go through the resolver's one model check, so a later change to what is accepted changes the list with it. The tests (C6) check the result against the resolver and against a written-out list of the unlisted models, so a second, drifting rule in the tool would fail.

**A model that declares no resolutions is listed,** with `resolutions: null` and the note of C3. The spec defines the listed set by text input and durations, and the resolver accepts the model; it is `generate_video`'s price confirmation that then refuses it. Leaving it out would need a second rule here, and a false "not offered" when it is asked for by ID. The note keeps a caller from choosing it. No offered model of the recorded fixture is such a model.

## C3. The reply

The same shape for the list and for one model, which is a list of one: `jsonResult({ models: offeredVideoModels(...) })`.

```ts
export interface ListedVideoModel {
  id: string;
  name: string;
  frame_roles: FrameRole[];
  durations: number[];
  resolutions: string[] | null;
  aspect_ratios: string[] | null;
  audio: boolean | null;
  reference_images: { max_images: number; with_frame_images: boolean } | null;
  default_for: InputMode[];
  notes: string[];
}
/** Pure. Without `model`, every offered model; with it, that one, or the resolver's refusal thrown. */
export function offeredVideoModels(
  models: readonly VideoModel[],
  policy: ModelPolicy,
  model?: string,
): ListedVideoModel[];
```

| Field | From | Value |
|---|---|---|
| `id`, `name` | catalog | as they are |
| `frame_roles` | catalog `frameRoles` | `[]` when it accepts no frame image |
| `durations` | catalog | whole seconds, ascending. Never null: an offered model declares them |
| `resolutions`, `aspect_ratios` | catalog `resolutions`, `aspectRatios` | the catalog's spelling and order; `null` when it declares none |
| `audio` | catalog | `true`, `false`, or `null` when the catalog does not say |
| `reference_images` | the policy's `referenceModels` entry whose `model` is the ID | `max_images` <- `maxImages`, `with_frame_images` <- `withFrames`. `null` with no entry, and also when the catalog entry has no `image` input, since `generate_video` then refuses every reference |
| `default_for` | the policy's `defaults` | the modes whose default is this ID, in the order `text`, `image`, `reference`; `[]` for none |
| `notes` | the tool | `[]`, or for `resolutions: null` exactly `['The catalog declares no resolutions for this model, so generate_video cannot confirm one and refuses it.']` |

- **Order:** the catalog's, in both provider modes. Neither defaults nor names move a model.
- **No other field:** no price, no `sizes`, no `inputs`.
- **A default that is not set** appears on no model. **A configured default or reference model that is not offered** (not in the catalog, or without text input or durations) appears nowhere either, and adds no entry and no error. In both cases a request of that kind without a model is refused by `generate_video`, which is what the description says of a kind of input no listed model is the default for.
- `default_for` states the configuration, not a check: a default for `image` whose `frame_roles` is `[]` is still shown as configured.
- A catalog with no offered model gives `models: []`, a successful reply.

## C4. The refusals

Each is a tool result with `isError: true` and one text, no `structuredContent`. The tool adds no text of its own and no suffix: it reserves nothing in any case.

| Case | From | Code, status | Text |
|---|---|---|---|
| `model` empty or over 200 characters, wrong type; an unknown key | the SDK, schema | (tool result) | starts `Input validation error: Invalid arguments for tool list_video_models:` |
| no usable catalog copy, with or without `model` | `modelCatalog.models()` | `catalog_unavailable` 503 | `The video model catalog is unavailable right now, so the request was not validated and nothing was submitted. Try again shortly.` |
| `model` only white space | the resolver | `invalid_request` 400 | `The model must not be empty. Nothing was submitted.` |
| `model` not in the catalog | the resolver | `invalid_request` 400 | `<id> is not in OpenRouter's video model catalog. <list> <end>` |
| `model` in the catalog, not offered | the resolver | `invalid_request` 400 | `<id> cannot be used: the catalog does not show that this model generates video from a prompt. <list> <end>` |

`<list>` is the resolver's list of the offered models, `Models in the catalog that support this request: a, b.` (at most 10, then `, and <n> more`). `<end>` is `Nothing was submitted: choose a model and settings, then try again.` The catalog is read before a blank `model` is looked at. Any other error is answered by `guarded`, as for every tool.

## C5. Registration, and the tool list

- **`shared/src/mcp/server.ts`:** `buildServer` calls, after `registerGenerateVideoTool`, `registerListVideoModelsTool(server, { modelCatalog: deps.modelCatalog, modelPolicy: deps.modelPolicy, logger })`. `McpDependencies` does not change.
- **The tool list's order** (replaces the list in TASK-66.6 C5): `get_service_info`, `get_account`, `mobile_fixture`, `get_openrouter_key_status`, `set_openrouter_key`, `replace_openrouter_key`, `clear_openrouter_key`, `create_upload_link`, `inspect_upload`, `generate_video`, `list_video_models` (eleventh, last).
- **`shared/scripts/smoke-live.mjs`:** `TOOL_NAMES` gains `'list_video_models'` as its last entry (11 names). Nothing else in it changes.

## C6. Tests

The resolver's and the cache's matrices are pinned already: one case for each row below, no cross product.

**New `shared/tests/unit/list-video-models.spec.ts`,** on `offeredVideoModels`:

- **The recorded fixture**, with an empty policy (no defaults, no reference models). 24 of the 30 models are listed, in catalog order. The six not listed are exactly `heygen/heygen-avatar-6-turbo`, `heygen/heygen-avatar-6`, `black-forest-labs/flux-video-edit`, `heygen/avatar-iv`, `black-forest-labs/flux-video-upscale`, `runway/aleph-2`. Every listed model, taken through `resolveVideoRequest` with its first duration, first resolution and first aspect ratio, resolves; every unlisted one, named alone, is refused. Every listed model has `default_for: []` and `reference_images: null`. One model is compared whole: `tbc/mischief-1`, with the values of its catalog entry.
- **The fake catalog** with the fixture policy: the four entries compared whole, in the order `fixture/text-video` (`default_for: ['text']`), `fixture/frame-video` (`['image']`), `fixture/first-frame-video` (`[]`, `audio: null`), `fixture/reference-video` (`['reference']`, `reference_images: { max_images: 3, with_frame_images: true }`). `fixture/avatar` is absent. The whole comparison is also the proof that there is no price field.
- **The policy**, on the fake catalog, one case each: one model the default for all three modes gives `['text', 'image', 'reference']`; a default and a reference model that are not in the catalog, and `fixture/avatar` as both, show nowhere and add no entry; a reference entry for `fixture/text-video` (no image input) gives `reference_images: null`; an entry with `withFrames: false` gives `with_frame_images: false`.
- **Undeclared options:** `nullResolutionModel` is listed with `resolutions: null` and the note; `nullAspectRatioModel` with `aspect_ratios: null` and `notes: []`.

**New `shared/tests/integration/list-video-models-tool.spec.ts`,** through MCP with `videoToolApp` and a user **without** a key:

- Listing: the eleventh and last name; the input schema, title, annotations and description substrings of C1.
- No `model`: the four fake models, by ID and in order; text and structured content are the same JSON.
- `model: 'fixture/frame-video'`: only that model, equal to its entry in the list.
- Refused, with the exact text of C4: `fixture/none`; `fixture/avatar`; `'   '`; the failing catalog (`failingModelCatalog`), without `model`. By the text's start: `''`, 201 characters, an unknown key.
- `mediaProvider: 'openrouter'`: the list is still answered.
- The list serves its purpose, with a user **with** a key: a model's first duration, resolution and aspect ratio, read from the reply, are accepted by `generate_video`.

**Allowed edits to existing tests,** each only the name `'list_video_models'` added last to an ordered list: `shared/tests/unit/app.spec.ts`, and `toolNames` in `shared/tests/integration/generate-video-tool.spec.ts`, a third place that pins the whole list. Every other existing test passes unchanged, `smoke-live.spec.ts` among them: its check 5 passes with 11 names, and its extra-tool case still fails check 5.

A helper both the new integration file and another file need goes to `shared/tests/support/video-tool.ts`. No real host is called: the catalog is the fake's or the recorded fixture's.

## Criteria traced

- #1, the list: C2, C3; the unit file, and the integration file's list and purpose cases.
- #2, one model: C2, C3, C4; the integration file's one-model and refusal cases.
- #3, both tools listed: C1, C5; `app.spec.ts`, `smoke-live.spec.ts` check 5, the listing case.

## Examination (Team lead, 2026-12-22)

Every criterion traces to a clause; each clause names its shapes and texts; no clause asks for a cross product or for the matrix of the resolver or of the catalog cache, both pinned already; the earlier clauses it changes or depends on are cited by Task and clause and none is restated. The writer marked no fact about an outside system as not run: the schema as the SDK lists it, the refusal texts and the contents of the recorded fixture (24 of 30 offered, the six others named, none without resolutions) were run on a stand-in. No clause was corrected.

Decisions taken with it. Offered is one rule, the resolver of generate_video given a request that names the model and nothing else, so the list cannot drift from what generate_video accepts; the tests also hold a written-out list of the six unlisted models. A model that declares no resolutions is listed, with resolutions null and a note that generate_video refuses it: the spec defines the list by text input and declared durations, and criterion 1 is read by the spec; no offered model of the recorded catalog is such a model. The reply has one shape for the list and for one model. reference_images also says whether frames may be combined, since generate_video refuses the combination without it. The refusals reuse the resolver's and the cache's texts unchanged.

A third place pins the whole tool list, toolNames in tests/integration/generate-video-tool.spec.ts, beside app.spec.ts and TOOL_NAMES: the Milestone Notes now name all three.

## Task Check (Team lead, 2026-12-22)

Referee Rounds: 1, GREEN (joined work: code 8884032 and tests a8e6350; the Referee also ran the root's npm test, 2260 of 2260). The Team lead read the new tool's code (models-tool.ts, the registration in mcp/server.ts, the one name added to TOOL_NAMES) against the contract, and ran in the Milestone's checkout, on the joined work: format (162 files, no fixes), lint (passed), typecheck (passed), pnpm test (1217 of 1217, 34 files), pnpm run test:integration on PostgreSQL 18.7 (519 of 519, 43 files). Each criterion's proof: #1 unit/list-video-models.spec.ts (21 tests: the recorded catalog, 24 of 30 listed and the six others refused; the fake catalog; the policy) and the list and round-trip cases of integration/list-video-models-tool.spec.ts; #2 the one-model and refusal cases of that file (16 tests); #3 its listing case, unit/app.spec.ts, and integration/smoke-live.spec.ts (check 5 passes with 11 names, and its extra-tool case still fails check 5). The Tester showed every new test failing before the code, and seven faults in a stand-in each turning a unit test red.

Left for later Steps: docs/MODELS.md says list_video_models is still to come (TASK-67.7); the recorded catalog is loaded in three unit files, each by itself (Milestone Tidying).
<!-- SECTION:NOTES:END -->
