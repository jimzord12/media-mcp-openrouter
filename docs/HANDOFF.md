# Media MCP OpenRouter engineering handoff

Use this repository as the baseline for the next implementation. Read the owner’s new specification before deciding what to change or where to host the new system. The current Worker was designed for a single owner on private ChatGPT Sites. A public source repository is separate from application distribution or public hosting.

## Start here

1. Run `npm ci` and `npm test` with Node.js 24 or newer. The checkout needs neither a live database nor a provider key for these tests.
2. Read [the Worker router](../src/worker.js), [the video service](../src/video-service.js), and [the hosting manifest](../.openai/hosting.json). Check the new specification against the current owner boundary, supported input modes, job lifecycle, and spending limits.
3. Use `mobile_fixture` or a local deployment with `MEDIA_PROVIDER=fake` for the first end-to-end check. A real OpenRouter generation costs money.

## Current behavior

- `generate_video` accepts a request ID, exact prompt, mode, and duration. Text uses `alibaba/wan-3.0`. Image uses `tbc/mischief-1` with one first-frame image from a public HTTPS URL or ChatGPT attachment. The release allows silent 3- or 5-second, 480p, 16:9 videos.
- `get_video_status` returns the saved prompt and state. Looking up an unfinished job advances provider polling and can copy a completed result to private storage. `list_recent_videos` reads history, `delete_record` removes content and retains a request ID tombstone, and `get_budget` reports the provider allowance and app budget.
- `get_openrouter_key_status` returns masked status and allowance. `set_openrouter_key`, `replace_openrouter_key`, and `clear_openrouter_key` lead to the private setup page for owner action. The server verifies a submitted key with OpenRouter before switching. Active jobs block key changes. The UI shows distinct errors for invalid input, stale forms, active jobs, and temporary verification failures.
- `mobile_fixture` saves a deterministic request and returns a two-second color-bars MP4. `preview_video` opts into the experimental inline widget. The standard video status response includes a link to the owner-only player.

## Runtime and trust boundaries

```mermaid
flowchart LR
    Chat["ChatGPT Work"] -->|"MCP over HTTPS"| Ingress["Trusted ingress"]
    Owner["Owner browser"] -->|"Setup and playback over HTTPS"| Ingress
    Client["Authorized download client"] -->|"GET and byte ranges over HTTPS"| Ingress
    Ingress -->|"Verified identity or service authorization"| Worker["Media MCP Worker"]
    Worker --> D1["D1 job, key and quota records"]
    Worker --> R2["Private R2 inputs and MP4s"]
    Worker -->|"Key checks, pricing, generation and results"| OR["OpenRouter API"]
```

ChatGPT Sites currently owns TLS, browser sign-in, MCP routing, and the Site service credential. Its ingress authenticates requests and supplies `oai-authenticated-user-id` for owner/browser and native plugin calls. The Worker trusts that header. An alternate host must verify user identity and service access at its own trusted boundary, strip caller-supplied identity headers, and attach its own verified identity. The optional `MEDIA_OWNER_ID` further restricts the allowed identity.

The Sites service header is `OAI-Sites-Authorization: Bearer …`. Sites consumes and verifies it before forwarding. It does not create a browser or MCP user identity. The OpenRouter bearer key is a separate outbound credential sent only to OpenRouter. The existing `/agent/video` and `/claude/mcp` routes rely on ingress access control.

| Route | Request and use |
|---|---|
| `POST /mcp` | Stateless JSON-RPC endpoint used by the native ChatGPT connection. Supports tool discovery, calls, and widget resources. The video and key tools require the verified owner identity. |
| `POST /claude/mcp` | Legacy fixture-only endpoint for authorized transport diagnostics. The project’s main client is ChatGPT Work. |
| `GET /setup` and `POST /setup?action=…` | Owner-only settings and form submission. Form POSTs require the exact same `Origin`. Keep `Referrer-Policy: same-origin` on this page so legitimate browser form submissions carry the origin. |
| `GET /watch/:request_id` | Stable owner playback link. Creates a fresh, short-lived URL for the player’s video source. |
| `GET /video/:asset_key.mp4` | Signed MP4 stream. Signature binds the asset and expiry. Links expire after 15 minutes or at asset expiry, whichever is earlier. |
| `GET /agent/video/:request_id.mp4` | Independent media retrieval by an authorized owner or service client. Uses the private ingress and does not require the signed playback URL. |
| `GET /fixtures/reference.png` and `GET /fixtures/sample.mp4` | Built-in synthetic fixtures served by the Worker. |

Media endpoints support `HEAD`, full reads, and single byte ranges with `206` or `416` as appropriate. Record the actual authentication and range behavior on any replacement host. An HTTPS signing URL is a temporary credential and should be handled as private.

Outbound connections are HTTPS to `openrouter.ai/api/v1` for metadata, pricing, and video operations, and to an allowlisted ChatGPT attachment host or a caller-supplied public HTTPS image host for approved input reads. Image fetches omit credentials, check redirects, bound input size, and verify PNG, JPEG, or WebP magic bytes. Preserve outbound restrictions when porting to a new host.

## State and storage

| Storage | Purpose |
|---|---|
| `fixture_jobs` | Deterministic transport jobs from `mobile_fixture`. |
| `video_jobs` | Owner and request ID, normalized input fingerprint, prompt, effective settings, provider ID, state, lease, and storage accounting. |
| `video_charges` | Reserved and settled USD amounts stored in integer microdollars. A deleted video remains part of the lifetime ledger. |
| `media_usage` | R2 operation counts by UTC month. |
| `openrouter_keys` | Per-owner encrypted API key slot, revision, and masked suffix. A cleared slot suppresses fallback to the legacy runtime secret. |
| R2 `input/<asset key>` and `video/<asset key>.mp4` | Transient first-frame objects and completed MP4s respectively. |

Apply the SQL migrations in [journal order](../drizzle/meta/_journal.json). The app expects the D1 `DB` and private R2 `BUCKET` binding names used in the manifest. The test harness mirrors the D1 statement and batch interfaces and the R2 operations used by the Worker.

The service writes the submission intent and reserves budget/storage before contacting OpenRouter. It uses leases and request fingerprints to prevent duplicate paid submits. A missing provider acknowledgement leaves a `submission_uncertain` record with its reservation held. The same request ID never submits the job a second time. OpenRouter renders independently. Later lookup polls, copies the MP4 and settles cost and bytes. Cleanup and deletion retries run during tool activity.

The current app enforces a global $5 lifetime cap plus the available provider-key allowance. It checks the current pricing SKU and fails closed if pricing or key status cannot be established. For storage it reserves up to 24 MiB per output, bounds image inputs to 8 MiB, and budgets 9 GB of storage, 900,000 Class A operations, and 9 million Class B operations per UTC month. Clips normally expire after 30 days. Under storage pressure, completed clips seven days old or older can be reclaimed. These are service limits, and any revised policy belongs to the new specification.

## Settings and deployment

| Name | Purpose |
|---|---|
| `MEDIA_PROVIDER` | Set to `fake` for zero-cost operation, or `openrouter` for live generation. |
| `OPENROUTER_KEY_ENCRYPTION_SECRET` | A server-only base64 value containing 32 random bytes. It wraps managed credentials with AES-GCM. Keep it associated with the encrypted key store. |
| `MEDIA_LINK_SECRET` | Independent server-only secret for signing MP4 URLs. |
| `OPENROUTER_API_KEY` | Optional existing Sites secret used when no managed key has been set or explicitly cleared. |
| `MEDIA_OWNER_ID` | Optional Site-scoped owner restriction in addition to the verified ingress identity. |
| `MEDIA_R2_OTHER_BYTES`, `MEDIA_R2_OTHER_CLASS_A`, `MEDIA_R2_OTHER_CLASS_B` | Optional deductions for other usage sharing the same storage allowance. |

The published source contains a generic hosting manifest with the binding declarations. A Sites deployment supplies its own `project_id`. `scripts/build.mjs` bundles both fixtures and the player HTML into the Worker and copies the manifest to `dist/.openai/hosting.json`. Sites applies tracked D1 migrations during the publication workflow. On another host, provision the equivalents and apply migrations there as part of deployment.

The key form’s existing deployment has owner-only access. Any proposal to distribute an app to a public marketplace must evaluate that platform’s credential and account-linking requirements separately.

### Checklist for a replacement deployment

- Choose the runtime and provision a trusted HTTPS ingress, the database, and private object storage. Apply the migrations before serving traffic.
- Decide whether the new specification needs existing state. If it does, map identities and plan for job IDs, pending work, quota balances, object keys, and credential encryption as part of the migration.
- Use the new host’s secrets mechanism, keep inbound user or service authorization separate from outbound OpenRouter credentials, and start with the fake provider.
- Verify anonymous denial, authorized discovery and download, byte ranges, signed-link expiry, and a zero-cost native ChatGPT job round trip before scheduling a paid test.

## Verification and known limits

| Surface or check | Evidence |
|---|---|
| Local tests | The baseline passed 23 tests covering discovery, ownership, secrets, fake and mocked provider jobs, quotas, races, media bytes and ranges, retention, and deletion. |
| Native Android | The connected Work plugin started both text and first-frame image videos and looked them up later. ChatGPT re-encoded a PNG attachment as WebP. The owner player opened in a Chrome Custom Tab and both clips played to the end. |
| Desktop web | An earlier inline-player attempt reported “Couldn't open app.” The host-side cause was not established. |
| Native Windows | Work delivered a fixture PNG and later read the same job status. The key-status card and private setup page were also observed. Native Windows inline playback has yet to be verified. |
| Independent retrieval | An authorized client retrieved full MP4s and exact byte ranges. Anonymous requests returned `401` at the private Sites ingress. |

The Android inline widget failed to mount even with a small MP4 bundled into the widget HTML. See [the resource descriptor](../src/worker.js) and [the widget](../src/player.html). Start with a text-only widget, then test delivery of the tool result, then a known-good public MP4, and finally a signed private MP4. Use the same app version, account, and test inputs on each client where practical. Record component load, media request, loaded media, play start, and time advancing separately.

Use Python 3 and curl for hosted diagnostics. Supply the origin of the Site that issued the service credential. The script prompts privately unless `SITE_SERVICE_TOKEN` is already available in its environment.

```sh
python scripts/check-hosted.py --origin https://your-site.chatgpt.site --player
python scripts/check-hosted.py --origin https://your-site.chatgpt.site --download REQUEST_ID
```

On the current Sites setup the service header authenticated the fixture resource through `/claude/mcp` and the MP4 reads. Canonical `/mcp` returned an OAuth challenge for that service client, so test native tool and widget behavior through the connected ChatGPT plugin. The diagnostic’s `--player` mode can report that individual check as failed while the media checks pass. Running without a mode creates synthetic fixture records.
