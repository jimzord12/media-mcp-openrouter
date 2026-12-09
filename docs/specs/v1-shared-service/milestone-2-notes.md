# Milestone Notes: Milestone 2, Deploy script (TASK-24)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-24 and its Tasks in the project's backlog.

## Options rejected

| Option | Why it was rejected |
|---|---|
| A separate job or script per mode | One script keeps one client, one output rule and one marker test; the workflow's jobs only pick its mode |
| The attestation check as a workflow `run:` line | The spec puts it in the script ("verified by calling `gh`, injected in tests"), so P8's cases run under `node --test`. The arguments are Milestone 1's command, word for word, as an argument list |
| Resolving the version tag with `docker` on the runner | The registry is read over HTTPS with `fetch`, so the tag's digest and the revision label are tested against a mocked registry |

## Traps

- **Northflank's API shapes come from its docs, not the live API.** They were read on 9 December 2026 from `https://northflank.com/docs/v1/api/project/...`, partly through a web-fetch agent's summaries, so a shape below can differ from the live API; P9 proves them in Release. Base `https://api.northflank.com/v1`, header `Authorization: Bearer <token>`. No error body shape is documented: the script never reads or prints one.

  | Call | Method and path | What the script relies on |
  |---|---|---|
  | Get service | `GET /projects/{p}/services/{s}` | `data.deployment.external.imagePath` (the image now running); `data.status.deployment.status` in `PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED` |
  | Point at an image | `PATCH /projects/{p}/services/deployment/{s}` | Body `{ deployment: { external: { imagePath } } }`; 200 with the service in `data`. No `credentials` for a public image (not documented either way) |
  | Pause | `POST /projects/{p}/services/{s}/pause` | 2xx. An already-paused answer is not documented: a 409 passes, and `/healthz` decides |
  | Resume | `POST /projects/{p}/services/{s}/resume` | 2xx; **409 "not paused" is documented** and passes |
  | Restart | `POST /projects/{p}/services/{s}/restart` | 2xx; a 409 fails |
  | Get job | `GET /projects/{p}/jobs/{j}` | `data.id`; no status field |
  | List job runs | `GET /projects/{p}/jobs/{j}/runs?per_page=100` | `data.runs[]` with `id`, `status` (`SUCCESS`, `RUNNING`, `FAILED`), `concluded` (boolean), `active` (0 or 1); `pagination.hasNextPage`, `pagination.cursor` |
  | Start a run | `POST /projects/{p}/jobs/{j}/runs` | Body `{ deployment: { external: { imagePath }, docker: { configType: 'customCommand', customCommand: 'node dist/db/migrate.js' } } }`; answer `data.id` |
  | Get a run | `GET /projects/{p}/jobs/{j}/runs/{r}` | `data.status`, `data.concluded` |
  | Logs | `GET /projects/{p}/services/{s}/logs` | Query `type=runtime`, `startTime`, `endTime`, `lineLimit` (at most 1000), `direction=forward`. Answer `data[]` of `{ log, ts, containerId }`. **No paging is documented** |
  | Metrics | `GET /projects/{p}/services/{s}/metrics` | Query `queryType=range`, `metricTypes=memory`, `startTime`, `endTime`. Answer `data.memory.metricInfo.metricUnit` (the example shows `pct`) and `data.memory.values[].data[]` of `{ value, ts }` |

- **Logs have no documented paging.** Pages are walked forward by time from `since`; lines at a page's last `ts` can repeat on the next page and are counted once; a page that cannot move forward, or more than 20 pages, ends "watch could not run".
- **Ambiguities are read the stricter way:** an answer the script does not expect stops it before any change; a log line whose `level` cannot be read counts as an error line; a memory metric whose unit is not `pct` ends "watch could not run".
- **Output is fixed words, HTTP codes, digests, enum statuses, times, counts and the summary's validated facts only.** Never a response or error body, a token, an ID, an origin or a log line's text (P12). Every test file of the script carries marker strings in its mocked bodies and IDs and asserts the output never holds them; a new mode's tests must too.
- **The script runs on the runner's own Node (no `setup-node`), with Node built-ins only.** A test pins that it uses no API newer than Node 20 and imports only `node:url`, `node:fs/promises`, `node:child_process` (`execFile`) and `node:crypto` (`createHash`).
- **The Environment's secret names,** which `docs/DEPLOY.md` copies in Milestone 3: `NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `NORTHFLANK_JOB_ID`, `SERVICE_PUBLIC_ORIGIN`, `SMOKE_MCP_TOKEN`. The Northflank ones reach only the steps that call Northflank; the origin reaches the smoke step and the pause and restart steps; the smoke token only the smoke step.
- **`tests/release-workflow.test.mjs` pins the whole of `release.yml`.** C14d and D11 forbid `secrets.` anywhere, C14e counts `github.token`, D3 fixes each job's timeout, D8 pins the "not built yet" steps, D9 limits where `inputs.` may be read. A change to `release.yml` amends exactly those clauses' tests and constants, nothing else.
- **The jobs' timeouts are sums of the script's limits** (deploy 40 minutes, rollback 35, pause 10, restart 15, logs 30; each job's comment gives the sum). A change to a limit in the script must change its job's timeout and D3.
- **The service's image must be named exactly `ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>`.** The first read of deploy, rollback and restart refuses any other `imagePath`, so the runbook must create the service that way.
- **A poll right after the resume or the restart might still show the previous deployment's `COMPLETED`.** Every rollout poll checks that `imagePath` is the new one, but cannot tell the old status from the new. Restart prints `rollout seen in progress: no` when it never saw the rollout under way. Watch for both in P9's live run.
- **After a failed image change the service may be on the new image, still paused.** The failure line says "service may have changed", and the rollback path must allow for it.
- **The smoke script's contract for Milestone 3** is in two clauses: TASK-24.3's C26 (its output lines and exit codes) and TASK-24.4's S6 (its command and six env names). In a rollback, `SMOKE_VERSION` and `SMOKE_PERSIST_FROM` are the same version, so check 10's persistence job already exists and must be found, not refused. Until Milestone 3 the smoke script does not exist: the tests and the Proof Walk use a stand-in.
- **Rollback reads GHCR anonymously; `gh` reads it signed in.** The trust is the sha256 of the bytes received, the revision label inside the hashed config and the attestation, never the registry's word. A version tag that resolves to an index is refused (a containerd image store on the runner would cause it: watch the first rollback). The blob redirect is followed by hand with `redirect: 'manual'`, checked on Node 26 only.
- **The pinned skills restore changes one line of `skills-lock.json`.** Revert it: `git checkout skills-lock.json`.

## Left out on purpose

- **P9's live part:** Release's deploy run.
- **The smoke script itself:** Milestone 3.

## How to prove the work

The Proof Walk covers every criterion but P9: `node docs/specs/v1-shared-service/proof-walk-milestone-2/walk.mjs` (about 30 s; exit 0 when every proof is green).

| Criterion | Proof |
|---|---|
| P3, P4 | `node --test tests/northflank-deploy.test.mjs`: the recorded call order against the mocked API |
| P8 | The same file, with a mocked registry and `gh`: one case each for no attestation, another workflow or ref, a mismatched label, a matching label without attestation |
| P11 | Pause in the same file; restart in `tests/northflank-deploy-restart.test.mjs`; logs in `tests/northflank-deploy-logs.test.mjs`; each with a mocked origin or API and an injected clock |
| P12 | Marker strings in every mocked body and ID, in all three files |
| P13 | The summary tests in `tests/northflank-deploy.test.mjs`, with the fixture journals in `tests/fixtures/northflank-deploy/` |
| P6, P10 | `tests/release-workflow.test.mjs` on the changed `release.yml`, and the Review |
