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

Run `pnpm run test:integration` with `TEST_DATABASE_URL` pointing at a disposable PostgreSQL 18 server, because the tests change data. For example, run `docker compose up -d postgres` in `shared/` and use `postgres://media:media-local-dev@127.0.0.1:54329/media`.

From `shared/`, `docker compose up --build` starts the development stack on `http://127.0.0.1:8080`, with `/healthz`, `/readyz`, `/admin/*`, `/mcp`, and the private `/settings` pages. Set `ADMIN_BEARER_TOKEN` and `OPENROUTER_KEY_ENCRYPTION_SECRET` first, as [`shared/.env.example`](shared/.env.example) describes. The encryption secret is 32 random bytes in standard base64, generated separately from the admin token:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep it with the database, because losing it makes every stored OpenRouter key unreadable. `PUBLIC_ORIGIN` is the https origin users reach the service on, and builds the settings links. `http` is accepted only for `localhost`, `127.0.0.1` and `[::1]`, and Compose defaults it to `http://localhost:8080`. `/mcp` needs a user token in `x-api-key`, which the owner issues through the [admin endpoints](docs/ADMIN.md). Users enter their own OpenRouter keys on the [settings pages](docs/SETTINGS.md). The service runs the fake provider by default.

## Pick up the project

Read [the engineering handoff](docs/HANDOFF.md) for the current state and how to resume. See the [implementation plan](tasks/plan.md) and run `backlog task list --plain` for task status. Use the [continuation prompt](docs/NEXT-AGENT-PROMPT.md) to start a fresh agent session in the local checkout.

The Sites manifest declares D1, R2, and MCP bindings. When registering an owner-private Sites deployment, add its own project ID. The shared target authenticates users at its own HTTPS boundary. OpenRouter enforces spending, and the Worker reports the provider’s allowance.
