# TASK-57, new side, run 2

Side: `1769a13`. 82,398 tokens, 4 tool calls, 21 s.

Commands, in order: `cd <side>/shared && pnpm --version`; `pnpm install --frozen-lockfile`; `docker run -d --rm --name media-test-postgres -e POSTGRES_USER=media -e POSTGRES_PASSWORD=media-local-dev -e POSTGRES_DB=media -p 127.0.0.1:54330:5432 postgres:18` ("not Compose's postgres service, which needs the app's secrets even to start"); a `pg_isready -h 127.0.0.1` wait loop; `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration`; `docker stop media-test-postgres`.
