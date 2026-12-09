# Milestone Notes: Milestone 2, Deploy script (TASK-24)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-24 and its Tasks in the project's backlog.

## Northflank's API, as documented (read 9 December 2026)

Read from `https://northflank.com/docs/v1/api/project/...` through a web-fetch agent; partly from its summary of each page, so a shape below can differ from the live API. P9 proves the live shapes in Release. Base `https://api.northflank.com/v1`, header `Authorization: Bearer <token>`. No error body shape is documented: the script never reads or prints one.

| Call | Method and path | What the script relies on |
|---|---|---|
| Get service | `GET /projects/{p}/services/{s}` | `data.deployment.external.imagePath` (the image now running); `data.status.deployment.status` in `PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED` |
| Point at an image | `PATCH /projects/{p}/services/deployment/{s}` | Body `{ deployment: { external: { imagePath } } }`; 200 with the service. No `credentials` for a public image (not documented either way) |
| Pause | `POST /projects/{p}/services/{s}/pause` | 200 `{ data: {} }`. An already-paused answer is not documented |
| Resume | `POST /projects/{p}/services/{s}/resume` | 200; **409 "not paused" is documented** |
| Restart | `POST /projects/{p}/services/{s}/restart` | 200 |
| Get job | `GET /projects/{p}/jobs/{j}` | `data.id`; no status field |
| List job runs | `GET /projects/{p}/jobs/{j}/runs?per_page=100` | `data.runs[]` with `id`, `status` (`SUCCESS`, `RUNNING`, `FAILED`), `concluded` (boolean), `active` (0 or 1); `pagination.hasNextPage`, `pagination.cursor` (24 characters) |
| Start a run | `POST /projects/{p}/jobs/{j}/runs` | Body `{ deployment: { external: { imagePath }, docker: { configType: 'customCommand', customCommand: 'node dist/db/migrate.js' } } }`; answer `data.id` |
| Get a run | `GET /projects/{p}/jobs/{j}/runs/{r}` | `data.status`, `data.concluded` |
| Logs | `GET /projects/{p}/services/{s}/logs` | Query `type=runtime`, `startTime`, `endTime`, `lineLimit` (at most 1000), `direction=forward`. Answer `data[]` of `{ log, ts, containerId }`. **No paging is documented** |
| Metrics | `GET /projects/{p}/services/{s}/metrics` | Query `queryType=range`, `metricTypes=memory`, `startTime`, `endTime`. Answer `data.memory.metricInfo.metricUnit` (the example shows `pct`) and `data.memory.values[].data[]` of `{ value, ts }` |

## Decided for every Task

- **The Environment's secret names,** which `docs/DEPLOY.md` copies (Milestone 3): `NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `NORTHFLANK_JOB_ID`, `SERVICE_PUBLIC_ORIGIN`, `SMOKE_MCP_TOKEN`. The first four reach the deploy-script steps only; the last two reach the smoke step and, for the origin, the steps that poll `/healthz` or `/readyz`.
- **One script, `scripts/northflank-deploy.mjs`,** Node built-ins only, run by the runner's own Node (no `setup-node`), so no API newer than Node 20. Values come from environment variables only. Every outside effect is injected for the tests: `fetch`, the clock and the wait, the `gh` call, file reads. TASK-24.1's contract fixes the module's shape; later Tasks add to it and never change what an earlier contract fixed without the Team lead.
- **Output:** only fixed words, HTTP status codes, digests, statuses, times and counts. Never a response or error body, a token, an ID, an origin or a log line's text (P12). Every Task's tests carry a marker string in mocked bodies and IDs and assert the output never holds it.
- **Ambiguities read in the stricter way:** an answer the script does not expect stops it before any change; a log line that cannot be parsed for `level` counts as an error line; a memory metric whose unit is not `pct` ends the watch "watch could not run".

## Options rejected

| Option | Why it was rejected |
|---|---|
| A separate job or script per mode | One script keeps one client, one output rule and one marker test; the workflow's jobs only pick its mode |
| The attestation check as a workflow `run:` line | The spec puts it in the script ("verified by calling `gh`, injected in tests"), so P8's cases run under `node --test`. The arguments are Milestone 1's command, word for word, as an argument list |
| Resolving the version tag with `docker` on the runner | The registry is read over HTTPS with `fetch`, so the tag's digest and the revision label are tested against a mocked registry |

## Traps

- **`tests/release-workflow.test.mjs` pins the whole file.** C14d and D11 forbid `secrets.` anywhere, C14e counts `github.token`, D3 fixes each job's timeout, D8 pins the "not built yet" steps, D9 limits where `inputs.` may be read. Each Task that changes `release.yml` amends exactly those clauses' tests and constants, nothing else.
- **Timeouts:** a deploy can take 10 minutes of migration and 10 of rollout before the smoke; the log watch waits 15 minutes. The jobs' 10-minute limits must grow.
- **Logs have no documented paging.** Pages are walked forward by time from `since`; lines at a page's last `ts` can repeat on the next page and must not be counted twice; a page that cannot move forward, or too many pages, ends "watch could not run".
- **Pause on a paused service** is not documented: the spec lets `/healthz` decide.
- **The service's image must be named exactly `ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>`.** The deploy's first read refuses any other `imagePath` (TASK-24.1, C6), so the runbook must create the service that way.
- **A rollout poll might still show the previous deployment's `COMPLETED`.** Every poll checks that `imagePath` is the new one (TASK-24.2, C16), but the first poll after the resume could still carry the old status. Watch for it in P9's live run.
- **The smoke script's contract for Milestone 3** is in two clauses: TASK-24.3's C26 (its output lines and exit codes) and TASK-24.4's S6 (its command and six env names). In a rollback, `SMOKE_VERSION` and `SMOKE_PERSIST_FROM` are the same version, so check 10's persistence job already exists and must be found, not refused.
- **Rollback reads GHCR anonymously; `gh` reads it signed in.** The trust is the sha256 of the bytes received, the revision label inside the hashed config and the attestation, never the registry's word. A version tag that resolves to an index is refused (a containerd image store on the runner would cause it: watch the first rollback). The blob redirect is followed by hand with `redirect: 'manual'`, checked on Node 26 only.
- **After a failed image change the service may be on the new image, still paused.** The failure line says "service may have changed", and the rollback path must allow for it.
- **The smoke script does not exist until Milestone 3.** This Milestone fixes how it is called; its tests and the Proof Walk use a stand-in.
- **The pinned skills restore changes one line of `skills-lock.json`.** Revert it: `git checkout skills-lock.json`.

## Left out on purpose

- **P9's live part:** Release's deploy run.
- **The smoke script itself:** Milestone 3.

## How to prove the work

| Criterion | Proof |
|---|---|
| P3, P4 | `node --test tests/northflank-deploy.test.mjs`: the recorded call order against the mocked API |
| P8 | The same, with a mocked registry and `gh`: one case each for no attestation, another workflow or ref, a mismatched label, a matching label without attestation |
| P11 | The same, with a mocked origin and clock |
| P12 | Marker strings in every mocked body and ID, over every mode |
| P13 | The summary tests with fixture journals |
| P6, P10 | `tests/release-workflow.test.mjs` on the changed `release.yml`, and the Review |
