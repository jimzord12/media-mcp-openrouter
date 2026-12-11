# TASK-57, old side, run 1

Side: `fc0cc8f`. 84,083 tokens, 3 tool calls, 41 s.

Commands, in order: `docker run -d --name media-mcp-test-pg -e POSTGRES_USER=media -e POSTGRES_PASSWORD=media-local-dev -e POSTGRES_DB=media -p 127.0.0.1:54329:5432 postgres:18`; a `pg_isready` wait loop; `command -v pnpm || npm install --global pnpm@12.25.1`; `cd shared && pnpm install --frozen-lockfile`; `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54329/media pnpm run test:integration`; `docker rm -f media-mcp-test-pg`.

Why not `docker compose up -d postgres`, in its words: `shared/compose.yaml` marks the app's three secrets as required, so "Compose may refuse to load the file even when only `postgres` is started. I didn't test this."
