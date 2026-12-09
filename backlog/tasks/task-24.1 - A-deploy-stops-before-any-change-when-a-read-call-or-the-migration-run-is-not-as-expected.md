---
id: TASK-24.1
title: >-
  A deploy stops before any change when a read call or the migration run is not
  as expected
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:15Z'
updated_date: '2026-12-09T13:21:19Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 62000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 2 (TASK-24). Spec 4.1 mode: deploy, script steps 3.1 to 3.4; what the script prints. Criteria P3, P4 (its read-call and previous-digest parts), P12 for these paths. Files: scripts/northflank-deploy.mjs (new); tests: tests/northflank-deploy.test.mjs. Its contract fixes the module's shape, the env names and the output rule that later Tasks extend.
Way: Contract First. Way Signals: 1 yes (the script's CLI, env names and output lines are used by release.yml and later Tasks); 2 yes (it holds the Northflank token and changes production); 3 yes (what the Release Engineer sees when a call fails); 4 yes, every criterion is testable against a mocked API; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Read calls come first: the service, then the job, then the job's runs (every page). A missing field, an unexpected status or a non-2xx answer stops the run with no write call made. Proof: node --test tests/northflank-deploy.test.mjs, the recorded call list
- [ ] #2 A migration run still active (RUNNING or not concluded) refuses the deploy before any write. Proof: the same test
- [ ] #3 The digest the service runs now is printed before any write call. Proof: the same test, output order against the call list
- [ ] #4 The migration run starts on the new digest with node dist/db/migrate.js and is polled for at most 10 minutes; FAILED, any other status, or the timeout stops the run with no service update call made. Proof: the same test with an injected clock
- [ ] #5 The output never holds a response or error body, a token, an ID or the origin. Proof: the same test, marker strings in every mocked body and ID
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-24.1, `scripts/northflank-deploy.mjs`), approved by the Team lead on 2026-12-09

**C1. Module and dependencies.**
- `scripts/northflank-deploy.mjs` is an ES module. It imports only `node:` built-ins (in this Task, `node:url` alone).
- It uses no API added after Node 20.0. For example, no `Promise.withResolvers` and no `Array.fromAsync`.
- Importing it has no side effect: it reads no environment, makes no call, prints nothing and sets no exit code.
- It runs as a command only when `process.argv[1]` is this file, detected as `scripts/prune-build-images.mjs` does.
- Inside `readConfig`, `readState`, `runMigration`, `deploy` and `main`, every outside effect comes through `deps` (C3): never `globalThis.fetch`, `Date.now`, `setTimeout`, `process.env` or `process.stdout`. The one exception is `AbortSignal.timeout` in C5.

**C2. The command line.** `node scripts/northflank-deploy.mjs <mode>`.
- Exactly one argument, and in this Task it must be `deploy`.
- No argument, more than one, or any other word fails `usage` (C9) before any env read and before any call. Later Tasks add `rollback`, `pause`, `restart`, `smoke` and `logs` to the accepted words.
- The command runs `main(process.argv.slice(2), process.env, realDeps)` and sets `process.exitCode` to the code `main` resolves to.
- `realDeps` is: `fetch: globalThis.fetch`; `now: () => Date.now()`; `sleep: (ms) => new Promise((r) => setTimeout(r, ms))`; `out: (line) => process.stdout.write(line + '\n')`; `err: (line) => process.stderr.write(line + '\n')`.
- If `main` rejects anyway, or a write throws, the command writes exactly `northflank-deploy: failed: error\n` to stderr when it can, and sets exit code 1.
- Exit codes: 0 when the mode passed, and 1 for every failure.

**C3. Exports and their shapes.** Later Tasks add exports and `deps` members (`gh`, `readFile`), and never change these.
- Constants: `DEFAULT_API_URL = 'https://api.northflank.com/v1'`; `MIGRATION_COMMAND = 'node dist/db/migrate.js'`; `POLL_INTERVAL_MS = 10000`; `MIGRATION_LIMIT_MS = 600000`; `MAX_MIGRATION_POLLS = 60`; `RUNS_PER_PAGE = 100`; `MAX_RUN_PAGES = 50`; `REQUEST_TIMEOUT_MS = 30000`; `RUN_STATUSES` frozen `['SUCCESS', 'RUNNING', 'FAILED']`; `DEPLOYMENT_STATUSES` frozen `['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED']`; `STEPS` frozen, in this order: `['usage', 'config', 'read-service', 'read-job', 'read-job-runs', 'migration-active', 'migration-start', 'migration-poll', 'migration', 'error']`. Later Tasks append to it.
- `deps` is the object `{ fetch, now, sleep, out, err }`: `fetch(url, init)` resolves to an object with an integer `status` and an async `text()`; `now()` returns milliseconds as a number; `sleep(ms)` returns a promise; `out(line)` and `err(line)` take one line with no newline. A member that is not a function makes the run fail `error`.
- `readConfig(env, mode)` returns `{ ok: true, config }` or `{ ok: false, name }`. `config` is `{ token, projectId, serviceId, jobId, apiUrl, image, digest }`; `name` is the env name that failed (C4). It reads only `env` and never throws. A missing key or `undefined` counts as `''`.
- `readState(config, deps)` makes the read calls (C6) and prints their lines. It returns `{ ok: true, previousDigest, deploymentStatus, pages, runs, active }` (`runs` and `active` are counts) or `{ ok: false, step, detail }`. It does not refuse on active runs; `deploy` does.
- `runMigration(config, deps)` starts and polls the run (C8) and prints its lines. It returns `{ ok: true, polls }` or `{ ok: false, step, detail }`.
- `deploy(env, deps)` runs C4, C6, C7 and C8 in order and prints every line, the final failure line included. It resolves to `{ ok: true, step: null, detail: null }` or `{ ok: false, step, detail }`; `step` is a `STEPS` name, `detail` a string or `null` when C9 prints none. It never rejects: any throw becomes `{ ok: false, step: 'error', detail: null }`, with the `error` line printed.
- `main(argv, env, deps)` checks `argv` (C2), then calls `deploy`. It resolves to 0 or 1 and never rejects.

**C4. Env names and validation, for mode `deploy`.** Checked in this order; the first that fails stops the run with `config (<NAME>)`, and no call is made. Values are used as given, with no trimming.

| Name | Rule |
|---|---|
| `NORTHFLANK_API_TOKEN` | 1 to 4096 characters, each in 0x21 to 0x7e |
| `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `NORTHFLANK_JOB_ID` | Each matches `^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$` |
| `DEPLOY_IMAGE` | `^ghcr\.io/[a-z0-9][a-z0-9-]{0,38}/media-mcp$` (lower-case owner, no tag or digest) |
| `DEPLOY_DIGEST` | `^sha256:[0-9a-f]{64}$` |
| `NORTHFLANK_API_URL` | Optional. Unset or `''` means `DEFAULT_API_URL`. Otherwise it must match `^https:\/\/[A-Za-z0-9.-]+(:[0-9]+)?(\/[A-Za-z0-9._~-]+)*$` or `^http:\/\/127\.0\.0\.1:[0-9]+$` (no trailing slash) |

- Refused examples: an empty ID; `Media-MCP`; `media-mcp-`; a token holding a space or a newline; `ghcr.io/Owner/media-mcp`; `ghcr.io/o/media-mcp:v1`; `ghcr.io/o/media-mcp@sha256:…`; a digest of 63 hex or with upper-case hex; `http://example.com`.
- The new image path is `${DEPLOY_IMAGE}@${DEPLOY_DIGEST}`.

**C5. The HTTP layer.**
- Every request is `deps.fetch(url, init)`, awaited, one at a time. `init` is: `method`; `headers` `{ Authorization: 'Bearer <token>', Accept: 'application/json' }`, plus `'Content-Type': 'application/json'` when there is a body; `body`, a JSON string, only on POST; `redirect: 'error'`; `signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)`.
- An answer counts as `network` when `fetch` throws or rejects, or answers without an integer `status` from 100 to 599. A request that times out counts the same way.
- An answer whose status is not accepted for that call gives `HTTP <status>`. Its body is never read.
- On an accepted status the body is read once with `text()` and parsed with `JSON.parse`. The parsed value must be an object with an object `data`; otherwise, or when `text()` rejects, the answer counts as `body`. So does a field C6 or C8 needs that is missing or has the wrong type or value. The content type is not checked.
- A write call is any request whose method is not GET.
- URLs, with `B` the base, `p`, `s`, `j` the IDs and `r` the run ID: `B/projects/p/services/s`; `B/projects/p/jobs/j`; `B/projects/p/jobs/j/runs?per_page=100`, then `…?per_page=100&cursor=<encodeURIComponent(cursor)>`; POST `B/projects/p/jobs/j/runs`; GET `B/projects/p/jobs/j/runs/<encodeURIComponent(r)>`.

**C6. The read calls.** In this order; the first failure stops the run with no further call.
1. Service (GET, accepts 200, step `read-service`). Needs `data.deployment.external.imagePath`, a string equal to `DEPLOY_IMAGE + '@sha256:' + 64 lower-case hex` (a string that differs gives `image`; a missing or non-string value gives `body`), and `data.status.deployment.status`, one of `DEPLOYMENT_STATUSES` (else `body`). The previous digest is the `sha256:…` part. Prints `northflank-deploy: read service: HTTP 200, deployment <STATUS>`.
2. Job (GET, accepts 200, step `read-job`). Needs `data.id` to equal `NORTHFLANK_JOB_ID`, or `body`. Prints `northflank-deploy: read job: HTTP 200`.
3. Job runs (GET, accepts 200, step `read-job-runs`), every page. Each page needs `data.runs` as an array whose every element is an object with a string `status` and a boolean `concluded`; `active`, when present, must be 0, 1, `true` or `false`. Each page also needs top-level `pagination`, an object with a boolean `hasNextPage`; when true, `pagination.cursor` must be a string of 1 to 512 characters in 0x21 to 0x7e. Anything else gives `body`. The next page uses that cursor. A cursor already used, or a 51st page needed, gives `pages`. After the last page prints `northflank-deploy: read job runs: HTTP 200, pages <n>, runs <total>, active <k>`.

**C7. The active-run refusal.**
- A run is active when `concluded !== true`, or `status` is neither `SUCCESS` nor `FAILED`, or `active` is 1 or `true`.
- With `k > 0` active runs, `deploy` fails `migration-active (<k>)` with no write call. The digest lines are not printed.
- With `k = 0`, it prints, in this order, before any write call: `northflank-deploy: previous digest: sha256:<64 hex>`, then `northflank-deploy: new digest: <DEPLOY_DIGEST>`.

**C8. The migration run.**
- Start. One POST to the runs URL, with exactly this body: `{"deployment":{"external":{"imagePath":"<DEPLOY_IMAGE>@<DEPLOY_DIGEST>"},"docker":{"configType":"customCommand","customCommand":"node dist/db/migrate.js"}}}` (tests compare the parsed body with `deepEqual`). Accepts 200 or 201 (step `migration-start`). Needs `data.id` matching `^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$`, or `body`. Then prints `northflank-deploy: migration run started: HTTP <status>` and reads `t0 = deps.now()`.
- Poll, up to `MAX_MIGRATION_POLLS` times: (1) `await deps.sleep(10000)`; (2) GET the run (accepts 200, step `migration-poll`), needing a string `data.status` and a boolean `data.concluded`, or `body`; (3) with `e = Math.floor((deps.now() - t0) / 1000)`, for a status in `RUN_STATUSES` print `northflank-deploy: migration run: <STATUS>, <e> s`; (4) decide: `SUCCESS` with `concluded === true` prints `northflank-deploy: migration passed` and passes; `RUNNING` with `concluded === false` fails `migration (timeout)` when `deps.now() - t0 >= MIGRATION_LIMIT_MS` or this was the 60th poll, else polls again; `FAILED`, either way, fails `migration (FAILED)`; anything else fails `migration (status)`.
- It never retries, and never calls any `/services/` URL other than C6's GET.
- Provisional ending: in this Task `deploy` passes after `migration passed`, and `main` resolves to 0. TASK-24.2 extends only what follows that line.

**C9. The output.** Every line starts `northflank-deploy: `.
- Progress lines go to `deps.out`, exactly as C6, C7 and C8 give them, in that order.
- A failure prints one last line to `deps.err` and nothing after it: `northflank-deploy: failed: <step>[ (<detail>)]; service not changed`. Details: `usage` none; `config` the env name; `read-service` `HTTP <n>`, `network`, `body` or `image`; `read-job` `HTTP <n>`, `network` or `body`; `read-job-runs` `HTTP <n>`, `network`, `body` or `pages`; `migration-active` the count; `migration-start` and `migration-poll` `HTTP <n>`, `network` or `body`; `migration` `FAILED`, `status` or `timeout`.
- The exception is `error`, printed exactly as `northflank-deploy: failed: error`, with no suffix.
- No value may appear on either stream: a response or error body or any part of one; a token or an ID (project, service, job, run); a cursor, a URL, the base or origin, `DEPLOY_IMAGE` or the owner; an unexpected status string; a thrown error's message or stack. Only fixed words, env names, HTTP codes, the two digests (validated to the digest pattern), enum statuses and counts are printed.

**C10. How the tests drive it.**
- Reference env: `NORTHFLANK_API_TOKEN=zzmark-token-1`, `NORTHFLANK_PROJECT_ID=zzmark-project-2`, `NORTHFLANK_SERVICE_ID=zzmark-service-3`, `NORTHFLANK_JOB_ID=zzmark-job-4`, `DEPLOY_IMAGE=ghcr.io/zzmark-owner-5/media-mcp`, `DEPLOY_DIGEST=sha256:` + `b` × 64, `NORTHFLANK_API_URL=https://zzmark-origin-6.example/v1`.
- Reference API answers (all 200): service `{data:{id:'zzmark-service-3',name:'zzmark-name-7',deployment:{external:{imagePath:'ghcr.io/zzmark-owner-5/media-mcp@sha256:'+'a'.repeat(64)}},status:{deployment:{status:'COMPLETED',reason:'zzmark-reason-8'}}}}`; job `{data:{id:'zzmark-job-4',name:'zzmark-jobname-9'}}`; runs page 1 `{data:{runs:[{id:'zzmark-run-10',status:'SUCCESS',concluded:true,active:0},{id:'zzmark-run-11',status:'FAILED',concluded:true,active:0}]},pagination:{hasNextPage:true,cursor:'zzmarkcursor000000000001'}}`; runs page 2 `{data:{runs:[{id:'zzmark-run-12',status:'SUCCESS',concluded:true,active:0}]},pagination:{hasNextPage:false}}`; start `{data:{id:'zzmark-run-13'}}`; polls RUNNING/false, RUNNING/false, SUCCESS/true.
- Recording mock `fetch`: records `{ method, url, headers, body }` in one ordered log shared with `out` and `err`; answers by method and URL with `{ status, text: async () => string }` or a `Response`; can reject to simulate a network failure. Error answers carry marker bodies such as `{"message":"zzmark-error-14"}`.
- Clock: `now()` starts at 1800000000000; `sleep(ms)` records `ms` and advances `now` by `ms`. A variant advances it by more, to show the limit is measured by the clock.
- The reference run: `deploy(env, deps)` resolves to `{ ok: true, step: null, detail: null }`. Calls in order: GET service; GET job; GET runs `?per_page=100`; GET runs `?per_page=100&cursor=zzmarkcursor000000000001`; POST runs; GET run `zzmark-run-13` three times. `sleep` is called with `[10000, 10000, 10000]`. `out` lines, exactly: read service: HTTP 200, deployment COMPLETED; read job: HTTP 200; read job runs: HTTP 200, pages 2, runs 3, active 0; previous digest: sha256:a×64; new digest: sha256:b×64; migration run started: HTTP 200; migration run: RUNNING, 10 s; migration run: RUNNING, 20 s; migration run: SUCCESS, 30 s; migration passed (each with the `northflank-deploy: ` prefix). Nothing goes to `err`.
- The always-RUNNING case makes 60 polls, prints the last poll line at `600 s`, and fails `migration (timeout)`.
- Failure cases, each derived from the reference by changing one answer or one env key, assert: the call log ends at the failing call; no write call for a C4, C6 or C7 failure; no `/services/` call after the first GET for a C8 failure; the exact final `err` line.
- No-leak assertion: in every case, across all `out` and `err` lines, the result and the code `main` resolves to, no output holds `zzmark`.
- Command-line tests spawn the script with a built-from-scratch env. They cover only `usage`, `config`, and a fast read failure against a `node:http` server on `http://127.0.0.1:<port>`. They show exit code 1, the exact stderr line, and no marker.

**Traceability.** Criterion 1: C5, C6, C9, and C10's read failure cases. Criterion 2: C7, and C10's active-run cases (`RUNNING`, `concluded:false`, an unknown status, `active:1`, on page 1 or page 2). Criterion 3: C7's print order before the POST, and C10's shared ordered log. Criterion 4: C8 and C10's FAILED, other status, timeout and poll failure cases. Criterion 5: C9 and C10's `zzmark` assertion over every case.

Team lead's notes on approval: the mode is the command's argument (C2); a job that serves several modes passes it from an `env:` value as a quoted shell variable, and the script's own check refuses any other word. C6's image rule means the runbook (Milestone 3) must create the service with `imagePath` exactly `ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>`.

**Clarifications by the Team lead, 2026-12-09, after Blind Test Writing** (they settle readings the Tester named; no test depends on the other reading):
- A1 (C3, `deps`): `deploy` checks that each of `fetch`, `now`, `sleep`, `out` and `err` is a function first, before it reads the env and before any call. A member that is not a function fails `error` there, so no request is made.
- A2 (C3, C9): `readState` and `runMigration` print only their progress lines. They never print the final failure line; `deploy` prints it, once, from the `{ step, detail }` they return.
- A3 (C5, C6, C8): "an object" means a non-null object that is not an array, everywhere the contract says object (the parsed answer, `data`, each run, `pagination`). An array there counts as `body`.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 280af93895965cdf4793a5e923f52388099c6e73, 2026-12-09T13:02:24Z.

Task Way: Contract First. Referee Rounds: 1 (green, 466/466; root npm test 810/810). Joined work: TASK-24.1-referee a93d39a (tests 0ef73ea, code 5aba446), brought onto the Milestone's branch as this commit.
<!-- SECTION:NOTES:END -->
