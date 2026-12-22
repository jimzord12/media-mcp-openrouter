# Video models and capability validation

How the shared service reads OpenRouter's video model catalog, what it checks before a paid request may be built, and what the catalog cannot say. Written for TASK-7 on 2 December 2026. The code is in [`shared/src/openrouter/catalog.ts`](../shared/src/openrouter/catalog.ts), [`catalog-cache.ts`](../shared/src/openrouter/catalog-cache.ts), [`provider.ts`](../shared/src/openrouter/provider.ts) and [`shared/src/videos/capabilities.ts`](../shared/src/videos/capabilities.ts).

The `generate_video` tool ([`shared/src/videos/generate-tool.ts`](../shared/src/videos/generate-tool.ts)) reads the catalog through the service's one cache and checks each request with `resolveVideoRequest`. The `list_video_models` tool ([`shared/src/videos/models-tool.ts`](../shared/src/videos/models-tool.ts)) reads the same cache and lists the models that `resolveVideoRequest` accepts for a prompt alone, with their options and no prices.

## The verified live contract

`GET https://openrouter.ai/api/v1/videos/models` was fetched on 2 December 2026 without a key. It is a public endpoint, so the service sends no `Authorization` header to it. The response had 30 models. Its copy, with only the description texts emptied, is the test fixture [`shared/tests/fixtures/openrouter-video-models.json`](../shared/tests/fixtures/openrouter-video-models.json). No paid request was made.

| Field | Shape seen | How the service reads it |
|---|---|---|
| `id`, `name` | strings | A record whose `id` is not a non-empty string, or whose `name` is not a string, is dropped. The rest of the catalog still loads. Of two records with one `id`, the first is kept. |
| `input_modalities` | `[{ type, supported_inputs? }]`, type is `text`, `image`, `video` or `audio` | The known types. The `image` entry may carry `supported_inputs.role.values`. |
| `supported_frame_images` | `first_frame`, `last_frame`, or null | A role counts only when this list and the image modality's role values both state it. They agreed in all 30 records. |
| `supported_durations` | integers, or null (6 models) | Positive whole seconds. `-1` (provider chooses the length) is dropped. |
| `supported_resolutions`, `supported_aspect_ratios` | strings, or null | As given, without empty strings or repeats. |
| `supported_sizes` | `WxH` strings, or null (14 models) | Used to confirm a resolution together with an aspect ratio. |
| `generate_audio` | true, false, or null (3 models) | Exactly as stated. Null means the catalog does not say. |
| `output_modalities[0].supported_parameters` | enums repeating the lists above | Not read. A test checks that they equal the top-level lists for every record. |
| `pricing_skus`, `seed`, `allowed_passthrough_parameters` and the rest | present | Not read. |

A malformed field never becomes a wider capability: it becomes "not declared", or the record is dropped.

## Cache behavior

The response carried no `Cache-Control`, `ETag`, `Age` or `Expires` header, and two requests three seconds apart returned identical bodies. The service therefore chooses its own lifetime.

| Setting | Default | Meaning |
|---|---|---|
| `MODEL_CATALOG_TTL_SECONDS` | 3600 | A copy younger than this is used without a provider call. |
| `MODEL_CATALOG_MAX_STALE_SECONDS` | 86400 | When a refresh fails, the last good copy is used until it is this old. An older copy is never used. |

- The cache is in process and refreshes on demand only. Concurrent callers share one fetch.
- After a failed refresh the provider is not called again for 60 seconds.
- An empty catalog counts as a failed refresh.
- With no usable copy, the catalog refuses with a 503 and says that nothing was submitted.

Reason for serving a stale copy for a day: models are added to the catalog far more often than a capability is removed, and a short provider outage should not stop every request. The limit exists because an old copy could approve a setting a model has dropped. OpenRouter still validates the request on submission.

## What is checked before a request may be built

`resolveVideoRequest` either returns the model and settings, or throws an exposed refusal that says what is wrong, lists the compatible models, and says that nothing was submitted. It never picks another model.

1. **Model.** An explicit model is the only one considered. Without one, the default for the input mode is used: `VIDEO_DEFAULT_MODEL_TEXT` for a prompt alone, `VIDEO_DEFAULT_MODEL_IMAGE` when a frame image is supplied, `VIDEO_DEFAULT_MODEL_REFERENCE` for reference images without frames. A missing default, a model that is not in the catalog, or a default that fails a check is refused.
2. **Frames.** Each role at most once, and each must be a role the model declares.
3. **Reference images.** Only on a model listed in `VIDEO_REFERENCE_MODELS`, up to its count, and together with frames only when the entry says `+frames`.
4. **Duration, resolution, aspect ratio.** Each must be in the model's list. A resolution matches regardless of case, and the result uses the catalog's spelling. A list the catalog does not declare cannot confirm a choice, so the choice is refused.
5. **Resolution with aspect ratio.** When the model lists sizes, the pair must be confirmed by them, as described below.
6. **Audio.** See below.
7. **Settings the user leaves out** are not invented. The result names them in `providerChooses`, so the tool can require them or tell the user: `generate_video` answers a request without a duration or a resolution with the model's options and starts nothing, and notes that the provider chooses an aspect ratio left out.

With `MEDIA_PROVIDER=fake`, unset defaults and an unset reference list fall back to the synthetic `fixture/*` models of the fake provider. With `openrouter`, the service uses exactly what is configured.

## Compatibility exceptions the catalog cannot express

Decision 9 of the specification asks for the evidence behind each one. The API facts are from OpenRouter's public Create Videos API reference, read on 2 December 2026.

**Reference images.** The catalog has no field for `input_references`: no role and no maximum count. The API reference says the request is rejected with a 400 for an unsupported reference modality, and calls combining references with frames "provider-specific": some models reject it, some use the frames alone, some use both. It publishes no per-model list. A model could therefore ignore references it was paid to use, so references are refused unless the owner has listed the model in `VIDEO_REFERENCE_MODELS` (`model-id=N` or `model-id=N+frames`). The list is empty by default. Hints for the owner's research, none of them verified: the pricing of `minimax/hailuo-3` has a `reference_images` item and that of `heygen/heygen-video-1` a `reference_input_images` item, and the API reference names Runway and Seedance 2 and newer.

**Models that are not prompt-to-video.** The catalog cannot say that a model requires a video or audio input. Six models declare no durations, and they are exactly the avatar, edit and upscale models: `heygen/heygen-avatar-6-turbo`, `heygen/heygen-avatar-6`, `heygen/avatar-iv`, `black-forest-labs/flux-video-edit`, `black-forest-labs/flux-video-upscale`, `runway/aleph-2`. A model is offered only when it has text input and declares durations.

**Resolution with aspect ratio.** The catalog lists resolutions, aspect ratios and sizes separately, and does not say which size belongs to which pair. For 13 of the 16 models with sizes, the number of sizes equals resolutions times ratios. The three Seedance 2.0 models list 9:21 only as 720x1680. The sizes follow two conventions: the short side is the resolution's pixel number (720x1680 for 720p), or the area is that of the 16:9 frame at the resolution (752x560 for 480p at 4:3, the area of 854x480). Rule: a pair is confirmed when one size is at that ratio (within 3%) and matches the resolution by either convention (the area within 6%). Each size is matched on its own, so a size for another resolution confirms nothing: a size whose short side is the pixel number of another listed resolution never counts by area (1440x1440 is the 2K square, although it has the area of 1920x1080), and a resolution label without a pixel number cannot be confirmed. When the user gives only one of the two and leaves the other to the provider, the one given must be confirmed with every value the model lists for the other: 9:21 alone is refused on the Seedance 2.0 models with "offers 9:21 only at 720p, so name a resolution", and so is 1080p alone. A test checks for every model with sizes that the confirmed pairs number exactly the listed sizes. A model without sizes has each value checked against its own list.

**Audio.** The API reference says an omitted `generate_audio` defaults to the model's capability flag, so leaving it out buys audio wherever the model can make it, and that false is how to ask for a silent video. In the catalog's prices, silent is never dearer than audio: `google/veo-3.1` costs 0.40 with audio and 0.20 without per second, `veo-3.1-fast` 0.12 and 0.10, `veo-3.1-lite` 0.08 and 0.05, and the Seedance token prices are equal. So when the user does not choose, false is sent. Audio true needs the catalog flag to be true. The API reference also says some models always include audio and ignore false. The catalog does not mark them. `google/gemini-omni-1.1-flash` and `1.2-flash` list only "with audio" prices, so they are probably among them. A silent result therefore cannot be guaranteed, at no extra cost.

**Duration -1.** Two Seedance 2.5 models accept `-1`, which lets the provider choose the length. The service does not accept it: the user would not know the length being paid for.

## Candidate default models

The owner chooses the production defaults. These are candidates with what the snapshot of 2 December 2026 declares. Prices are the catalog's own strings and were not confirmed by a paid request.

| Model | Frames | Durations (s) | Resolutions | Audio | Price in the catalog |
|---|---|---|---|---|---|
| `google/gemini-omni-1.2-flash` | first, last | 3 to 15 | 360p, 720p, 1080p, 4K at 16:9, 9:16 | yes, probably always | 0.023 per second at 360p, 0.070 at 720p |
| `tbc/mischief-1` (the Worker's image model) | first | 3, 5 | 480p, 720p at 16:9 | no | 0.5 cents per second at 480p |
| `alibaba/wan-3.0` (the Worker's text model) | first, last | 2 to 30 | 480p, 720p, 1080p | yes | 0.05 per second at 480p |
| `x-ai/grok-imagine-video-1.5-lite` | first | 1 to 15 | 480p, 720p, 1080p | yes | 2 cents per second at 480p |
| `google/veo-3.1-lite` | first, last | 4, 6, 8 | 720p, 1080p at 16:9, 9:16 | yes | 0.03 per second at 720p without audio |

No model is verified for reference images, so there is no candidate for `VIDEO_DEFAULT_MODEL_REFERENCE` yet.

## Mutation checks

`shared/scripts/mutate.mjs` applies exact-string mutations one at a time in a scratch copy, runs the tests for each (the test projects of `shared/`, or with `--root` the named root test files), and prints the ones no test caught. Its header describes the file format and the options. How an agent uses it, and what must never be done in its scratch copy, is under "Mutation checks" in `.claude/agents/reviewer.md`.
