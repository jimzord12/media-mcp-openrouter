# OpenRouter video API: what the documentation says (read 11 December 2026)

Facts copied from seven OpenRouter documentation pages, read on 11 December 2026 through a page scraper. No request went to OpenRouter's API. The API reference pages report `lastModified` 2026-12-11. "Not stated" means none of these seven pages says it. Where two pages disagree, both are recorded.

## 1. Submit a video generation request

<https://openrouter.ai/docs/api/api-reference/video-generation/submit-a-video-generation-request>

**Endpoint:** `POST /videos` on server `https://openrouter.ai/api/v1`, so `POST https://openrouter.ai/api/v1/videos`. Auth: `Authorization: Bearer <key>`, required. Body: `application/json`.

**Request body fields.** Only `model` is marked required.

| Field | Type | Required | Allowed values and notes |
| --- | --- | --- | --- |
| `model` | string | yes | No description. |
| `prompt` | string | no | "Optional for models that support generating a video from image input alone; required by all other models." |
| `duration` | integer | no | Seconds, minimum `-1`. `-1` lets the provider choose the length, and "is only accepted by models that list it in supported_durations". |
| `resolution` | enum string | no | `360p`, `480p`, `720p`, `768p`, `1080p`, `1K`, `2K`, `4K` |
| `aspect_ratio` | enum string | no | `16:9`, `9:16`, `1:1`, `4:3`, `3:4`, `3:2`, `2:3`, `21:9`, `9:21`, `2:1`, `5:2`. If omitted, the model default applies. On adaptive models (e.g. BytePlus Seedance) it follows the input image or video. |
| `size` | string | no | `"WIDTHxHEIGHT"`, e.g. `"1280x720"`. "Interchangeable with resolution + aspect_ratio." |
| `generate_audio` | boolean | no | Default: "the endpoint's generate_audio capability flag, false if not set". When neither is set, some providers (e.g. xAI) generate audio, so send `false` for silence. "Some models always include audio and ignore false." Returns 400 for `true` if every eligible endpoint explicitly disables audio. |
| `frame_images` | object[] | no | See below. |
| `input_references` | object[] | no | See below. |
| `seed` | integer | no | Determinism "not guaranteed for all providers". 400 if every eligible endpoint declares seed unsupported. |
| `quality` | enum string | no | `low`, `high`. Only for models that advertise `supported_qualities`. |
| `task` | enum string | no | `generate`, `edit`, `extend`. `edit` and `extend` only on models listing them in `supported_tasks`. |
| `previous_job_id` | string | no | Pattern `^gen-vid-\d+-[0-9A-Za-z]{20}$`. A completed job to edit or extend. Only for models that support continuation. |
| `callback_url` | string (uri) | no | Webhook on completion. Overrides the workspace default. "Must be HTTPS." |
| `provider` | object | no | Children: `order`, `only`, `ignore`, `allow_fallbacks`, `data_collection` (`deny`, `allow`, null), `zdr`, `options`. Sorting is not supported. "No video endpoint currently offers Zero Data Retention, so `zdr: true` fails routing." |
| `session_id` | string, max 256 | no | Observability grouping. Overrides the `x-session-id` header. Never sent to the provider. |
| `user` | string, max 256 | no | End-user ID for Broadcast and private logging. Never sent to the provider. |
| `trace` | object | no | Known keys: `trace_id`, `trace_name`, `span_name`, `generation_name`, `parent_span_id`. Other keys pass through. |
| `upscale_factor` | number | no | Upscaling models only. |
| `creativity` | integer | no | Upscaling models only. |

**`frame_images` items.** Every key is required:

- `type`: enum, only `"image_url"`.
- `image_url`: object `{ "url": string }`, with `url` required.
- `frame_type`: enum `first_frame` or `last_frame`.

The two roles are `first_frame` and `last_frame`, and "each frame_type may appear at most once". This page gives `url` no format rule, so it does not say whether base64 data URLs are accepted (the guide in section 7 says they are).

**`input_references` items** (one of three shapes):

- `{ "type": "image_url", "image_url": { "url" } }`
- `{ "type": "audio_url", "audio_url": { "url" } }`
- `{ "type": "video_url", "video_url": { "url" } }`

"Image references are the most widely supported." Audio and video references work only on providers that advertise those modalities, including BytePlus Seedance generation 2 and newer. The request gets a 400 when the model does not support a supplied modality. This page does not say whether data URLs are accepted. The schema's examples for the audio and video shapes carry `"type":"image_url"`, which does not match those shapes' own `type` enums.

**Combining `frame_images` with `input_references`:** "provider-specific: some models reject the combination (as a 400 on submit or as a failed job), some use the frame images alone, and some use both (e.g. Runway ...)".

**Headers.** Idempotency header for submit: not stated. Request-ID header: not stated. The only request header named besides `Authorization` and `Content-Type` is `x-session-id`.

**Response `202`** (`application/json`), "Video generation request accepted":

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | "The video job ID, in the `gen-vid-<timestamp>-<20 alphanumerics>` generation ID format." |
| `polling_url` | string | yes | Absolute URL on the job's regional host. |
| `status` | enum | yes | `pending`, `in_progress`, `completed`, `failed`, `cancelled`, `expired` |
| `error` | string | no | No description. |
| `expires_at` | integer | no | Unix seconds when OpenRouter's stored copy stops being available. |
| `generation_id` | string | no | "Available once the job has been processed." |
| `progress` | number, 0 to 100 | no | Only while `status_detail` is `generating`, and only from providers that report it. |
| `status_detail` | enum | no | `submitting` and `queued_at_provider` (under `pending`); `generating` and `finalizing` (under `in_progress`). |
| `unsigned_urls` | string[] | no | One per output. Fetch with the API key. |
| `urls` | string[] | no | Signed URLs, usable without a key until `expires_at`. |
| `usage` | object | no | `cost` (number or null, "in USD") and `is_byok` (boolean). "Available once the job has completed." |

The example 202 body is `{"generation_id":"gen-xyz789","id":"job-abc123","polling_url":"https://eu.openrouter.ai/api/v1/videos/job-abc123","status":"pending"}`. Its `id` does not match the `gen-vid-` format described above.

**Errors.** Every error body has the shape `{"error": {"code": <int>, "message": <string>, "metadata": <object|null>}}`. `code` and `message` are required. The schema also lists top-level `openrouter_metadata` (object or null) and `user_id` (string or null).

| Code | Documented meaning | Example `message` |
| --- | --- | --- |
| 400 | Bad Request: invalid parameters or malformed input | `Invalid request parameters` |
| 401 | Unauthorized | `Missing Authentication header` |
| 402 | Payment Required: insufficient credits or quota | `Insufficient credits. Add more using https://openrouter.ai/credits` |
| 403 | Forbidden | `Only management keys can perform this operation` |
| 404 | Not Found | `Resource not found` |
| 413 | Payload Too Large | `Request payload too large` |
| 429 | Too Many Requests | `Rate limit exceeded` |
| 499 | Client Closed Request | `The request was cancelled.` |
| 500 | Internal Server Error | `Internal Server Error` |
| 503 | Service Unavailable | `Service temporarily unavailable` |

The page does not list video-specific error `metadata` values (the guide in section 7 names two for 402).

**Pricing on this page:** only `usage.cost` in the response. When a submission is billed: not stated.

## 2. Poll video generation status

<https://openrouter.ai/docs/api/api-reference/video-generation/poll-video-generation-status>

- **Endpoint:** `GET /videos/{jobId}`. `jobId` is a string with minimum length 1 (example `"job-abc123"`). Auth: bearer, required.
- **Response `200`:** the same fields, types and `status` / `status_detail` values as the submit 202 (section 1).
  - Example: `{"generation_id":"gen-xyz789","id":"job-abc123","polling_url":"https://eu.openrouter.ai/api/v1/videos/job-abc123","status":"completed","unsigned_urls":["https://eu.openrouter.ai/api/v1/videos/job-abc123/content?index=0"],"usage":{"cost":0.5}}`
- **Errors:** `401`, `403`, `404`, `500`, with the same body shape and example messages as section 1.
- **Not stated:** a recommended poll interval or a rate limit for this endpoint (the guide suggests 30 seconds), and the meaning of `error` values.

## 3. Download generated video content

<https://openrouter.ai/docs/api/api-reference/video-generation/download-generated-video-content>

- **Endpoint:** `GET /videos/{jobId}/content`. `jobId` is a string, minimum length 1. Query `index` is an integer or null, default `0`, `x >= 0`. Auth: bearer, required.
- **Response `200`:** `video/mp4`, of type `file`. "The body is the raw video bytes proxied from the upstream provider, and the Content-Type reflects the provider media type (video/mp4)."
- **Errors listed:** `400`, `401`, `403`, `404`, `500` with the same example messages as section 1, plus `409` (`Resource conflict. Please try again later.`), `410` and `502` (`Provider returned error`). The 410 example is boilerplate text about a Coinbase API, not about videos. The guide (section 7) explains 404 and 410 for this endpoint.
- **Not stated:** support for range requests, other content types, and whether downloading is charged.

## 4. List all video generation models

<https://openrouter.ai/docs/api/api-reference/video-generation/list-all-video-generation-models>

- **Endpoint:** `GET /videos/models`. The reference marks bearer auth as required. The cookbook and guide examples call it without a key.
- **Response `200`:** `{ "data": [model, ...] }`, with `data` required.
- **Model fields** (descriptions taken from the schema):
  - `id`, `canonical_slug`, `name`, `description`, `created` (Unix seconds), `hugging_face_id`
  - `supported_durations`: "-1 means the model accepts duration -1 and chooses the length itself"
  - `supported_resolutions`, `supported_aspect_ratios`, `supported_sizes`
  - `supported_frame_images`: "e.g. first_frame, last_frame"
  - `supported_qualities`
  - `supported_tasks`: "Null means generate only"
  - `generate_audio`: "Whether the model generates audio alongside video by default"
  - `seed`
  - `default_resolution`: "Resolution the model renders and bills at when the request omits resolution"
  - `pricing_skus`: "Pricing SKUs with provider prefix stripped, values as strings"
  - `allowed_passthrough_parameters`
  - `required_input_modalities`
  - `input_modalities`: "An image input lists the frame roles it may take"
  - `output_modalities`: with per-parameter `supported_parameters`
  - `upscale_factor`, `creativity`
- **Example `google/veo-3.1`:**
  - `pricing_skus`: `duration_seconds_with_audio` `"0.40"`, `duration_seconds_with_audio_4k` `"0.60"`, `duration_seconds_without_audio` `"0.20"`, `duration_seconds_without_audio_4k` `"0.40"`
  - `supported_durations` `[4,6,8]`, `supported_frame_images` `["first_frame","last_frame"]`
  - `input_modalities` image role values `first_frame` and `last_frame`
- **Errors:** `400` (`Invalid request parameters`) and `500` (`Internal Server Error`).
- **Not stated:** whether the list shows which models accept `input_references` images. The reference-to-video page says it may not (section 6).

## 5. Cookbook: image-to-video

<https://openrouter.ai/docs/cookbook/video-generation/image-to-video>

- **Inputs:**
  - The page assumes "A public HTTPS image URL".
  - It says to choose a model whose `supported_frame_images` includes the needed frame type.
  - Data URLs are not mentioned on this page.
- **Item shape:** `{"type": "image_url", "image_url": {"url": ...}, "frame_type": "first_frame"}`. A second item with `"last_frame"` adds a last frame if the model supports `last_frame`.
- **Example request:** `model` `google/veo-3.1-lite`, `duration` `4`, `resolution` `"720p"`, `aspect_ratio` `"16:9"`, `generate_audio` `false`.
- **Regional origins:** `https://eu.openrouter.ai` and `https://us.openrouter.ai`. The default is `https://openrouter.ai`.
- **Validation:** "Unsupported values return a 400 with the supported values."
- **Combining with `input_references`:** "provider-specific, and `GET /api/v1/videos/models` does not advertise the combination policy".
  - Alibaba, xAI and HeyGen Video 1 reject it, with a `400` on submit or a terminal `failed` status.
  - BytePlus Seedance uses the frames and ignores the references.
  - Atlas Cloud does the same, except that a request with only `last_frame` takes its first frame from the first reference.
  - Runway uses both.
- **Image URLs:** some providers cannot fetch URLs that need cookies, HTML redirects, bot checks or unusual headers.
- **Poll and download:**
  - Poll `polling_url` (30-second wait, 60 attempts in the example).
  - Terminal statuses: `completed`, `failed`, `cancelled`, `expired`.
  - Download `unsigned_urls[i]` with the API key. A `urls` entry redirects and must be fetched without the key.
- **Example result:** a QA run reports `"status": "completed"`.
- **Billing:** "Submitting `POST /api/v1/videos` starts a real video generation job and may spend OpenRouter credits." No more detail.

## 6. Cookbook: reference-to-video

<https://openrouter.ai/docs/cookbook/video-generation/reference-to-video>

- **Item shape:** `{"type": "image_url", "image_url": {"url": ...}}`. There is no role field. "Unlike `frame_images`, reference images are not exact frame anchors."
- **Multiple references:** "Some models can use multiple reference images". The example sends three.
- **Example request:** `model` `bytedance/seedance-2.0-fast`, `duration` `4`, `resolution` `"720p"`, `aspect_ratio` `"16:9"`, `generate_audio` `false`.
- **Model support:** "The video models endpoint doesn't expose a dedicated structured reference-image field for every provider". Confirm support from the model description or the docs.
- **Example poll sequence (QA run):** `"polls": ["pending", "pending", "pending", "pending", "completed"]`.
- **Data URLs:**
  - `bytedance/seedance-2.5` and `bytedance/seedance-2.0` reject images or videos that may show a real person, with the error `The request failed because the input image 'content[1]' may contain real person`.
  - The documented workaround: generate the face with `bytedance-seed/seedream-5-5` or `bytedance-seed/seedream-5-0-lite`, then "within 30 days, send the returned image unmodified as a data URL" in `input_references` or `frame_images`.
  - So data URLs are accepted in both fields, at least on these models.
- **Billing:** the same "may spend OpenRouter credits" warning as section 5.

## 7. Guide: video generation

<https://openrouter.ai/docs/guides/overview/multimodal/video-generation>

- **Flow:** submit to `POST /api/v1/videos`, receive the job ID and polling URL "immediately", poll until a terminal status, then download from `unsigned_urls`.
- **Request parameters table.** It marks `model` as required, and `prompt` as required "except for video upscale models and models that can generate from image input alone".
- **Data URLs:**
  - `frame_images`: "Each url is a public https:// URL or a base64 data URL."
  - `input_references`: "Each url must be a public https:// URL; images also accept base64 data URLs, and video or audio data URLs work only on a few models."
  - Size limits for data URLs: not stated (the reference lists a `413` for submit).
- **Disagreements with the API reference (section 1):**
  - Resolutions: the guide lists `480p`, `720p`, `768p`, `1080p`, `1K`, `2K`, `4K`, without `360p`.
  - Aspect ratios: it lists nine, without `2:1` and `5:2`.
  - Combining images: "If both fields are provided, `frame_images` takes precedence and the request is treated as image-to-video." The API reference and the image-to-video cookbook call this provider-specific.
- **`previous_job_id`:** "The API checks that the job belongs to your account, not to the request's user."
- **Edit and extend:**
  - A `task` value not in the model's `supported_tasks` fails routing with a 400.
  - xAI rules: `edit` source up to 8.7 seconds; `extend` segment 2 to 10 seconds (default 6).
- **Provider routing:**
  - No `provider.sort`.
  - "OpenRouter selects one eligible endpoint for the job and does not retry it on another provider if submission fails".
  - `provider.options` is keyed by provider slug. Only Google Veo nests options under `parameters`.
- **Submit response (`202 Accepted`) example:** `{"id": "abc123", "polling_url": ..., "status": "pending"}`.
- **Poll example:** adds `generation_id`, `unsigned_urls` and `usage` `{"cost": 0.25, "is_byok": false}`.
- **Status meanings:**

  | Status | Meaning |
  | --- | --- |
  | `pending` | submitted and queued |
  | `in_progress` | being generated |
  | `completed` | ready to download |
  | `failed` | see `error` |
  | `cancelled` | cancelled before ready |
  | `expired` | "ran past its time limit without finishing" |

  The terminal statuses are `completed`, `failed`, `cancelled` and `expired`.
- **Download:**
  - Calling the content endpoint before `completed` "returns `404`".
  - After `expires_at` it may still serve from the provider. Once the provider deletes the video it returns `410`, or a `5xx` for some providers.
  - Use the `unsigned_urls` entry as returned, including its `index`.
  - Each `urls` entry returns a `302` to a short-lived signed storage URL.
- **Webhooks:**
  - The callback is a POST at a terminal state, with event `type` one of `video.generation.completed`, `video.generation.failed`, `video.generation.cancelled`, `video.generation.expired`.
  - `data` holds `id`, `status`, `generation_id`, `model`, plus `unsigned_urls` and `usage`, or `error`. `generation_id` and `model` may be `null` after an early failure.
  - Each delivery carries an `X-OpenRouter-Idempotency-Key` header of the form `<job_id>-<status>`.
  - Signing: `X-OpenRouter-Signature: t=<ts>,v1=<hex>`, an HMAC-SHA256 of `{timestamp},{raw_body}`.
  - This idempotency key is on webhook deliveries only. An idempotency key for submit: not stated.
- **Zero Data Retention:** video generation is "not eligible". With ZDR enforced, OpenRouter will not route the request.
- **Pricing:**
  - The catalog reports prices "from one selected provider endpoint per model variant". Another provider's prices may differ.
  - Veo's `duration_seconds_*` rates are per second of output. 720p uses the unsuffixed SKU when no 720p SKU exists.
  - Worked example: "At the example rate of $0.40 per second, an 8-second 720p clip with audio costs $3.20."
  - "Higher resolutions take longer to generate and cost more."
- **Charging (in-flight hold):**
  - "Each video job holds its estimated cost against your account's in-flight spending budget from submit until the job finishes."
  - The budget is a fraction of the credit balance, up to a ceiling. Its exact fractions are "not published".
  - On a `402`, `error.metadata.reason` may be:
    - `in_flight_budget_exhausted`: wait for the `Retry-After` header and retry.
    - `weight_exceeds_budget`: this one job's hold is larger than the whole budget.
  - Some models (Runway Aleph 2, FLUX Video Upscale) hold a fixed or maximum-duration estimate. Aleph 2 "settles on the actual output length".
- **Not stated on these seven pages:**
  - When the final charge is made.
  - Whether `failed`, `cancelled` or `expired` jobs are billed.
  - Whether a rejected submit is billed.

  The guide refers these to a separate "Video API error reference and billing" page, which was not read.

## 8. API reference: errors and billing (read 22 December 2026)

<https://openrouter.ai/docs/api_reference/videos>, sections "Errors" and "Billing". Read by the Manager through the Supadata connector. This is the page section 7 says was not read.

- **A refused submit is not charged:** "Requests rejected by `POST /api/v1/videos` with a `4xx` are not billed." And, over the table of submit errors: "These errors are returned before the job is created, so no job ID is issued and you are not charged."
- **A `5xx` is unknown:** "A `5xx` from submit can leave the outcome unknown: the job may still have started and can complete and bill. Don't blindly resubmit after a `5xx`, because a retry can create a second paid job."
- **When a job is billed:** "A job is billed when it completes with a usable video. The final cost is in `usage.cost` on the poll response." A failed, cancelled or expired job is usually not charged, with two exceptions the page names (output blocked in moderation with billable usage; an output whose availability cannot be confirmed).
- **What each refusal can mean,** where it is wider than section 1's table:

  | Status | Causes the page lists |
  | --- | --- |
  | 402 | The balance, the key's limit or the in-flight budget does not cover the job's estimated cost |
  | 403 | The workspace is HIPAA-enabled; a key or guardrail spending limit is reached; or moderation flagged the prompt ("says no credits were charged") |
  | 409 | Only about `previous_job_id`, which this service never sends |
  | 413 | "The text in the request exceeds the moderation budget for the endpoint." |

- **Data URLs:** a base64 data URL works for frames and references on "Every model that accepts the image input or frame role".
- **Not stated:** a size limit for the request or for a data URL; a smallest image size; an idempotency key for the submit.
