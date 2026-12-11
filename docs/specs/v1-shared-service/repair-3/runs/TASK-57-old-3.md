# TASK-57, old side, run 3

Side: `fc0cc8f`. 87,260 tokens, 3 tool calls, 20 s.

Commands, in order: `cd <side>/shared`; `docker compose up -d --wait postgres` ("the README gives this to start only the `postgres:18` service ... No `.env` is needed because `POSTGRES_PORT` defaults to 54329"); `node --version`; `npx --yes pnpm@12.25.1 install --frozen-lockfile`; `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54329/media npx --yes pnpm@12.25.1 run test:integration`; `docker compose down --volumes`.
