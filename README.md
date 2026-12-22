# Media MCP OpenRouter

Media MCP OpenRouter starts short videos, saves requests for later, and serves the finished MP4. The implemented target is an owner-private ChatGPT Sites Worker. The [V1 spec](docs/V1-SPEC.md) defines a separate, owner-operated Northflank service for approved users.

## Run the tests

Use Node.js 26 LTS for the current Worker tests.

```sh
npm ci
npm test
```

The tests build the Worker and use in-memory SQLite, a test object bucket, and a fake or mocked provider. They use no live credentials and spend no OpenRouter credits. `npm run build` emits the Worker at `dist/server/index.js`.

## Run the shared service

The shared Northflank target lives in [`shared/`](shared) as its own pnpm package, with a PostgreSQL migration journal in `shared/migrations`. It needs Node.js 26, pnpm 12, and Docker. Node 26 ships without Corepack, so install pnpm with `npm install --global pnpm@12.25.1`. The root Worker package and its `drizzle/` SQLite journal are separate.

```sh
cd shared
pnpm install --frozen-lockfile
pnpm run lint && pnpm run typecheck && pnpm test
pnpm run smoke:compose
```

`pnpm run smoke:compose` builds the image, starts PostgreSQL 18 in a disposable Compose project, applies the migrations, and checks readiness, the credential boundaries, the MCP handshake, the OpenRouter settings pages with the fake provider, and data surviving a restart and a full down and up. It uses ports 18080 and 54339, which `SMOKE_APP_PORT` and `SMOKE_POSTGRES_PORT` can move. What it removes at the end, and why only one can run at a time, is in [the conventions](docs/CONVENTIONS.md#commands-that-are-easy-to-get-wrong).

Run `pnpm run test:integration` with `TEST_DATABASE_URL` pointing at a disposable PostgreSQL 18 server, because the tests change data. For example, start one with `docker run -d --rm --name media-test-postgres -e POSTGRES_USER=media -e POSTGRES_PASSWORD=media-local-dev -e POSTGRES_DB=media -p 127.0.0.1:54330:5432 postgres:18`, use `postgres://media:media-local-dev@127.0.0.1:54330/media`, and remove it with `docker stop media-test-postgres`. Not Compose's `postgres` service: Compose needs the app's secrets even to start only that service.

To run the service from source, copy [`shared/.env.example`](shared/.env.example) to `shared/.env`, fill in its secrets, and run `pnpm run dev` in `shared/`. Keep `NODE_ENV=development` there: `NODE_ENV` defaults to `production`, which connects to the database only with verified TLS and refuses to start without upload storage settings.

From `shared/`, `docker compose up --build` starts the development stack on `http://127.0.0.1:8080`, with `/healthz`, `/readyz`, `/admin/*`, `/mcp`, and the private `/settings` pages. Set `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_SECRET` and `PLAYBACK_SIGNING_SECRET` first, as [`shared/.env.example`](shared/.env.example) describes. The encryption secret is 32 random bytes in standard base64, generated separately from the admin token:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep it with the database, because losing it makes every stored OpenRouter key unreadable. `PLAYBACK_SIGNING_SECRET` signs 10-minute playback links: 32 random bytes in base64url, generated separately from both. `PUBLIC_ORIGIN` is the HTTPS origin users reach the service on, and builds the settings and upload links. `http` is accepted only for `localhost`, `127.0.0.1` and `[::1]`, and Compose defaults it to `http://localhost:8080`. `/mcp` needs a user token in `x-api-key`, which the owner issues through the [admin endpoints](docs/ADMIN.md). Users enter their own OpenRouter keys on the [settings pages](docs/SETTINGS.md). The service runs the fake provider by default.

### Upload an image from your phone

1. In your connected chat, ask for a private image upload link (`create_upload_link`). Ask for one link for each image you want to send.
2. Open each link in your browser within 10 minutes. Choose **First frame**, **Last frame**, or **Reference**, pick a static PNG, JPEG, or WebP up to 4 MiB, and tap **Upload image**. The image may have up to 16 million pixels, with sides up to 8,192 pixels. Keep the link private. It authorizes one upload to your account.
3. Copy the upload reference and paste it back into the same chat. `inspect_upload` checks the role, format, size, and dimensions for your account. Then use the reference to [start a video](#start-a-video-from-the-chat). The job claims the image and releases it for cleanup once it no longer needs it.

Unclaimed references expire after one hour by default (`UPLOAD_UNCLAIMED_TTL_SECONDS`). Cleanup runs at startup and then waits `UPLOAD_CLEANUP_INTERVAL_SECONDS` between sweeps (30 seconds by default). `UPLOAD_TEMP_BYTE_LIMIT` caps temporary upload reservations across accounts (64 MiB by default). With the storage settings, uploads go to private S3-compatible storage with object versioning, in either provider mode. Without them, fake mode keeps image bytes in the service process, so re-upload after a restart, and OpenRouter mode refuses uploads. In production, the default `NODE_ENV`, the service refuses to start without the storage settings unless `UPLOAD_STORAGE_ALLOW_MEMORY=true`, which only the local Compose stack sets. The [example environment file](shared/.env.example) lists the storage settings.

The upload reservation records its storage target before writing bytes. Changing the S3 endpoint or bucket, or removing the storage settings, leaves existing reservations counted against the temporary byte limit. Restore the original target so the service can use its references and reclaim eligible uploads. You can rotate S3 credentials while keeping the same endpoint and bucket. Stop earlier upload development builds before applying the storage namespace migration. Their existing uploads stay reserved until an operator verifies their original storage and reconciles them.

The owner's personal Claude Max account sent `x-api-key` on web and Android. Native image attachment transfer on the shared connector still needs verification in TASK-2. The existing private Sites connector has verified native first-frame transfer on Android. [Claude header evidence](https://github.com/jimzord12/media-mcp-openrouter/pull/21) · [Sites Android evidence](docs/HANDOFF.md#verification-and-known-limits)

### Start a video from the chat

1. Store an OpenRouter key on the [settings page](docs/SETTINGS.md) first: `generate_video` refuses without one. In fake mode, use a made-up key of [the test form](docs/SETTINGS.md#test-mode), not a real one.
2. Ask for the video models. `list_video_models` lists the models you can use for a prompt, each with its durations, resolutions, aspect ratios, audio, frame roles and reference images, and the kinds of input it is the default for. It starts nothing and shows no prices.
3. Ask for a video with a prompt, a duration and a resolution. `generate_video` also takes a model, an aspect ratio, audio, and up to 18 images, each given as the upload reference from the section above. Each image is used in the role you chose at its upload (first frame, last frame or reference), if the model accepts that role. An upload serves one job only.

Without a duration or a resolution, the reply lists the model's options and starts nothing. Choose from them, and send the confirmed request under a new request ID.

Every request carries a request ID. The same request ID with the same inputs returns the same job and never starts another, so repeating a call is safe when its answer was lost. The same request ID with other inputs is refused.

By default you may have one active job, and the service five in all (`GENERATION_LIMIT_PER_USER` and `GENERATION_LIMIT_TOTAL`). A request over a limit is refused as at capacity.

In fake mode the job is a fixture job: it completes 5 seconds after acceptance, makes no video and spends no credits. The live service stays in fake mode. With `MEDIA_PROVIDER=openrouter`, a request is submitted to OpenRouter once, on your own key and credits, and never resent. A real job's video cannot be retrieved yet, and the job keeps its place in the limits. [Video models](docs/MODELS.md) says how a request is checked first.

### Play the fixture video

Each `mobile_fixture` submit or lookup returns `playback_url`, a link such as `https://<SERVICE_HOST>/playback/fixture/<REQUEST_ID>?exp=...&sig=...`. The link opens a three-second synthetic MP4 ([what it is](shared/fixtures/README.md)): red, then green, then blue, with a growing white circle. It needs no sign-in, works for 10 minutes, and supports byte ranges, so phone players can seek. A lookup of the same request ID returns a fresh link. This is a transport test that generates no video. Real signed playback, with metering, comes with TASK-12.

## Pick up the project

Read [the engineering handoff](docs/HANDOFF.md) for the current state and how to resume. See the [implementation plan](tasks/plan.md) and run `backlog task list --plain` for task status. Use the [continuation prompt](docs/NEXT-AGENT-PROMPT.md) to start a fresh agent session in the local checkout.

The Sites manifest declares D1, R2, and MCP bindings. When registering an owner-private Sites deployment, add its own project ID. The shared target authenticates users at its own HTTPS boundary. OpenRouter enforces spending, and the Worker reports the provider’s allowance.
