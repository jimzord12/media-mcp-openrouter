# 0001: Call OpenRouter with our own fetch client, not the OpenRouter SDK

- **Status:** accepted
- **Date:** 6 December 2026
- **Decided by:** the owner, on the manager's recommendation
- **Applies to:** [`shared/src/openrouter/client.ts`](../../shared/src/openrouter/client.ts) and every OpenRouter call added to it, starting with TASK-9's video calls

## Context

OpenRouter publishes a TypeScript SDK, `@openrouter/sdk` ([repository](https://github.com/OpenRouterTeam/typescript-sdk)), and an example app built with it, [multimedia-explorer](https://github.com/OpenRouterTeam/multimedia-explorer). The shared service calls OpenRouter with its own small client over `fetch`. The question was whether to switch to the SDK before the video calls are written.

What the SDK offers, read from its repository on 6 December 2026:

- Version 1.5.184, ESM only, Apache-2.0, with `zod` as its only runtime dependency.
- A `videoGeneration` namespace: `generate`, `getGeneration` (poll), `getVideoContent` (a `ReadableStream<Uint8Array>`) and `listVideosModels`. Also images, credits and API-key metadata.
- Per-call `retries`, a `fetchOptions` pass-through typed as `RequestInit`, and typed errors per status (400, 401, 402, 429, 500, and a default).
- Not found in its docs: a timeout option, how it handles redirects, and whether its errors carry the response body.

## Decision

Keep the project's own fetch client. Use the SDK's docs and the example app only as references for request and response shapes, checked against OpenRouter's API documentation.

## Reasons

- **The client's protections would be lost or need rebuilding.** Every call goes to one fixed HTTPS base, refuses redirects (`redirect: 'manual'`), sends no credentials, and times out (`AbortSignal.timeout`). Its errors never carry the provider body or the original error, so a key, or OpenRouter echoing one, cannot leak through an error. The SDK's typed errors are built from the response, and the three behaviours above are not documented.
- **A key-handling dependency.** Every user's OpenRouter key would pass through third-party code that is released often (1.5.x, while its own example app pins 0.9.x). Each update would need a review.
- **The surface is small.** The service needs about five endpoints: key metadata, the video model list, submit, poll and download. The SDK would save little code.
- **OpenRouter's own example does not use it for video.** See below.

## Observations on multimedia-explorer

Read on 6 December 2026. The app is a demo, useful for seeing request fields, but not a reference for production behaviour:

- It lists `@openrouter/sdk` as a dependency, and its README says the whole app runs through the SDK. But the video routes ([submit](https://github.com/OpenRouterTeam/multimedia-explorer/blob/main/app/api/video/submit/route.ts), [poll](https://github.com/OpenRouterTeam/multimedia-explorer/blob/main/app/api/video/%5BjobId%5D/route.ts), [content](https://github.com/OpenRouterTeam/multimedia-explorer/blob/main/app/api/video/%5BjobId%5D/content/route.ts)) use plain `fetch`.
- The README names the endpoints `/api/v1/videos/generations`, `/api/v1/videos/generations/{jobId}` and `.../content`. The code calls `/api/v1/videos`, `/api/v1/videos/{jobId}` and `/api/v1/videos/{jobId}/content?index=0`. Trust neither without OpenRouter's API documentation.
- It pins `@openrouter/sdk` at `^0.9.11`, an older major version than the current 1.5.x.
- The video calls set no timeout, retry or abort. The browser hook polls every 5 seconds with no overall limit and silently ignores network errors while polling.

Useful from it, after checking against OpenRouter's API documentation: the submit fields (`model`, `prompt`, `aspect_ratio`, `duration`, `resolution`, `generate_audio`, `seed`, `input_references`), the end states `completed`, `failed`, `cancelled` and `expired`, and the `index` parameter on content download.

## Consequences

- TASK-9 adds the video calls to `client.ts` with the same protections, and takes request shapes from OpenRouter's API documentation.
- Revisit this decision if the SDK documents a timeout, refuses redirects, and keeps the response body out of its errors, or if the service needs many more endpoints.
- Not checked: OpenRouter's SDK documentation page returned HTTP 403 to an automated read, so this record relies on the SDK's repository.
