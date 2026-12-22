# The one real submission (spec section 6)

Made by the Manager on 22 December 2026, on the owner's test key, from a cloud session on the `media-mcp-openrouter` environment, before the Contract of the Task that builds the real `submitVideo`. **It has been made once and is not made again.** That Task's notes copy this record, as the spec asks.

| | |
|---|---|
| Model | `tbc/mischief-1`, listed in the catalog that day at 0.5 US cents per second at 480p |
| Settings | 3 seconds, `480p`, `16:9`, `generate_audio: false` |
| Image | One synthetic PNG, 854 by 480, one plain colour, 1,945 bytes, as `first_frame` in a `data:image/png;base64,` URL |
| Expected cost | 1.5 US cents, under the ceiling of 5 |
| Request | `POST https://openrouter.ai/api/v1/videos` with `model`, `prompt`, `duration`, `resolution`, `aspect_ratio`, `generate_audio` and `frame_images`, and nothing else |
| Answer | `202`, `application/json`, in 1.5 seconds: `id`, `polling_url` and `status`, no other field. `status` was `pending`; `id` matched `^gen-vid-[0-9]+-[0-9A-Za-z]{20}$`. No redirect. The ID is not recorded, because it is a private identifier |
| Key usage | Before: 0 USD. Right after: 0 USD. Two and a half minutes later: 0.015 USD, 4.985 USD left. So the cost was 1.5 US cents, as priced, charged when the job completed |

The video was not polled or retrieved.

## What it settles

- **The request and answer shapes hold.** The answer is what the spec, the fakes and the documentation assume, so section 4.2's mapping stands and `docs/MODELS.md` needs no dated section.
- **U4 is settled by the documentation,** not by this call: a `4xx` on the submit is not billed ([the notes](openrouter-video-api-notes.md), section 8).
- **U5 stays open.** This image was small, and no page states a size limit. The spec's fallback holds: a request over a limit becomes `rejected` with `413`, and the reply explains it. It is a known limit for the release notes.

## What it changes

The refusal replies' wording only ([decision 34](manager-decisions.md)): a `413` can be about the prompt's length as well as the images, and a `403` can be a spending limit or a flagged prompt as well as the key.
