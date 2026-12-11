# TASK-57, new side, run 1

Side: `1769a13`. 87,612 tokens, 3 tool calls, 18 s.

Commands, in order: `docker run -d --rm --name media-test-postgres -e POSTGRES_USER=media -e POSTGRES_PASSWORD=media-local-dev -e POSTGRES_DB=media -p 127.0.0.1:54330:5432 postgres:18` ("rather than Compose because Compose needs the app's secrets even to start only its `postgres` service"); a `pg_isready` wait loop; `cd shared && pnpm --version` (the pnpm check, with the pinned `npx` fallback); `pnpm install --frozen-lockfile`; `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration`; `docker stop media-test-postgres`. It noted the brief should have given a `TEST_DATABASE_URL`.
