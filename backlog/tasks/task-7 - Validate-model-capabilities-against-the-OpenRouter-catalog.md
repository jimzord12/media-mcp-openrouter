---
id: TASK-7
title: Validate model capabilities against the OpenRouter catalog
status: Done
assignee: []
created_date: '2026-12-02T13:26:38Z'
updated_date: '2026-12-02T22:19:41Z'
labels: []
dependencies:
  - TASK-4
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Users choose a model explicitly or use an owner-configured default for the input mode. The production default IDs still need the owner's selection.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Catalog refresh validates supported text, first and last frames, multiple image references, and duration, resolution, aspect and audio settings.
- [x] #2 Unsupported combinations fail before submission and offer compatible models without substitution. Unknown capability combinations fail clearly.
- [x] #3 Fixture defaults cover tests. Record cache behavior, verified live schema and candidate model IDs without paid requests.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Branch task-7-model-capabilities, worktree of its own. Rigor: balanced; full depth on anything that could let a paid request go out with settings the user did not choose or the model would ignore.

Slices (one implementer each, test first, committed and pushed after each):
1. Mutation runner: shared/scripts/mutate.mjs. Exact-string mutations (file, find, replace) from a JSON list, runs only inside a .review-* scratch copy with absolute paths, runs the unit and integration projects per mutation, restores the file, prints survivors.
2. Catalog read: listVideoModels() on the provider seam (shared/src/openrouter). Real client: GET /videos/models through the injected fetch with no Authorization header (public endpoint, so no key travels), Zod-validated, normalized to VideoModel records. Fake client: a small synthetic catalog of fixture/* models. Test fixture: a trimmed copy of the live snapshot of 2 December 2026.
3. Catalog cache: in-process, single-flight, lifetime from MODEL_CATALOG_TTL_SECONDS; on a failed refresh serve the last good copy up to MODEL_CATALOG_MAX_STALE_SECONDS, then refuse.
4. Validation (shared/src/videos/capabilities.ts): resolve the explicit model or the configured default for the input mode (text, image, reference), then check frame roles, reference count, duration, resolution, aspect ratio, their combination, and audio. Any refusal is an exposed AppError that names the problem and lists compatible models. Never substitutes. Config: VIDEO_DEFAULT_MODEL_TEXT / _IMAGE / _REFERENCE and VIDEO_REFERENCE_MODELS, with fixture defaults under MEDIA_PROVIDER=fake.
5. Docs: docs/MODELS.md (cache behavior, verified live schema, compatibility exceptions, candidate models), .env.example, HANDOFF.
Then: tester (with the mutation runner), fixes, polisher, review loop, full verification, pull request.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
ASSUMPTIONS AND DECISIONS (team lead, 2 December 2026)

Facts from the live snapshot (GET /api/v1/videos/models, fetched by the manager without a key, 30 models):
- No caching headers. Record keys: id, canonical_slug, name, description, supported_resolutions, supported_aspect_ratios, supported_sizes, supported_durations, supported_frame_images, generate_audio, seed, pricing_skus, allowed_passthrough_parameters, input_modalities, output_modalities.
- Frame roles are stated twice and agree in all 30 records: supported_frame_images and input_modalities[type=image].supported_inputs.role.values.
- The catalog has no field for reference images (input_references): no role, no count. Only pricing SKU names hint at it.
- 6 models declare no durations (avatar, edit and upscale models). 3 Seedance 2.0 models list fewer sizes than resolutions x aspect ratios (9:21 exists only at 720p).
- generate_audio is true, false or null (3 models).

Decisions taken by the team lead, each reversible:
D1. The catalog request carries no Authorization header. Reason: the endpoint is public, and a request that needs no key should not carry one.
D2. A model is offered only when it has text input and declares durations. Reason: the catalog cannot say that a model requires a video or audio input, and the six models without durations are exactly the avatar/edit/upscale ones. Refusing them is the safe side.
D3. Reference images are refused for every model unless the owner lists it in VIDEO_REFERENCE_MODELS (model=max count, optional +frames when references may accompany frame images). Default: empty in openrouter mode, a fixture model in fake mode. Reason: the catalog cannot express reference support, so a paid request with references could be silently ignored. This is the compatibility exception Decision 9 asks to be documented. Question sent to the manager.
D4. Resolution with aspect ratio: when a model lists sizes, the pair is accepted only if the sizes confirm it (every resolution has a size at that ratio, or a size at that ratio has the resolution as its short side). Otherwise it is refused as unconfirmed. When a model lists no sizes, each value is checked against its own list.
D5. A setting the user does not give is not invented: it is left out of the resolved request, except audio, which is sent as false when the model declares the parameter (as the Worker does), so audio is never bought by omission. An explicit audio choice on a model whose audio support is null is refused as unknown. Duration -1 (Seedance "auto") is not accepted.
D6. Cache: lifetime default 3600 s (MODEL_CATALOG_TTL_SECONDS). A failed refresh serves the last good copy for at most 86400 s after it was fetched (MODEL_CATALOG_MAX_STALE_SECONDS), then validation refuses with a 503. No copy at all: refuse. Reason: the catalog changes when models are added, rarely within a day, and a provider outage should not block every submission at once; but an unbounded stale copy could approve settings a model has dropped. The provider still validates on submission.
D7. Defaults per input mode: text (prompt only), image (any frame image), reference (references without frames). In fake mode unset defaults fall back to fixture/* models; in openrouter mode an unset default means the user must name a model, and compatible ones are listed.
D8. No MCP tool in this task unless the manager says so (question sent). The module exposes what TASK-9's tools need.

MANAGER ANSWERS (2 December 2026): plan and D1-D8 accepted. D3 (reference allowlist) is manager-approved; the owner fills VIDEO_REFERENCE_MODELS when choosing production models. D8 confirmed: no MCP tool in TASK-7; list_video_models belongs to TASK-9 with the generate tool, after TASK-2 settles the tool contract.

EVIDENCE from OpenRouter's public Create Videos API reference (fetched by the manager without a key, 2 December 2026):
- frame_images: each needs frame_type first_frame or last_frame, each at most once.
- input_references: image, audio and video references; POST /videos answers 400 for an unsupported reference modality. No per-model list and no maximum count is published. Combining frame_images with input_references is "provider-specific": some models reject it, some use the frames alone, some use both. This confirms D3: the catalog and the reference cannot say which model accepts references, alone or with frames.
- generate_audio: "Defaults to the endpoint's generate_audio capability flag", so leaving it out buys audio on every audio-capable model. When the flag is unset some providers "generate audio, so send false to request a silent video". "Some models always include audio and ignore false."
- duration -1 lets the provider choose the length and is only accepted where listed.

D5 REVISED after the manager's question (audio and price). Catalog pricing checked for all 30 models: wherever audio has its own price, silent is cheaper or equal (google/veo-3.1 0.40 with audio vs 0.20 without per second; veo-3.1-fast 0.12 vs 0.10; veo-3.1-lite 0.08 vs 0.05; Seedance video_tokens equal to video_tokens_without_audio). No model prices silent above audio. google/gemini-omni-1.1/1.2-flash list only "with_audio" prices, so they probably always include audio. Rule now: when the user does not choose, generate_audio false is always sent (cheapest everywhere, and the documented way to ask for silence). Audio true needs the catalog flag true: flag false or null refuses. Audio false is accepted on every model; silence cannot be guaranteed on models that always include audio, which costs nothing extra and is recorded in docs/MODELS.md as a compatibility exception.

SLICES 1 AND 2 DONE (checked by the team lead: diff read, lint, typecheck, 318 unit, 87 integration, build all pass).
- shared/scripts/mutate.mjs + "mutate" script. It runs Vitest through Node, not pnpm: pnpm 12 in a copy with a linked node_modules starts a reinstall into the real node_modules. Never run pnpm inside a .review-mutate-* copy.
- listVideoModels() on the provider seam, shared/src/openrouter/catalog.ts, fake fixture/* catalog, shared/tests/fixtures/openrouter-video-models.json (live snapshot, descriptions emptied, checked for private data: none).

SLICES 3 AND 4 DONE (team lead read both diffs; lint, typecheck, 496 unit, 87 integration, build pass). Slice 3: shared/src/openrouter/catalog-cache.ts (single flight, TTL, max-stale, 60 s cooldown after a failed refresh, empty list counts as failure, frozen copy), six config variables, selectModelPolicy in provider.ts with fixture fallbacks only for the fake. Slice 4: shared/src/videos/capabilities.ts (resolveVideoRequest, compatibleModels). The size invariant holds for all 15 snapshot models that list sizes. Nothing is wired into main.ts: TASK-9 constructs the cache and calls the validation. Remaining: docs/MODELS.md, tester, polisher, review loop, verification, pull request.

TESTER DONE. 123 mutations through shared/scripts/mutate.mjs: 99 killed at first; of 24 survivors 17 were missing tests (added, now killed) and 7 are equivalent (reasons in the pull request). One source defect found and fixed by the team lead: the size rule compared the number of sizes at a ratio with the number of resolutions, so one extra size could confirm a pair that has no size. D4 REVISED: a pair is confirmed only by a single size at that ratio whose short side is the resolution's pixel number, or whose area is within 6% of the 16:9 frame at that resolution (Seedance 2.5 convention, 752x560 for 480p at 4:3). The count rule is gone; a label without a pixel number is never confirmed. The snapshot invariant (confirmed pairs = listed sizes, 15 models) still holds; 6 mutations of the new rule all killed. Unit tests now 520.

POLISHER DONE (comments, spec helpers, docs brought in line; 520 unit tests unchanged, 12 of 12 check mutations killed). Correction to earlier notes: 16 snapshot models list sizes, not 15; 13 list every pair and the three Seedance 2.0 models do not.

REVIEW ROUND 1: REQUEST CHANGES. 0 Critical, 1 Required, 3 Optional, 1 Nit. Reviewer's own run: 30 mutations, 29 killed, 1 equivalent. Required: an aspect ratio given without a resolution passed on a model whose sizes confirm it at only some resolutions (9:21 on Seedance 2.0). Fixed with tests on the real fixture, both directions: one of the two given alone must be confirmed with every value the model lists for the other, otherwise the refusal names where it is offered and asks for the missing setting. 5 mutations of the new rule all killed. Optionals taken: TASK-9 note on providerChooses and on audio false; candidates recorded below; the nit's assertion tightened. Unit tests now 523.

CANDIDATE MODEL IDS (Decision 10; verified against the catalog snapshot of 2 December 2026, no paid request; the owner chooses; details and prices in docs/MODELS.md):
- google/gemini-omni-1.2-flash: first and last frame, 3-15 s, 360p/720p/1080p/4K at 16:9 and 9:16, audio (probably always on).
- tbc/mischief-1: first frame, 3 or 5 s, 480p/720p at 16:9, silent. The Worker's image model.
- alibaba/wan-3.0: first and last frame, 2-30 s, 480p/720p/1080p, audio optional. The Worker's text model.
- x-ai/grok-imagine-video-1.5-lite: first frame, 1-15 s, 480p/720p/1080p, audio optional.
- google/veo-3.1-lite: first and last frame, 4/6/8 s, 720p/1080p at 16:9 and 9:16, audio optional and priced separately.
- Reference images: no model verified, VIDEO_REFERENCE_MODELS stays empty until the owner verifies one.

REVIEW ROUND 2: REQUEST CHANGES. 0 Critical, 2 Required, 2 Optional, 1 FYI. Round 1 findings all confirmed fixed. Reviewer's own run: 29 mutations, 2 real survivors. Required (both missing tests, no code defect): nothing pinned that a missing default for one mode does not borrow another mode's default; nothing pinned the 3% aspect-ratio tolerance. Both tests added. Optionals taken, with tests: a lone setting on a model with sizes but without the other list is refused; a size whose short side is the pixel number of another listed resolution no longer counts by area (1440x1440 against 1080p). 7 mutations of these all killed. Unit tests now 529.

REVIEW ROUND 3: APPROVE. 0 Critical, 0 Required, 1 Optional, 1 FYI. Reviewer's own run: 37 mutations, 36 killed; the survivor (area tolerance 0.075) is the Optional, taken: a refused size at 7.1% added, mutation now killed. FYI recorded: a '1K' resolution label has no pixel number and would be refused with sizes, the safe side; no such model in the snapshot.

FULL VERIFICATION (team lead, 3 December 2026, after the last change): root npm test 23 pass, 0 fail. In shared/: pnpm run lint passed (60 files, 112 rules, 5 planted violations reported; Biome 68 files clean); pnpm run typecheck exit 0; pnpm run test 12 files, 529 passed; pnpm run test:integration 6 files, 87 passed on PostgreSQL 18; pnpm run build exit 0; pnpm run smoke:compose passed (run because config.ts gained variables read at startup). No paid request and no call to OpenRouter by the team lead or any engineer; the two live reads were made by the manager without a key.

OPEN for the owner: production default model ids (VIDEO_DEFAULT_MODEL_*) and the verified reference models (VIDEO_REFERENCE_MODELS). OPEN for TASK-9: construct the cache and call the validation from the generate tool; add list_video_models; act on providerChooses before submitting.
Improvement proposals filed: docs/improvements/2026-12-03-engineers-sharing-a-worktree-disturb-each-other.md, docs/improvements/2026-12-03-mutation-runner-follow-ups.md.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The shared service reads OpenRouter's public video model catalog without a key, validates it, and caches it for an hour, serving the last good copy for up to a day when a refresh fails. A video request is checked against the chosen model before anything is submitted: input mode, frame roles, reference images, duration, resolution, aspect ratio and audio. A request the catalog cannot confirm is refused with the reason and the list of compatible models, and no other model is ever substituted. Audio is off unless the user asks for it. Reference images work only for models the owner lists, and production default models are still the owner's to choose. No paid request was made. A shared mutation runner was added. Three review rounds, the third approved. Manager's check: full verification rerun, CI green, four planted bugs caught.
<!-- SECTION:FINAL_SUMMARY:END -->
