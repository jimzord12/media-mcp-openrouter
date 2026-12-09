---
id: TASK-24.7
title: restart passes only once the rollout completes and /readyz answers ready
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:16Z'
updated_date: '2026-12-09T15:42:14Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 68000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 7 of Milestone 2 (TASK-24). Spec 4.1 mode: restart. Criterion P11 (restart), P12 for this path. Files: scripts/northflank-deploy.mjs, .github/workflows/release.yml (operate job); tests: tests/northflank-deploy.test.mjs, tests/release-workflow.test.mjs.
Way: Contract First. Way Signals: 1 yes; 2 yes (production); 3 yes; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 restart calls the restart endpoint, then polls until the deployment is COMPLETED and the public /readyz answers ready, for at most 5 minutes; FAILED or the timeout fails the run. Proof: node --test tests/northflank-deploy-restart.test.mjs with a mocked API, origin and clock
- [ ] #2 Its own job in release.yml runs it for mode: restart; no body, token, ID or origin is printed. Proof: the same tests and tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-24.7, mode restart and release.yml's restart job), approved by the Team lead on 2026-12-09

This contract has three parts:
- Part A: the new `restart` job of `release.yml`, and what `operate` keeps (V1 to V6).
- Part B: the new script mode `restart`, extending the approved contracts of TASK-24.1 (C1 to C10, A1 to A3), TASK-24.2 (C11 to C18, A4 to A6), TASK-24.3 (C19 to C30, A7 to A9), TASK-24.4 (C31 to C35, S1 to S12, A10, A11), TASK-24.5 (C36 to C46, R1 to R8) and TASK-24.6 (C47 to C56, U1 to U6, A12). Everything in them still holds except the amendments in C57. Clause numbers continue from C56 (C57 to C66).
- Part C: the amendments to `tests/release-workflow.test.mjs`. Each clause listed there changes as written. Every clause not listed stays exactly as it is.

Notation, as in TASK-24.4 to TASK-24.6: `E(x)` is the string `${{ x }}`. "Exactly" for a step means `deepEqual` of the step without its `name` (`withoutName`). Step names and comments are what the Implementer writes. They are not pinned, but they must keep S12's rules.

Files: `scripts/northflank-deploy.mjs`, `.github/workflows/release.yml`, `tests/northflank-deploy-restart.test.mjs` (new), `tests/northflank-deploy.test.mjs` (only the changes C66 lists), `tests/release-workflow.test.mjs`. No new fixture file and no new dependency.

## Part A: `release.yml`

**V1. The jobs, and what stays.**
- The jobs, in this order: `push-checks`, `push-build`, `validate`, `checks`, `build`, `deploy`, `smoke`, `rollback`, `pause`, `restart`, `operate`. `restart` is new, placed after `pause` and before `operate`.
- `restart`:

| Key | Value |
|---|---|
| `name` | `Restart` (not pinned; a string) |
| `if` | `github.event_name == 'workflow_dispatch' && inputs.mode == 'restart'` |
| `needs` | `validate` (a string) |
| `runs-on` | `ubuntu-latest` |
| `environment` | `production` |
| `timeout-minutes` | `15` (a number; V3) |
| `steps` | V2's three steps |

  It has exactly the keys `environment`, `if`, `needs`, `runs-on`, `steps`, `timeout-minutes` and an optional `name`. No `permissions` (the workflow's default `contents: read`), `env`, `outputs`, `defaults`, `concurrency` or `continue-on-error`.
- `operate`'s `if` becomes `github.event_name == 'workflow_dispatch' && inputs.mode == 'logs'`. Everything else in `operate` is unchanged: `needs: validate`, `environment: production`, `timeout-minutes: 10`, and its steps the checkout, the validation and the not-built placeholder (D8). Its comment becomes "Will read the logs of the live service. Its steps are not built yet, so after its first steps it stops with an error."
- Every other job is unchanged. The workflow's top-level keys, triggers, inputs, default permissions and concurrency are unchanged. `mode: restart` reaches exactly one job: no `if` but `restart`'s holds `'restart'`. `mode: logs` reaches exactly one job: no `if` but `operate`'s holds `'logs'`.

**V2. The `restart` job, exactly.** The YAML below is the whole job. Spliced into the current file in place of the text from `operate`'s comment to the end of the file, followed by the amended `operate` job (below it), it parses with the `yaml` package as one document with no errors: I checked this on a copy (`parseAllDocuments` gives 1 document and 0 errors; the jobs are V1's eleven, in V1's order).

```yaml
  # Restarts the live service, then passes only once its rollout is COMPLETED and its public
  # readiness check answers ready, within 5 minutes. No smoke checks and no summary step: the
  # spec gives none for a restart, and the step's log holds the script's lines. The Northflank
  # token, the project and service IDs and the public origin reach only the restart step. 15
  # minutes: about 2 for the first steps, at most about 1 for the read and the restart call, at
  # most about 6 for the 5-minute poll and its last round, 6 to spare.
  restart:
    name: Restart
    if: github.event_name == 'workflow_dispatch' && inputs.mode == 'restart'
    needs: validate
    runs-on: ubuntu-latest
    environment: production
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
          fetch-depth: 0

      - name: Validate
        id: validate
        env:
          RELEASE_ACTORS: ${{ vars.RELEASE_ACTORS }}
          INPUT_MODE: ${{ inputs.mode }}
          INPUT_EXPECTED_COMMIT: ${{ inputs.expected_commit }}
          INPUT_CHECKS: ${{ inputs.checks }}
          INPUT_PERSIST_FROM: ${{ inputs.persist_from }}
          INPUT_ROLLED_BACK_FROM: ${{ inputs.rolled_back_from }}
          INPUT_SINCE: ${{ inputs.since }}
        run: node scripts/release-validate.mjs

      # The script's exit status is the step's: a restart whose rollout does not complete, or whose
      # readiness check does not answer ready, within 5 minutes fails the job.
      - name: Restart on Northflank
        id: restart
        env:
          NORTHFLANK_API_TOKEN: ${{ secrets.NORTHFLANK_API_TOKEN }}
          NORTHFLANK_PROJECT_ID: ${{ secrets.NORTHFLANK_PROJECT_ID }}
          NORTHFLANK_SERVICE_ID: ${{ secrets.NORTHFLANK_SERVICE_ID }}
          SERVICE_PUBLIC_ORIGIN: ${{ secrets.SERVICE_PUBLIC_ORIGIN }}
        run: node scripts/northflank-deploy.mjs restart

  # Will read the logs of the live service. Its steps are not built yet, so after its first steps
  # it stops with an error.
  operate:
    name: Operate
    if: github.event_name == 'workflow_dispatch' && inputs.mode == 'logs'
    needs: validate
    runs-on: ubuntu-latest
    environment: production
    timeout-minutes: 10
    steps:
      # (unchanged: the checkout, the validation and the not-built placeholder)
```

(The last comment line above stands for `operate`'s three unchanged steps; it is not part of the file.)

As values, for the tests:
- Step ids, in order: `RESTART_IDS = [undefined, 'validate', 'restart']`.
- Keys per step, sorted, without `name`: `['uses','with']`, `['env','id','run']`, `['env','id','run']`.
- Steps 0 and 1 are exactly D5's `D_CHECKOUT` and `VALIDATE_STEP`; the validation's `run` is a single-line PLAIN scalar.
- `RESTART_STEP` = `{ id: 'restart', env: { NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'), NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'), NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'), SERVICE_PUBLIC_ORIGIN: E('secrets.SERVICE_PUBLIC_ORIGIN') }, run: 'node scripts/northflank-deploy.mjs restart' }`. Its `run` is a single-line PLAIN scalar, with no pipe and no `tee`.
- The restart step has no `if`, `continue-on-error`, `shell`, `working-directory`, `timeout-minutes`, `uses` or `with`.
- Its env has no `NORTHFLANK_JOB_ID` (the restart never reads the job), no `NORTHFLANK_API_URL` (the script's default is used), no `GH_TOKEN`, no `SMOKE_*`, `SUMMARY_*`, `DEPLOY_*` or `ROLLBACK_*` name, and no `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP`: that name still appears nowhere in the file (U5).

What the steps do:
- **Steps 0 and 1.** D5's checkout and validation, unchanged, so P10 holds for the new job: a re-run of this job alone repeats the validation with that attempt's triggering actor. `validate` already accepts `mode: restart` with every other input empty or default.
- **restart.** Runs mode `restart` (Part B). The step's exit status is the script's: exit 1 fails the step and the job. Stdout and stderr go to the log only; nothing is kept in a file, because no later step reads them.
- **No smoke and no summary.** Spec 4.1's `restart` row gives the restart call and the poll until `COMPLETED` and `/readyz` ready, nothing more. The Smoke Proof Walk (spec section 5) runs the smoke checks as separate dispatches before and after the restart (`mode: smoke`, then `mode: restart`, then `mode: smoke` with `persist_from`), so the restart job runs none itself. There is no start-time step, no precheck and no summary step. The Release Engineer's evidence is the job's result and the step's log lines (C64).

**V3. Why 15 minutes.**
- About 2 for the checkout with full history and the validation.
- At most about 1 for the script before its poll: the service read and the restart call (each at most 30 s, C5).
- At most about 6 for the poll: the 5-minute limit is measured from the restart answer, and its last round, begun just under the limit, can add a 10 s sleep, a 30 s service read and a 5 s `/readyz` request.
- About 6 to spare.
- A cancel at the job limit is the same as the script's own timeout: the restart may have been applied, and the run failed. 10 minutes (pause's and operate's limit) would leave about 1 to spare, which is too little.

**V4. Secrets, tokens and inputs.**
- `secrets.` now appears 25 times: TASK-24.6's 21, plus these four, each exactly as written:

| Path | Value |
|---|---|
| `jobs.restart.steps.2.env.NORTHFLANK_API_TOKEN` | `E('secrets.NORTHFLANK_API_TOKEN')` |
| `jobs.restart.steps.2.env.NORTHFLANK_PROJECT_ID` | `E('secrets.NORTHFLANK_PROJECT_ID')` |
| `jobs.restart.steps.2.env.NORTHFLANK_SERVICE_ID` | `E('secrets.NORTHFLANK_SERVICE_ID')` |
| `jobs.restart.steps.2.env.SERVICE_PUBLIC_ORIGIN` | `E('secrets.SERVICE_PUBLIC_ORIGIN')` |

  The multiset of names: `SMOKE_MCP_TOKEN` ×6, `SERVICE_PUBLIC_ORIGIN` ×5, `NORTHFLANK_API_TOKEN` ×4, `NORTHFLANK_PROJECT_ID` ×4, `NORTHFLANK_SERVICE_ID` ×4, `NORTHFLANK_JOB_ID` ×2.
- So the Northflank secrets are still only in the deploy-script steps (`deploy`, `rollback`, `pause`, `restart`), as P6 and the Milestone notes say, and the origin reaches the smoke steps and the steps that poll `/healthz` or `/readyz`.
- Token-named keys (C14e's walk, besides `GH_TOKEN` and `id-token`): TASK-24.6's nine, plus `jobs.restart.steps.2.env.NORTHFLANK_API_TOKEN`.
- `github.token` stays at 7: the restart job has none. `docker login` stays at 3.
- `inputs.`: only the restart job's `if` and its validation's `INPUT_` env. No new `INPUT_AT` entry: S8's and R7's nine stay.
- `vars.` appears 8 times (the restart job's validation adds one), always as `vars.RELEASE_ACTORS`. `scripts/release-validate.mjs` appears 8 times, all as the validation runs.
- The pinned checkout appears 9 times. `environment: production` appears 8 times: on `validate`, `build`, `deploy`, `smoke`, `rollback`, `pause`, `restart`, `operate`.
- `scripts/northflank-deploy.mjs` appears 10 times, all in `run` values: the precheck run 3 times, the summary run 3 times, the deploy, rollback, pause and restart runs once each. `shared/scripts/smoke-live.mjs` stays at 3.
- No run holds an expression (C14c). Every `env` key is a step's.

**V5. Permissions.** The default `contents: read` only. The restart job sets no `permissions` key, so D4's list (`permissions`, `jobs.push-build.permissions`, `jobs.build.permissions`, `jobs.rollback.permissions`) is unchanged. The job needs no GitHub permission: it calls Northflank with its own token and the public origin with none.

**V6. The file's comments (not pinned).**
- The header's "A pause, on the failed version's tag, pauses the service and passes only once its public health check stops answering. The steps that restart and read logs are not built yet: that job stops with an error after its first steps" becomes "A pause, on the failed version's tag, pauses the service and passes only once its public health check stops answering. A restart restarts the service and passes only once its rollout is complete and its public readiness check answers ready. The steps that read logs are not built yet: that job stops with an error after its first steps".
- S12's rules hold: no comment holds `secrets.`, `vars.`, `github.token`, `GITHUB_TOKEN`, `openrouter`, `setup-node`, a status function call, a full script path, `cache-from` or `cache-to`. V2's comments and the header above keep them (checked: the spliced copy passes C14d and both C14e tests).

## Part B: the `restart` mode of `scripts/northflank-deploy.mjs`

**C57. What this changes in the earlier contracts, and nothing else.**
- C1: add `waitForRestart` and `restart` to the functions whose outside effects come only through `deps`. `AbortSignal.timeout` stays the one exception. No new import.
- C2: the accepted words are now `deploy`, `summary`, `smoke-precheck`, `rollback`, `pause` and `restart`. Anything else still fails `usage`. `realDeps` is unchanged: the mode uses `fetch`, `now`, `sleep`, `out` and `err` only. TASK-24.1's list of later words is now `logs` alone.
- C3: `main(argv, env, deps)` calls `restart(env, deps)` for `restart`. It resolves to 0 when the mode passed and 1 otherwise, and never rejects. The other modes and their `deps` checks are unchanged.
- C5: the restart request (C60) follows C15's and C50's rules: `Authorization` and `Accept` only, no body, no `Content-Type`, `redirect: 'error'`, the 30 s signal, and its body never read. Unlike the resume and the pause, a 409 is a failure (C60). The service GETs (C59, C61) follow C5 unchanged (their body is read). The `/readyz` requests follow C51 exactly, with the `/readyz` URL.
- C9 and C17: the failure lines of the new steps take the suffixes C64 gives. `config` and `read-service` keep `; service not changed`; `error` stays exactly `northflank-deploy: failed: error`.
- C12: `STEPS` gains `'service-state'`, `'service-restart'`, `'restart-poll'` and `'restart'`, appended in that order after `'pause'`. Every earlier entry and constant is unchanged.
- C50: `readPauseConfig(env)` is unchanged and is also the config of mode `restart` (C59 step 2). The loopback allowance (`LOOPBACK_ALLOWANCE`) applies to `restart` exactly as to `pause`.
- `pause`, `waitForHealthzToStop`, `serviceAction`'s use by the resume and the pause, `runRollout` and every other mode are unchanged in behaviour.
- The file's header comment names the mode, its env names (the same as pause's, with the test-only allowance), its exit codes, and says that it reads the service before the restart, refuses unless its deployment is `COMPLETED`, and passes once a poll sees the deployment `COMPLETED` and the public `/readyz` then answers 200, within 5 minutes.

**C58. New exports.**
- Constants:
  - `RESTART_LIMIT_MS = 300000`
  - `MAX_RESTART_POLLS = 30`
  - `READYZ_PATH = '/readyz'`
- The poll interval is the existing `POLL_INTERVAL_MS = 10000`; the `/readyz` request's timeout is the existing `HEALTHZ_TIMEOUT_MS = 5000`; the service requests' is `REQUEST_TIMEOUT_MS = 30000`. `DEPLOYMENT_STATUSES` is reused unchanged.
- `waitForRestart(config, imagePath, deps)`: `config` is `readPauseConfig`'s config; `imagePath` the string the read before the restart returned (C59 step 3). It reads its own `t0 = deps.now()` at its start (as A12), makes C61's rounds and prints their lines, `readyz ready` included. It resolves to `{ ok: true, polls, inProgressSeen }` (`polls` the number of rounds made, 1 to 30; `inProgressSeen` a boolean, C62) or to `{ ok: false, step, detail }` with `step` one of `restart-poll`, `restart` or `error`. Any throw (a `deps.now()` that is not a finite number included, as A5) becomes `{ ok: false, step: 'error', detail: null }`. It never rejects, and never prints the final failure line (A2). It is called only with a `deps` whose five members are functions (as A4).
- `restart(env, deps)` is as C59 says.

**C59. `restart(env, deps)`, in this order.**
1. It checks that each of `fetch`, `now`, `sleep`, `out` and `err` is a function. If one is not, it fails `error` before reading the env and before any call (A1). It never checks or calls `gh`, `readFile`, `appendFile` or `git`: a `deps` without them is valid.
2. `readPauseConfig(env)` (C50's table, unchanged). The first failing name fails `config (<NAME>)`, before any call.
3. **The read before the restart (step `read-service`).** One `GET B/projects/p/services/s` (C6's URL), accepting 200 only, with C5's general rule for the body. It needs:
   - `data.deployment.external.imagePath`: a string (else `body`) that matches `^ghcr\.io/[a-z0-9][a-z0-9-]{0,38}/media-mcp@sha256:[0-9a-f]{64}$` (else `image`). This is C6's rule with any owner allowed, since mode `restart` has no `DEPLOY_IMAGE`.
   - `data.status.deployment.status`: one of `DEPLOYMENT_STATUSES` (else `body`). An object at each step of both paths, as A3.
   - Other statuses give `HTTP <n>`, a network failure gives `network`. On success it prints `northflank-deploy: read service: HTTP 200, deployment <STATUS>` (C6's line).
4. **The state refusal (step `service-state`).** Unless the status is `COMPLETED`, the run fails `service-state (<STATUS>)`, with `<STATUS>` the enum value (`PENDING`, `IN_PROGRESS` or `FAILED`), before any write call.
5. **The restart call (C60).** A failure stops the run there.
6. `waitForRestart(config, imagePath, deps)` (C61), with the `imagePath` of step 3.
7. `northflank-deploy: rollout seen in progress: yes` when `inProgressSeen` is true, else `northflank-deploy: rollout seen in progress: no`, then `northflank-deploy: restart passed`, both to `deps.out`. It resolves to `{ ok: true, step: null, detail: null }`.

- A failure at any step prints the one C64 line to `deps.err` and resolves to `{ ok: false, step, detail }`. Any throw becomes `{ ok: false, step: 'error', detail: null }`, with the `error` line. It never rejects.
- **No other Northflank call.** The requests under `apiUrl` are the read of step 3, the one restart POST, and the GETs of C61. No job read, no PATCH, no resume, no pause, no retry. No `/readyz` or `/healthz` request comes before the restart answer.

**C60. The restart call (step `service-restart`).**
- Exactly one `POST` to `B/projects/p/services/s/restart`, made only after step 4 passed.
- `init` is `{ method: 'POST', headers: { Authorization: 'Bearer <token>', Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }`: no `body` (absent, or `null` as A6) and no `Content-Type`.
- Success is any integer status from 200 to 299. Its body is never read, whatever the status.
- Any other integer status from 100 to 599, 409 included, gives `HTTP <n>`. A network failure (a throw, a rejection, a timeout), or an answer without an integer `status` from 100 to 599, gives `network`. There is no `body` detail.
- On success it prints `northflank-deploy: service restart: HTTP <n>`, with `<n>` the actual status. It is never retried.

**C61. The rounds (`waitForRestart`, steps `restart-poll` and `restart`).** With `t0 = deps.now()` read at its start and `inProgressSeen = false`, for `n` from 1 to `MAX_RESTART_POLLS` (30):
1. `await deps.sleep(POLL_INTERVAL_MS)` (10000). Every round, the first included, starts with the sleep.
2. `GET B/projects/p/services/s`. Accepts 200 only. Other statuses give `restart-poll (HTTP <n>)`; a network failure gives `restart-poll (network)`.
3. Body checks, all `restart-poll (body)` when they fail: C5's general rule; `data.deployment` and `data.deployment.external` are objects and `data.deployment.external.imagePath` is a string; `data.status` and `data.status.deployment` are objects and `data.status.deployment.status` is a string.
4. If `imagePath` differs from the one read before the restart, the run fails `restart-poll (image)`, with no line printed for this round.
5. `elapsed = deps.now() - t0`, read after the answer; `e = Math.floor(elapsed / 1000)`. If the status is in `DEPLOYMENT_STATUSES`, it prints `northflank-deploy: rollout: <STATUS>, <e> s`. Any other string is never printed.
6. Decide on the status:
   - `FAILED` fails `restart (FAILED)`.
   - Any string not in `DEPLOYMENT_STATUSES` fails `restart (status)`.
   - `PENDING` or `IN_PROGRESS` sets `inProgressSeen = true`, and no `/readyz` request is made this round.
   - `COMPLETED`: one `/readyz` request (C63). Then `elapsed = deps.now() - t0`, read after its answer, and `e` from it. It prints `northflank-deploy: readyz: HTTP <n>, <e> s` or `northflank-deploy: readyz: no answer, <e> s`. If the answer is up (the number 200), it prints `northflank-deploy: readyz ready` and resolves to `{ ok: true, polls: n, inProgressSeen }`.
7. Otherwise, when `elapsed >= RESTART_LIMIT_MS` (the last `elapsed` read in this round) or `n === MAX_RESTART_POLLS`, it resolves to `{ ok: false, step: 'restart', detail: 'timeout' }`. Otherwise it polls again.

- So the run passes once a single round sees the deployment `COMPLETED` (with the image unchanged) and `/readyz` answering 200 right after, within 5 minutes of the restart answer; it fails on `FAILED`, an unknown status, a changed image, a failed poll, or 5 minutes without such a round.
- Step 6's pass comes before step 7: a pass in the round at exactly 300 s passes.
- With the C10 clock (each `sleep` advances `now` by its argument, requests take no time), the rounds are at 10, 20, …, 300 s: the 30th round is at 300 s, so both limits end the same round.
- No request is retried beyond this loop. The `/readyz` requests never call Northflank and carry no token.

**C62. The decisions inside the rounds.**
- **Read before the restart.** It refuses an unexpected state before any change (Milestone notes: "an answer the script does not expect stops it before any change"), and it gives the image each round checks. A restart is asked for only on a service whose deployment is `COMPLETED`: on `PENDING` or `IN_PROGRESS` a rollout is already under way and its `COMPLETED` could not be told from the restart's; on `FAILED` the service is broken and a restart is not the Release Engineer's call to make by dispatch (the Manager's). The read uses C6's rules, with any lower-case owner, so the same service that `deploy` accepts is accepted here.
- **The image is checked every round.** A different `imagePath` means another change (a deploy or rollback outside this run) is under way, so neither its `COMPLETED` nor its `/readyz` proves this restart. Concurrency (C4) keeps two production runs apart; this catches a change made outside the workflow.
- **`/readyz` only in a `COMPLETED` round.** While the rollout is `PENDING` or `IN_PROGRESS`, an old container may still answer ready, so a 200 then proves nothing. The spec's "polls until the deployment is `COMPLETED` and the public `/readyz` answers ready" is read as both in the same round, the status first.
- **One `/readyz` 200 is enough.** Unlike pause's "stopped" (C53), where one down answer can be a blip of the edge or the runner's network, a 200 from `/readyz` is positive evidence: the app answers it only after its own readiness check passes (`shared/src/app.ts`), and a blip does not produce one. A second 200 would add 10 s and prove nothing more about the restart. A `/readyz` that is down in a `COMPLETED` round costs nothing: the next round asks again.
- **A `COMPLETED` before any `PENDING` or `IN_PROGRESS` counts** (the stale-status question TASK-24.2 noted). Northflank documents no status change for a restart: the restart answer is documented only as 200, and whether `status.deployment.status` leaves `COMPLETED` during a restart is not documented. Requiring a `PENDING` or `IN_PROGRESS` first would make every restart fail if it never does, with no fix short of a new Task, and the 10 s cadence could also miss a short one. So the strict reading is not taken. The risk, a first round that still shows the previous `COMPLETED` while the old container answers `/readyz`, is reduced and made visible: the first round comes 10 s after the restart answer (no round without a sleep), and the run prints `rollout seen in progress: yes` or `no` before `restart passed`. The runbook (Milestone 3) should tell the Release Engineer that `no` means the run did not see the restart's rollout, and that the Smoke Proof Walk's persistence check after a `no` is not proof of a restart; P9's live runs show which Northflank does. The Team lead may take the strict reading instead: then C61 step 6's `COMPLETED` branch applies only when `inProgressSeen` is true (a `COMPLETED` before it is treated as `PENDING` without setting the flag), the `rollout seen in progress` line goes, and C65's case 1 fails `restart (timeout)` instead of passing.
- **10 s cadence** (`POLL_INTERVAL_MS`, as C16): a restart takes at least the container's start and readiness check, tens of seconds, so a shorter cadence gains little, and it keeps the Northflank reads at 30 at most. **5 minutes**, the spec's limit, by `deps.now()`, so slow answers mean fewer rounds, not a longer run.

**C63. A `/readyz` request.** Exactly C51's request with the URL `config.origin + READYZ_PATH` (for example `https://zzmark-public-54.example/readyz`): `deps.fetch(url, { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(HEALTHZ_TIMEOUT_MS) })`, no `headers`, no `body`. From its answer the script reads only `status`. **Up** only when `status` is the number `200`; **down** otherwise (any other status, a network failure, a timeout, a rejection or synchronous throw, an answer that is not an object, a `status` that is not an integer from 100 to 599). Printed as `HTTP <n>` when `status` is an integer from 100 to 599, else `no answer`.

**C64. Output.** Every line starts `northflank-deploy: `. Everything in C9, C17, C54 and A2 still holds.
- Progress lines to `deps.out`, in this order:
  1. `read service: HTTP 200, deployment COMPLETED`
  2. `service restart: HTTP <n>`
  3. one or more rounds, each `rollout: <STATUS>, <e> s`, followed in a `COMPLETED` round by `readyz: HTTP <n>, <e> s` or `readyz: no answer, <e> s`
  4. `readyz ready`
  5. `rollout seen in progress: yes` or `rollout seen in progress: no`
  6. `restart passed`
- Failure lines, one to `deps.err`, nothing after it:

| Step | Details | Suffix |
|---|---|---|
| `config` | the env name | `; service not changed` |
| `read-service` | `HTTP <n>`, `network`, `body`, `image` | `; service not changed` |
| `service-state` | `PENDING`, `IN_PROGRESS`, `FAILED` | `; service not changed` |
| `service-restart` | `HTTP <n>`, `network` | `; service may have changed` |
| `restart-poll` | `HTTP <n>`, `network`, `body`, `image` | `; service changed` |
| `restart` | `FAILED`, `status`, `timeout` | `; service changed` |

  For example: `northflank-deploy: failed: service-state (IN_PROGRESS); service not changed`, `northflank-deploy: failed: service-restart (HTTP 409); service may have changed` and `northflank-deploy: failed: restart (timeout); service changed`. `error` stays exactly `northflank-deploy: failed: error`, at any point.
- **The suffixes.** Before the restart call nothing has changed. After a non-2xx answer or a network failure of the restart call, Northflank may or may not have restarted the service, and the script cannot tell. After a 2xx, the restart was accepted, so the service changed, as after the resume (C17).
- **The no-value rule** now also covers the restart, service and `/readyz` answers. Never printed: the origin, the `/readyz` URL or any URL, the API base, the token, the project or service ID, `imagePath`, its owner or its digest, any answer's body or header or part of one (a 409 body and a `/readyz` reason included), `reason`, a status string not in `DEPLOYMENT_STATUSES`, a status that is not an integer from 100 to 599, a thrown message, and the allowance's value. Only fixed words, env names, HTTP codes, enum statuses, seconds and `yes` or `no` are printed.

**C65. How the tests drive it.** The tests go in a new file, `tests/northflank-deploy-restart.test.mjs`, which imports from `../scripts/northflank-deploy.mjs` and defines its own small harness, written for this file (it imports nothing from `tests/northflank-deploy.test.mjs`). The harness follows C10, C18 and C56.

**Reference env.**
- C10's `NORTHFLANK_API_TOKEN=zzmark-token-1`, `NORTHFLANK_PROJECT_ID=zzmark-project-2`, `NORTHFLANK_SERVICE_ID=zzmark-service-3` and `NORTHFLANK_API_URL=https://zzmark-origin-6.example/v1`; `SERVICE_PUBLIC_ORIGIN=https://zzmark-public-54.example`.
- Names that must never be read, set to markers: `NORTHFLANK_JOB_ID=zzmark-job-4`, `DEPLOY_IMAGE=ghcr.io/zzmark-owner-5/media-mcp`, `DEPLOY_DIGEST=sha256:` + `b`×64, `ROLLBACK_REPOSITORY=ZzMark-Owner-5/zzmark-repo-46`, `GH_TOKEN=zzmark-gh-49`, `SMOKE_MCP_TOKEN=zzmark-smoke-21`, `SMOKE_ORIGIN=https://zzmark-smoke-origin-55.example` and `SUMMARY_MODE=zzmark-summary-30`.
- The env is a `Proxy` recording keys, as C30's. The recorded keys must be a subset of `NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `SERVICE_PUBLIC_ORIGIN`, `NORTHFLANK_API_URL` and `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP`.

**No-leak assertion.** In every case, no `out` or `err` line, result or exit code matches `/zzmark/i`.

**Recording answers.** Each mocked answer is a plain object with a numeric `status`, wrapped in a `Proxy` that records every property read. Each carries `text`, `json`, `arrayBuffer`, `blob` and `formData` functions, a `body` and a `headers`, each holding a marker. For the restart POST and every `/readyz` answer, the recorded reads, ignoring `status` and `then`, are empty. For a service GET answered 200, they are at most `text` (C5's single read); for a service GET answered otherwise, empty.

**The mock `fetch`.** It records `{ method, url, init }` in one ordered log shared with `out`, `err` and `sleep`. It answers by method and URL. Repeated requests to the same method and URL take their answers in sequence: the GET service URL first gives the read's answer, then the rounds'; the `/readyz` URL gives its answers in order. It can reject or throw to simulate a network failure. The test may wrap `AbortSignal.timeout` to record its argument: 30000 for each service GET and the restart POST, and 5000 for each `/readyz` request.

**The clock.** C10's: `now()` starts at 1800000000000; `sleep(ms)` records `ms` and advances `now` by `ms`. A variant advances it by 60000 on each sleep.

**Reference answers.**
- Service (`https://zzmark-origin-6.example/v1/projects/zzmark-project-2/services/zzmark-service-3`), each 200: `{data:{id:'zzmark-service-3',name:'zzmark-name-7',deployment:{external:{imagePath:'ghcr.io/zzmark-owner-5/media-mcp@sha256:'+'a'.repeat(64)}},status:{deployment:{status:<S>,reason:'zzmark-reason-16'}}}}`, written `service(<S>)` below. The read before the restart is `service('COMPLETED')`.
- Restart (`…/services/zzmark-service-3/restart`): 200 with a body `{"data":{},"note":"zzmark-restart-63"}`.
- `/readyz` (`https://zzmark-public-54.example/readyz`): 200 with a body `{"status":"ready","note":"zzmark-readyz-64"}`; 503 with a body `{"status":"not_ready","reason":"zzmark-readyz-65 database"}`.
- Error bodies carry markers, such as `{"message":"zzmark-error-66"}`; the 409 body is `{"message":"zzmark-error-67 restart in progress"}`.

**The reference run (criterion 1).** Answers: read `service('COMPLETED')`; restart 200; round 1 `service('IN_PROGRESS')`; round 2 `service('COMPLETED')`, `/readyz` 503; round 3 `service('COMPLETED')`, `/readyz` 200.
- `restart(env, deps)` resolves to `{ ok: true, step: null, detail: null }`, and `main(['restart'], …)` resolves to 0.
- Log, in order: GET service; the `read service` line; POST restart; the `service restart` line; sleep 10000; GET service; the round 1 line; sleep 10000; GET service; the round 2 line; GET `/readyz`; its line; sleep 10000; GET service; the round 3 line; GET `/readyz`; its line; `readyz ready`; `rollout seen in progress: yes`; `restart passed`.
- `sleep` is called with `[10000, 10000, 10000]`.
- `out` lines, exactly, each with the prefix:
  1. `read service: HTTP 200, deployment COMPLETED`
  2. `service restart: HTTP 200`
  3. `rollout: IN_PROGRESS, 10 s`
  4. `rollout: COMPLETED, 20 s`
  5. `readyz: HTTP 503, 20 s`
  6. `rollout: COMPLETED, 30 s`
  7. `readyz: HTTP 200, 30 s`
  8. `readyz ready`
  9. `rollout seen in progress: yes`
  10. `restart passed`
- Nothing goes to `err`.
- The restart `init` has exactly the headers `{ Authorization: 'Bearer zzmark-token-1', Accept: 'application/json' }`, `redirect: 'error'`, a signal, and no `body` (or `null`) and no `Content-Type`.
- Each service GET `init` has `method: 'GET'`, the same two headers, `redirect: 'error'`, a signal, and no `body`.
- Each `/readyz` `init` has `method: 'GET'`, `redirect: 'error'`, a signal, and no `headers` and no `body`.
- The requests under `https://zzmark-origin-6.example/v1` are exactly: four GETs of the service URL and one POST of the restart URL. Every other request is a GET of the `/readyz` URL. No request goes to `/healthz`.

**The read before the restart.** Each fails with the log ending at that GET: no POST, no `sleep`, no `/readyz` request, and no `service restart` line.
- Statuses 404 and 500 (marker body): `read-service (HTTP <n>); service not changed`. A rejecting `fetch`: `read-service (network); service not changed`.
- A body that is not JSON, `{"data":[]}`, `[]`, a missing `imagePath`, a status that is missing, not a string, or `'zzmark-status-18'`, and `data.status` as an array: `read-service (body); service not changed`.
- `imagePath` `'ghcr.io/Zzmark-Owner-5/media-mcp@sha256:'+'a'×64`, `'ghcr.io/zzmark-owner-5/media-mcp:v1'`, `'ghcr.io/zzmark-owner-5/other@sha256:'+'a'×64` and a digest of 63 hex: `read-service (image); service not changed`.
- `service('PENDING')`, `service('IN_PROGRESS')` and `service('FAILED')`: the `read service: HTTP 200, deployment <S>` line, then `service-state (<S>); service not changed`, with the log ending at the GET.
- An `imagePath` with another lower-case owner, such as `'ghcr.io/zzmark-other-68/media-mcp@sha256:'+'c'×64`, is accepted, and the rounds then compare with it.

**The restart call.**
- Statuses 200, 201, 202, 204 and 299 each print `service restart: HTTP <n>` and go on to the rounds, which pass as in the reference.
- 409, with the marker body, and statuses 100, 301, 302, 400, 401, 403, 404, 422, 500 and 502 each fail `service-restart (HTTP <n>); service may have changed`. In each, the log ends at the POST: no GET after it, no `service restart` line, and no `sleep`.
- A rejecting `fetch`, a `fetch` that throws synchronously, and answers whose `status` is `'200'`, `200.5`, `0`, `600` or missing each fail `service-restart (network); service may have changed`, with the log ending at the POST.

**The rounds (criterion 1).**
1. **Completed at the first round:** round 1 `COMPLETED`, `/readyz` 200. Passes, `polls: 1`; lines `rollout: COMPLETED, 10 s`, `readyz: HTTP 200, 10 s`, `readyz ready`, `rollout seen in progress: no`, `restart passed`; `sleep` `[10000]`. (C62: a `COMPLETED` before any `PENDING` or `IN_PROGRESS` counts.)
2. **Waits for readiness:** every round `COMPLETED`, `/readyz` 503 four times, then 200. Passes at round 5, last lines `readyz: HTTP 200, 50 s`, `readyz ready`, `rollout seen in progress: no`; five `/readyz` requests.
3. **Never completes:** every round `IN_PROGRESS` (and, as a second case, every round `PENDING`). 30 rounds; last line `rollout: IN_PROGRESS, 300 s` (or `PENDING`); no `/readyz` request at all; `sleep` called 30 times with 10000; fails `restart (timeout); service changed`; `main` resolves to 1. No line `readyz ready` or `restart passed`.
4. **Never ready:** every round `COMPLETED`, every `/readyz` 503. 30 rounds and 30 `/readyz` requests; last line `readyz: HTTP 503, 300 s`; fails `restart (timeout); service changed`.
5. **A pass at exactly the limit:** 29 rounds `IN_PROGRESS`, round 30 `COMPLETED` with `/readyz` 200. Passes, `polls: 30`, with `readyz: HTTP 200, 300 s` and `rollout seen in progress: yes`.
6. **The limit is measured by the clock:** the variant clock (60000 per sleep) with every round `IN_PROGRESS` fails `restart (timeout)` at round 5, last line `rollout: IN_PROGRESS, 300 s`.
7. **`FAILED`:** round 1 `IN_PROGRESS`, round 2 `FAILED`. Prints `rollout: FAILED, 20 s` and fails `restart (FAILED); service changed`, the log ending at that GET, with no `/readyz` request.
8. **Unknown status:** round 1 status `'zzmark-status-18'` fails `restart (status); service changed`, with no line for that round and no `/readyz` request.
9. **Poll failures**, each in round 1 and each failing `restart-poll (<detail>); service changed` with the log ending at that GET: HTTP 500 (`HTTP 500`), a rejecting `fetch` (`network`), a body that is not JSON, a missing `imagePath`, a missing or non-string status, `data.status` as an array (`body`); an `imagePath` with the digest `b`×64 and status `COMPLETED` (`image`), with no line for that round and no `/readyz` request.
10. **`/readyz` down forms do not pass:** in a `COMPLETED` round, a `/readyz` that rejects (a `DOMException` named `TimeoutError` with message `zzmark-timeout-69`, and a `TypeError` `zzmark-fetch-70`), throws synchronously, resolves to `null`, `{}`, `{ status: '200' }`, `{ status: 0 }` or `{ status: 600 }` prints `readyz: no answer, 10 s`; one answering 204, 301 or 404 prints `readyz: HTTP <n>, 10 s`. In each, the next round (`COMPLETED`, 200) passes at `20 s`.
11. **Back in progress:** round 1 `COMPLETED` with `/readyz` 503; round 2 `IN_PROGRESS`; round 3 `COMPLETED` with `/readyz` 200. Passes with `rollout seen in progress: yes`.
12. **`now` not finite** at `t0` or at a round: `failed: error`.

**Config.**
- Each of the five names missing, and each refused example of C50, fails `config (<NAME>); service not changed` with no call at all (no `fetch`, no `sleep`).
- The first failing name wins: an invalid token with an invalid origin fails `config (NORTHFLANK_API_TOKEN)`.
- The allowance: `http://127.0.0.1:8080` with `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP=1` is accepted, and every `/readyz` request goes to `http://127.0.0.1:8080/readyz`. With the allowance `''`, `0`, `true`, ` 1` or `1\n`, it fails `config (SERVICE_PUBLIC_ORIGIN)`.
- `NORTHFLANK_API_URL` unset: every Northflank URL starts with `https://api.northflank.com/v1/projects/`.

**Deps.** Each of `fetch`, `now`, `sleep`, `out` and `err` missing or not a function: `failed: error` (nothing printed when `err` is the one missing, as A11), no env key read, no call. A `deps` with only those five members passes the reference run.

**main.** `main(['restart'], …)` resolves to 0 on the reference; `main(['restart', 'x'], …)` fails `usage` with no env key read; `main(['logs'], …)` fails `usage`.

**Command line**, spawned with a built-from-scratch env:
1. Only `PATH` set, mode `restart`: exit 1, stderr exactly `northflank-deploy: failed: config (NORTHFLANK_API_TOKEN); service not changed\n`, stdout empty.
2. A `node:http` server on `127.0.0.1` serves both the API and the origin: `NORTHFLANK_API_URL=http://127.0.0.1:<port>`, `SERVICE_PUBLIC_ORIGIN=http://127.0.0.1:<port>` and `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP=1`, with the reference token and IDs. It answers `GET /projects/zzmark-project-2/services/zzmark-service-3` with 200 and `service('COMPLETED')`, `POST /projects/zzmark-project-2/services/zzmark-service-3/restart` with 200 and a marker body, and `GET /readyz` with 200 and a marker body. Exit 0; stderr empty; stdout lines match, in order, `read service: HTTP 200, deployment COMPLETED`, `service restart: HTTP 200`, `/^northflank-deploy: rollout: COMPLETED, \d+ s$/`, `/^northflank-deploy: readyz: HTTP 200, \d+ s$/`, `readyz ready`, `rollout seen in progress: no`, `restart passed`; no marker. The server saw exactly: GET the service path, POST the restart path (with `authorization: Bearer zzmark-token-1` and no body), GET the service path, GET `/readyz`. This case takes about 10 s for the first round's sleep, plus a few seconds for the child to exit (fetch keeps the unread answers' connections open for its keep-alive time); give it a 40 s timeout.
3. The same server answering the restart with 500: exit 1, stderr exactly `northflank-deploy: failed: service-restart (HTTP 500); service may have changed\n`, and the server saw no request after the POST.

**C66. What changes in `tests/northflank-deploy.test.mjs`.** I have not read that file (Contract First); these are the changes the contract forces, named by the clause each test implements. The Tester finds them by searching that file for `STEPS` and `'restart'`, and changes nothing else in it.
1. **The `STEPS` test** (C12, as C47 amended it): its expected list gains `'service-state'`, `'service-restart'`, `'restart-poll'` and `'restart'`, appended in that order after `'pause'`. The test may stay where it is.
2. **Every case that expects `restart` to fail `usage`** (C55's `main(['restart'], …)`, the "main" paragraph of C56, and any earlier list of words still to come that holds `restart`): `restart` is removed from it, and `logs` stays. If a case held only `restart`, it becomes the same case for `logs`. No new `restart` test goes in that file: they are all in the new file.
3. Nothing else. Every other test of that file still passes unchanged: no other mode's behaviour, line or constant changes.

## Part C: the amendments to `tests/release-workflow.test.mjs`

The Tester changes exactly these, and adds V1 to V5's tests after U5. An amended test whose title carries a Task tag, such as `(24.6)`, takes `(24.7)`; each amended constant or test may carry a one-line comment naming TASK-24.7 and its V clause. The file's opening comment gains: "TASK-24.7's Task Contract amends C5, C14a, C14b, C14e, D1, D2, D3, D5, D10, S7 and S11, and, through their constants only, W1, D9, D11 and S1, and adds clauses V1 to V5: a restart job of its own runs the restart script; operate keeps only logs."

I checked the list: with V2's job and the amended `operate` spliced into a copy of `release.yml` (with V6's header), today's test file fails exactly these 14 tests and passes the other 171: C5 (the jobs), C14a, C14b (counts), C14e (second test), W1 (23.6), D1 (operate), D5 (count), D9 (S8, second test), D10, D11, S1, S7 (first and second tests), S11 (first test). An amended copy of the test file, written as below, passes 200 of 200 on the spliced copy, and fails 33 on today's `release.yml`.

**Constants.**
- New, after `PAUSE_IF`: `RESTART_IF = `${DI} && inputs.mode == 'restart'``.
- `OPERATE_IF = `${DI} && inputs.mode == 'logs'``.
- `JOBS = ['push-checks', 'push-build', 'validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'restart', 'operate']`.
- `DISPATCHED = ['validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'restart', 'operate']`. `STEPPED` stays derived from it, so it gains `restart`, and with it `INPUTS_AT`, D5's per-job tests, D9's first test and D10's loop.
- New, after `PAUSE_IDS`: `RESTART_STEP` (V2), and `RESTART_IDS = [undefined, 'validate', 'restart']`.
- `SECRET_AT` gains V4's four paths and values, after the pause step's four (25 entries).
- `TOKEN_KEYS_AT` gains `'jobs.restart.steps.2.env.NORTHFLANK_API_TOKEN'` (10 entries).
- `IFS` gains `restart: RESTART_IF`, after `pause`; `operate` takes the new `OPERATE_IF`.
- `NEEDS` gains `restart: 'validate'` (a string), after `pause`.
- `SHAPES` gains `restart: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 15 }`, after `pause`.
- `INPUT_AT`, `STEP_KEYS`, `SMOKE_JOBS`, `SMOKED_JOBS`, `NEW_STEP_FORBIDDEN`, `PAUSE_STEP`, `PAUSE_IDS` and `NOT_BUILT` are unchanged.

**Clauses.**
- **C5:** title "the jobs are exactly push-checks, push-build, validate, checks, build, deploy, smoke, rollback, pause, restart, operate, in order". The test reads `JOBS`. The other C5 tests are unchanged and cover `restart` through `DISPATCHED`.
- **C14a:** "the environment values are eight times production, on validate, build, deploy, smoke, rollback, pause, restart, operate only": `Array(8).fill('production')`; the job list `['validate', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'restart', 'operate']`; the paths `jobs.<name>.environment` for those eight, in that order (`jobs.restart.environment` after `jobs.pause.environment`). The `always()` assertion stays.
- **C14b (counts):** "ci.yml is called twice, the checkout used 9 times and the attest action twice": `{ [CI_CALL]: 2, [CHECKOUT.uses]: 9, [ATTEST_USES]: 2 }`. The set and pinning tests stay.
- **C14e (first test):** unchanged (`github.token` 7 times).
- **C14e (second test):** title ends "…the Northflank and smoke tokens only where S4, S5, R4, U2 and V2 put them". It reads the extended `TOKEN_KEYS_AT`. A10 holds for the new path too.
- **W1 (23.6):** unchanged in its text; it reads the new `JOBS` and `DISPATCHED`.
- **D1:** through `IFS` (titles follow from the values): `restart` runs only if `RESTART_IF`; `operate` only if the new `OPERATE_IF`.
- **D2:** through `NEEDS`: `restart needs exactly "validate", and so validate`.
- **D3:** through `SHAPES`: `restart` has only its keys, runs on ubuntu-latest in production, for at most 15 minutes. The other shapes, and the permissions tests, are unchanged.
- **D4:** unchanged; it passes (no `permissions` on `restart`, V5).
- **D5:** the per-job tests cover `restart` through `STEPPED`. The count test reads "scripts/release-validate.mjs is named exactly 8 times, all as the validation runs": `countOf(...) === 8` and `Array(8).fill(...)`.
- **D8:** unchanged: only `operate` keeps the placeholder.
- **D9:** both tests unchanged in their text. The first covers `restart` through `STEPPED`. The second's `INPUTS_AT` admits `restart`'s validation `INPUT_` paths through `STEPPED`; its nine `INPUT_AT` values are unchanged.
- **D10:** "vars. appears exactly 8 times, always as vars.RELEASE_ACTORS": 8 in both assertions.
- **D11:** unchanged in its text. It compares with the extended `SECRET_AT`.
- **D12:** unchanged; it covers `restart` through `DISPATCHED`.
- **S1:** unchanged in its text; it reads the new `JOBS`.
- **S2:** unchanged; it passes (restart has no `started`, `precheck` or `smoke` step, and operate's `if` holds no `smoke`).
- **S7:** first test: "the values that hold secrets. are exactly the 25 of S7, R7, U4 and V4, each at its path", with `Object.keys(SECRET_AT).length === 25`. Second test: "secrets. appears exactly 25 times in the text, naming the six secrets as S7, R7, U4 and V4 count them", with `=== 25` and the counts `{ SMOKE_MCP_TOKEN: 6, SERVICE_PUBLIC_ORIGIN: 5, NORTHFLANK_API_TOKEN: 4, NORTHFLANK_PROJECT_ID: 4, NORTHFLANK_SERVICE_ID: 4, NORTHFLANK_JOB_ID: 2 }`. Third test unchanged.
- **S11 (first test):** "scripts/northflank-deploy.mjs is named 10 times, all in the precheck, deploy, rollback, pause, restart and summary runs": `countOf === 10`; `runs.length === 10`; every run is one of `PRECHECK_STEP.run`, `DEPLOY_STEP.run`, `ROLLBACK_STEP.run`, `PAUSE_STEP.run`, `RESTART_STEP.run` or `DEPLOY_SUMMARY_STEP.run`; the precheck run ×3, the summary run ×3, and the deploy, rollback, pause and restart runs ×1 each. The second S11 test is unchanged (3).
- **U1 to U5:** unchanged, and still passing: no `if` but `pause`'s holds `'pause'`, and U5's name is still absent.
- **Unchanged and still passing on the new file:** C1 to C13, C14b's set and pinning tests, C14c, C14d, the first C14e test, W1's other tests, D2's `validate`, D3's other tests, D4, D6, D7, D8, D12, D13, S2, S4, S5, S6, S9, S10, the second S11 test, R1 to R6, and U1 to U5.

**New tests**, after U5, under a heading "TASK-24.7: the restart job (V1 to V5)":
- **V1:** `job('restart').if === RESTART_IF` and `job('restart').needs === 'validate'`; and no job but `restart` has an `if` holding `'restart'`. (Keys and limit are D3's; steps 0 and 1 are D5's; no `permissions` is D4's.)
- **V2:**
  - the step ids are `RESTART_IDS`, and the keys per step, without `name`, are `[['uses','with'], ['env','id','run'], ['env','id','run']]`;
  - `steps.slice(2).map(withoutName)` `deepEqual`s `[RESTART_STEP]`, with `steps.length === 3`;
  - the restart run (step 2) is a PLAIN scalar with the value `node scripts/northflank-deploy.mjs restart`;
  - the restart step has none of `NEW_STEP_FORBIDDEN`.
- **V3:** no step of `restart` has the id `started`, `precheck`, `smoke`, `summary` or `login`; no `env` key of its steps starts with `SMOKE_`, `SUMMARY_`, `DEPLOY_` or `ROLLBACK_`; and `JSON.stringify(job('restart'))` holds `northflank-deploy.mjs restart` and none of `shared/scripts/smoke-live.mjs`, `GITHUB_STEP_SUMMARY`, `github.token`, `NORTHFLANK_JOB_ID`, `NORTHFLANK_API_URL` and `tee `.
- **V4:** the paths under `jobs.restart.` whose values hold `secrets.` are exactly the four `jobs.restart.steps.2.env.<key>` for the keys of `RESTART_STEP.env`. (The values and the counts are S7's and D11's tests; the token key is C14e's.)
- **V5:** `job('operate').if === OPERATE_IF`, and no job but `operate` has an `if` holding `'logs'` (with `job('restart')` called first, so the test is not vacuous before this Task).
- **V6:** none (comments are not pinned). S12's rules still hold through C14d and C14e. U5 still covers `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP`.

## Decisions taken in this contract

1. **A `restart` job of its own**, as the brief and the Manager's decision 55 say. It holds three Northflank secrets and the origin, so it is kept apart from `operate`'s placeholder, which holds none, and `operate` keeps only `logs` for TASK-24.8. Placed after `pause`, before `operate`. Its shape is `pause`'s except the limit.
2. **No smoke step, no start-time step and no summary step.** The spec's `restart` row gives the restart and the poll only, and the Smoke Proof Walk runs the smoke checks as their own dispatches around the restart (spec section 5).
3. **15 minutes** (V3), not 10: the 5-minute poll, the read, the restart call and the last round's requests leave only about 1 minute to spare under 10.
4. **The service is read before the restart** (C59 step 3), with C6's rules and any lower-case owner, and **the restart is refused unless the deployment is `COMPLETED`** (step `service-state`, C62). An unexpected answer stops the run before any change, as the Milestone notes ask.
5. **Every round checks that the image is unchanged** (C61 step 4, C62).
6. **10 s cadence, the first round after one interval, at most 30 rounds, 5 minutes by `deps.now()`** (C61, C62).
7. **`/readyz` is asked only in a round whose status is `COMPLETED`, and one 200 passes** (C62).
8. **A `COMPLETED` seen before any `PENDING` or `IN_PROGRESS` counts**, and the run prints `rollout seen in progress: yes` or `no` so the Release Engineer can see which happened (C62). The strict alternative, and exactly what it changes, is in C62, for the Team lead to choose.
9. **The restart call accepts 200 to 299 only; 409 fails** (C60). Northflank documents only 200. Unlike the resume's documented "not paused" 409 and the pause's let-`/healthz`-decide 409, a 409 to a restart cannot mean "already done": a restart is never already done.
10. **The config is `readPauseConfig`'s**, unchanged and not renamed (C57): the same five names and the test-only allowance. Renaming an exported function would change TASK-24.6's tested interface. For `restart`, a loopback origin in production would make every `/readyz` "no answer" and so fail the run, never pass it, but the allowance rule stays the same for both modes.
11. **No `/readyz` or `/healthz` probe before the restart.** Unlike pause (TASK-24.6 decision 4), a wrong origin cannot make a restart pass: it makes it fail with `readyz: no answer` lines, which name the problem.
12. **Suffixes** (C64): `service not changed` up to the state refusal, `service may have changed` for a failed restart call, `service changed` after an accepted one, as C17 does for the resume.
13. **Four new `STEPS` entries** (`service-state`, `service-restart`, `restart-poll`, `restart`), so each failure line names where the run stopped. `read-service` is reused for the read, since its details and suffix are C6's.
14. **No digest is printed.** The digest the service runs is not needed for the restart's evidence; C64 adds it to the never-printed list for this mode.
15. **The tests go in the new file `tests/northflank-deploy-restart.test.mjs`** with a harness of its own, and `tests/northflank-deploy.test.mjs` changes only as C66 lists.

## Traceability

- **Criterion 1** (restart calls the restart endpoint, then polls until the deployment is `COMPLETED` and the public `/readyz` answers ready, for at most 5 minutes; `FAILED` or the timeout fails the run):
  - Contract: C59 (order, the read and the state refusal, no other Northflank call), C60 (the restart call), C61 (the rounds, the limit by the clock), C62 (the decisions), C63 (the `/readyz` request), C64 (the `restart-poll` and `restart` lines).
  - Tests: `tests/northflank-deploy-restart.test.mjs`, C65's reference run (the call log, the `init`s, the requests under the API base), the read cases, the restart-call cases, round cases 1 to 12 with the mocked API, origin and injected clock (`FAILED` is case 7, the timeout cases 3, 4 and 6, a pass at the limit case 5), and command-line cases 2 and 3 against a loopback server. The criterion's Proof names `tests/northflank-deploy.test.mjs`; with the brief's new file, the Proof is `node --test tests/northflank-deploy-restart.test.mjs` (see the report).
- **Criterion 2** (its own job in `release.yml` runs it for `mode: restart`; no body, token, ID or origin is printed):
  - Contract: V1 to V5 (the `restart` job, decision 1), C64 (the no-value rule), C63 and C60 (only `status` read from those answers).
  - Tests: `tests/release-workflow.test.mjs`'s V1 to V5 and the amended C5, C14a, C14b, C14e, D1, D2, D3, D5, D10, D11, S7, S11; `tests/northflank-deploy-restart.test.mjs`'s no-leak assertion over every case (markers in every body, ID, `imagePath`, the origin and the never-read names), the recording answers, and the command-line cases.

Team lead's notes on approval: every decision is accepted as written, decision 5 included (a COMPLETED seen without an earlier PENDING or IN_PROGRESS counts; the line "rollout seen in progress: yes|no" keeps it visible; C62's strict alternative is not taken, because Northflank documents no status change on restart and the strict reading could fail every restart). The runbook (Milestone 3) should tell the Release Engineer what "rollout seen in progress: no" means. The tests go in tests/northflank-deploy-restart.test.mjs; criterion 1's proof names it (the Manager's decision 56).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Criterion 2 reworded from 'The operate job' to 'Its own job in release.yml' (the Manager's decision 55).

Task start: commit 8e9671ea0a3aed691ce26d4951d1107a7051f8a9, 2026-12-09T15:21:12Z. The Engineers' worktrees start here too.

The proofs name tests/northflank-deploy-restart.test.mjs, the Task's own test file (the Manager's decision 56).

Task Way: Contract First. Referee Rounds: 1 (green: northflank-deploy-restart 98/98, northflank-deploy 1382/1382, release-workflow 200/200, root npm test 1912/1912). Joined work: TASK-24.7-referee 9929c9e (tests a01918e, code 5293f1f).
<!-- SECTION:NOTES:END -->
