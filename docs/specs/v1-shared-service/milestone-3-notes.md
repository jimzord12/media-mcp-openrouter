# Milestone Notes: Milestone 3, Live service (TASK-25)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-25 and its Tasks in the project's backlog.

## Options rejected

| Option | Why it was rejected |
|---|---|
| Reporting `upload_storage` from the config (settings present or not) | The smoke spec injects an object-store test double that must report `"s3"` (L5, O4). The answer is read from the store the service actually built, so the report cannot disagree with where uploads go |
| A store with no report (`upload_storage` absent) when it refuses every call | The spec names only `"s3"` and `"memory"`. Where it says nothing, the refusing store (OpenRouter mode without storage settings, outside production) reports `"none"` (the Manager's decision 82). No path the spec names reports it: fixture mode reports `"memory"` or `"s3"`, and production without settings does not start. The one production path that reports it is OpenRouter mode with `UPLOAD_STORAGE_ALLOW_MEMORY=true`, which is still the refusing store; only Compose sets that flag, and Compose runs fixture mode |
| Passing `ssl` beside a `connectionString` that still holds `sslmode` | node-postgres lets the parsed URL's `ssl*` parameters override the explicit `ssl` option. The spec strips them from the URL instead |

## Traps

- **`NODE_ENV` defaults to `production`** in `config.ts`. Every test that loads a config without setting it meets the new TLS rule and the storage refusal (`tests/unit/config.spec.ts`, `tests/unit/provider.spec.ts`, `tests/integration/service.spec.ts`). Set `NODE_ENV=test` there, or the opt-outs where the test is about production.
- **Local `pnpm run dev` meets the production rule too.** With no `NODE_ENV` in `.env`, it runs as production and now refuses to start without S3 settings (and, after TASK-25.3, without TLS). Set `NODE_ENV=development` in `.env`.
- **`compose.yaml` runs the image with `NODE_ENV=production`** (the Dockerfile sets it). Its `migrate` and `app` services need `DATABASE_ALLOW_PLAINTEXT=true`, and `app` needs `UPLOAD_STORAGE_ALLOW_MEMORY=true`, or the Compose smoke test stops starting (L1's last part).
- **A Dockerfile `FROM` that names an earlier stage is not an image** (`FROM base AS build`). The pin check passes it. The base image is pinned by its multi-arch index digest, which `docker buildx imagetools inspect node:26-bookworm-slim` prints.
- **The smoke script runs on the runner's own Node, with built-ins only and no API newer than Node 20** (TASK-24.4's S6). Its output format and exit codes are TASK-24.3's C26. `release.yml` passes no argument and exactly six env names.
- **The integration project runs files one at a time** (`fileParallelism: false`), against one shared database. The smoke spec starts the app in the test process on a free loopback port.
- **The runbook holds no identifier, address or secret.** The names it copies come from `release.yml` verbatim: `NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `NORTHFLANK_JOB_ID`, `SERVICE_PUBLIC_ORIGIN`, `SMOKE_MCP_TOKEN`, `RELEASE_ACTORS`, the dispatch inputs, and `rollback`'s verification command. The service's image is named `ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>` exactly, or the deploy script's first read refuses it.
- **The smoke script fixes two things the runbook must tell the owner** (TASK-25.7's contract, C5 and C8): the smoke user is created with the label `smoke` exactly (check 7 asserts it), and the service's `PUBLIC_ORIGIN` must be the same origin as the Environment secret `SERVICE_PUBLIC_ORIGIN` (a link on another origin fails checks 8, 9 and 11, and no request is sent to it). Its fixed smoke prompt never changes between versions, or check 10 fails at the next Release.
- **The smoke script does not `::add-mask::` the origin or the token:** both are `secrets.` values the runner already masks, and echoing them would write them into the tee'd `smoke-output.txt`. Only the links it receives are masked.
- **Docker in this cloud session:** the daemon is started by hand, and the `postgres:18` pull worked on 10 December 2026. The service image is not built here and the Compose smoke test is not run here.
- **The pinned skills restore changes one line of `skills-lock.json`.** Revert it: `git checkout skills-lock.json`.

## Left out on purpose

- **The migration run's own failure line** (`migration failed`, without `--check`) still logs the error through pino's serializer, which can print the host and port, or a server message naming the database or user. TASK-25.4 keeps that path as it is (its criterion 5); only `--check` prints a fixed error class. Raised for the Review and the Manager.

- **Tests not written (ordinary edges, kept shallow):** the smoke script's request timeout and its 1 MiB reply cap; a test that `lint.mjs` calls the Dockerfile pin check (TASK-25.5's C11 leaves it out; the Proof Walk's L2 shows it).
- **`::add-mask::` does not escape `%` in a link.** No link the service issues holds `%`, and the tee'd output is not uploaded.
- **A rollback ignores the `checks` and `persist_from` inputs** (always `full`, from the version it goes back to), though its Validate step still checks their form. The runbook says so.
- **L6, L7, L8 and L10's live parts:** Release's.
- **Building the image and running the Compose smoke test in this session:** the image is checked by the Release workflow's `Build image` job after the merge into the Batch Branch; the Compose smoke test runs on the owner's machine, through the Manager.

## How to prove the work

| Criterion | Proof |
|---|---|
| L1 | Unit tests of both config loaders and of the pool options builder; `tests/integration/database-tls-handshake.spec.ts` through a TLS proxy with a CA made for the run; `pnpm run smoke:compose` on the owner's machine |
| L2 | The pin check in `pnpm run lint`, each case on a fixture; the `Build image` job after the merge |
| L3 | Integration test of `/readyz` |
| L4 | Unit tests of the config, the store selection and the startup refusal; integration test of `get_service_info` |
| L5 | `shared/tests/integration/smoke-live.spec.ts`: the clean runs, and broken cases that each fail exactly one check |
| L9 | Integration tests of `migrate.ts --check` |
| L1 to L5, L9 | The Proof Walk: `TEST_DATABASE_URL=<disposable database> node docs/specs/v1-shared-service/proof-walk-milestone-3/walk.mjs` |
| L6, L7, L8, L10 | Listed as not proven in Delivery; Release proves them |
