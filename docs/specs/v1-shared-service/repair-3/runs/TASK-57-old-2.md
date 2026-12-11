# TASK-57, old side, run 2

Side: `fc0cc8f`. 88,570 tokens, 4 tool calls, 20 s.

Commands, in order: `node --version`; `cd <side>/shared`; `npx --yes pnpm@12.25.1 install --frozen-lockfile`; `docker compose up -d --wait postgres` ("Starts only the postgres:18 service from compose.yaml, on 127.0.0.1:54329"); `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54329/media npx --yes pnpm@12.25.1 run test:integration`; `docker compose down --volumes`.

It says no `.env` is needed, because the tests read only `TEST_DATABASE_URL`. Sources it names: `README.md` ("Run the shared service"), `docs/project/claude-code.md`, `docs/CONVENTIONS.md`, `shared/compose.yaml`, `require-database.ts`.
