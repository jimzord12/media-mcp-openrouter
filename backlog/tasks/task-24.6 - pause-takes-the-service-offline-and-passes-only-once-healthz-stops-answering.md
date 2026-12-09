---
id: TASK-24.6
title: pause takes the service offline and passes only once /healthz stops answering
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:16Z'
updated_date: '2026-12-09T15:21:03Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 67000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 6 of Milestone 2 (TASK-24). Spec 4.1 mode: pause. Criterion P11 (pause), P12 for this path. Files: scripts/northflank-deploy.mjs, .github/workflows/release.yml (operate job); tests: tests/northflank-deploy.test.mjs, tests/release-workflow.test.mjs.
Way: Contract First. Way Signals: 1 yes (extends the script interface and the workflow); 2 yes (production, the rollback of a Release); 3 yes (a failing pause is what the caller sees); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pause calls the pause endpoint; a 2xx or an already-paused answer (409) goes on to the /healthz check, any other answer fails. Proof: node --test tests/northflank-deploy.test.mjs
- [ ] #2 It passes once the public /healthz stops answering 200 within 2 minutes, and fails otherwise. Proof: the same test with a mocked origin and clock
- [ ] #3 Its own job in release.yml runs it for mode: pause; no body, token, ID or origin is printed. Proof: the same tests and tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-24.6, mode pause and release.yml's pause job), approved by the Team lead on 2026-12-09

This contract has three parts:
- Part A: the new `pause` job of `release.yml`, and what `operate` keeps (U1 to U6).
- Part B: the new script mode `pause`, extending the approved contracts of TASK-24.1 (C1 to C10, A1 to A3), TASK-24.2 (C11 to C18, A4 to A6), TASK-24.3 (C19 to C30, A7 to A9), TASK-24.4 (C31 to C35, S1 to S12, A10, A11) and TASK-24.5 (C36 to C46, R1 to R8). Everything in them still holds except the amendments in C47. Clause numbers continue from C46 (C47 to C56).
- Part C: the amendments to `tests/release-workflow.test.mjs`. Each clause listed there changes as written. Every clause not listed stays exactly as it is.

Notation, as in TASK-24.4 and TASK-24.5: `E(x)` is the string `${{ x }}`. "Exactly" for a step means `deepEqual` of the step without its `name` (`withoutName`). Step names and comments are what the Implementer writes. They are not pinned, but they must keep S12's rules.

Files: `scripts/northflank-deploy.mjs`, `.github/workflows/release.yml`, `tests/northflank-deploy.test.mjs`, `tests/release-workflow.test.mjs`. No new fixture file and no new dependency.

## Part A: `release.yml`

**U1. The jobs, and what stays.**
- The jobs, in this order: `push-checks`, `push-build`, `validate`, `checks`, `build`, `deploy`, `smoke`, `rollback`, `pause`, `operate`. `pause` is new, placed after `rollback` (it is the rollback of spec section 5's D-3) and before `operate`.
- `pause`:

| Key | Value |
|---|---|
| `name` | `Pause` (not pinned; a string) |
| `if` | `github.event_name == 'workflow_dispatch' && inputs.mode == 'pause'` |
| `needs` | `validate` (a string) |
| `runs-on` | `ubuntu-latest` |
| `environment` | `production` |
| `timeout-minutes` | `10` (a number; U3) |
| `steps` | U2's three steps |

  It has exactly the keys `environment`, `if`, `needs`, `runs-on`, `steps`, `timeout-minutes` and an optional `name`. No `permissions` (the workflow's default `contents: read`), `env`, `outputs`, `defaults`, `concurrency` or `continue-on-error`.
- `operate`'s `if` becomes `github.event_name == 'workflow_dispatch' && (inputs.mode == 'restart' || inputs.mode == 'logs')`. Everything else in `operate` is unchanged: `needs: validate`, `environment: production`, `timeout-minutes: 10`, and its steps the checkout, the validation and the not-built placeholder (D8). Its comment becomes "Will restart or read the logs of the live service…".
- Every other job is unchanged. The workflow's top-level keys, triggers, inputs, default permissions and concurrency are unchanged. `mode: pause` reaches exactly one job: no `if` but `pause`'s holds `'pause'`.

**U2. The `pause` job, exactly.** The YAML below is the whole job. Spliced into the current file in place of the text from `operate`'s comment to the end of the file, followed by the amended `operate` job, it parses with the `yaml` package as one document with no errors: I checked this on a copy (`parseAllDocuments` gives 1 document and 0 errors; the jobs are U1's ten, in U1's order).

```yaml
  # The rollback of a Release while no live version exists to go back to: pauses the service,
  # then passes only once its public health check has stopped answering 200, within 2 minutes.
  # The schema stays. No smoke checks and no summary step: the spec gives none for a pause, and
  # the step's log holds the script's lines. The Northflank token, the project and service IDs
  # and the public origin reach only the pause step. 10 minutes: about 2 for the first steps, at
  # most about 3 for the health probe, the pause call and the 2-minute check, 5 to spare.
  pause:
    name: Pause
    if: github.event_name == 'workflow_dispatch' && inputs.mode == 'pause'
    needs: validate
    runs-on: ubuntu-latest
    environment: production
    timeout-minutes: 10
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

      # The script's exit status is the step's: a pause the health check does not confirm within
      # 2 minutes fails the job, and the rollback has failed.
      - name: Pause on Northflank
        id: pause
        env:
          NORTHFLANK_API_TOKEN: ${{ secrets.NORTHFLANK_API_TOKEN }}
          NORTHFLANK_PROJECT_ID: ${{ secrets.NORTHFLANK_PROJECT_ID }}
          NORTHFLANK_SERVICE_ID: ${{ secrets.NORTHFLANK_SERVICE_ID }}
          SERVICE_PUBLIC_ORIGIN: ${{ secrets.SERVICE_PUBLIC_ORIGIN }}
        run: node scripts/northflank-deploy.mjs pause
```

As values, for the tests:
- Step ids, in order: `PAUSE_IDS = [undefined, 'validate', 'pause']`.
- Keys per step, sorted, without `name`: `['uses','with']`, `['env','id','run']`, `['env','id','run']`.
- Steps 0 and 1 are exactly D5's `D_CHECKOUT` and `VALIDATE_STEP`; the validation's `run` is a single-line PLAIN scalar.
- `PAUSE_STEP` = `{ id: 'pause', env: { NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'), NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'), NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'), SERVICE_PUBLIC_ORIGIN: E('secrets.SERVICE_PUBLIC_ORIGIN') }, run: 'node scripts/northflank-deploy.mjs pause' }`. Its `run` is a single-line PLAIN scalar, with no pipe and no `tee`.
- The pause step has no `if`, `continue-on-error`, `shell`, `working-directory`, `timeout-minutes`, `uses` or `with`.
- Its env has no `NORTHFLANK_JOB_ID` (the pause never reads the job), no `NORTHFLANK_API_URL` (the script's default is used), no `GH_TOKEN`, no `SMOKE_*`, `SUMMARY_*`, `DEPLOY_*` or `ROLLBACK_*` name, and no `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP` (C49): that name appears nowhere in the file.

What the steps do:
- **Steps 0 and 1.** D5's checkout and validation, unchanged, so P10 holds for the new job: a re-run of this job alone repeats the validation with that attempt's triggering actor. `validate` already accepts `mode: pause` with every other input empty or default.
- **pause.** Runs mode `pause` (Part B). The run is on the failed version's tag (spec 4.1). The step's exit status is the script's: exit 1 fails the step and the job. Stdout and stderr go to the log only; nothing is kept in a file, because no later step reads them.
- **No smoke and no summary.** Spec 4.1 "mode: pause" gives the pause call and the `/healthz` check only, and the section 5 Rollback row says "the run passes once `/healthz` stops answering". There is no smoke step (a paused service cannot pass one), no start-time step, no precheck, and no summary step. The Release Engineer's evidence is the job's result and the step's log lines (C54).

**U3. Why 10 minutes.**
- About 2 for the checkout with full history and the validation.
- Under 1 for the script before its checks: the health probe before the pause (at most 5 s, C51) and the pause call (at most 30 s, C50).
- At most about 2 and a quarter for the checks: the 2-minute limit is measured from the pause answer, and the last check can add its 5 s request.
- About 5 to spare.
- A cancel at the job limit is the same as the script's own timeout: the pause may have been applied, and the run failed. It is the same limit `operate` has, so the job's shape equals `operate`'s.

**U4. Secrets, tokens and inputs.**
- `secrets.` now appears 21 times: TASK-24.5's 17, plus these four, each exactly as written:

| Path | Value |
|---|---|
| `jobs.pause.steps.2.env.NORTHFLANK_API_TOKEN` | `E('secrets.NORTHFLANK_API_TOKEN')` |
| `jobs.pause.steps.2.env.NORTHFLANK_PROJECT_ID` | `E('secrets.NORTHFLANK_PROJECT_ID')` |
| `jobs.pause.steps.2.env.NORTHFLANK_SERVICE_ID` | `E('secrets.NORTHFLANK_SERVICE_ID')` |
| `jobs.pause.steps.2.env.SERVICE_PUBLIC_ORIGIN` | `E('secrets.SERVICE_PUBLIC_ORIGIN')` |

  The multiset of names: `SMOKE_MCP_TOKEN` ×6, `SERVICE_PUBLIC_ORIGIN` ×4, `NORTHFLANK_API_TOKEN` ×3, `NORTHFLANK_PROJECT_ID` ×3, `NORTHFLANK_SERVICE_ID` ×3, `NORTHFLANK_JOB_ID` ×2.
- So the Northflank secrets are still only in the deploy-script steps (`deploy`, `rollback`, `pause`), as P6 and the Milestone notes say, and the origin reaches the smoke steps and the one step that polls `/healthz`.
- Token-named keys (C14e's walk, besides `GH_TOKEN` and `id-token`): TASK-24.5's eight, plus `jobs.pause.steps.2.env.NORTHFLANK_API_TOKEN`.
- `github.token` stays at 7: the pause job has none. `docker login` stays at 3.
- `inputs.`: only the pause job's `if` and its validation's `INPUT_` env. No new `INPUT_AT` entry: S8's and R7's nine stay.
- `vars.` appears 7 times (the pause job's validation adds one), always as `vars.RELEASE_ACTORS`. `scripts/release-validate.mjs` appears 7 times, all as the validation runs.
- The pinned checkout appears 8 times. `environment: production` appears 7 times: on `validate`, `build`, `deploy`, `smoke`, `rollback`, `pause`, `operate`.
- `scripts/northflank-deploy.mjs` appears 9 times, all in `run` values: the precheck run 3 times, the summary run 3 times, the deploy, rollback and pause runs once each. `shared/scripts/smoke-live.mjs` stays at 3.
- No run holds an expression (C14c). Every `env` key is a step's.

**U5. Permissions.** The default `contents: read` only. The pause job sets no `permissions` key, so D4's list (`permissions`, `jobs.push-build.permissions`, `jobs.build.permissions`, `jobs.rollback.permissions`) is unchanged. The job needs no GitHub permission: it calls Northflank with its own token and the public origin with none.

**U6. The file's comments (not pinned).**
- The header's "The steps that pause, restart and read logs are not built yet: that job stops with an error after its first steps" becomes "A pause, on the failed version's tag, pauses the service and passes only once its public health check stops answering. The steps that restart and read logs are not built yet: that job stops with an error after its first steps".
- S12's rules hold: no comment holds `secrets.`, `vars.`, `github.token`, `GITHUB_TOKEN`, `openrouter`, `setup-node`, a status function call, a full script path, `cache-from` or `cache-to`. (A comment that ends a sentence with the word "secrets" followed by a full stop would break S7's count: U2's comments avoid it.)

## Part B: the `pause` mode of `scripts/northflank-deploy.mjs`

**C47. What this changes in the earlier contracts, and nothing else.**
- C1: add `readPauseConfig`, `waitForHealthzToStop` and `pause` to the functions whose outside effects come only through `deps`. `AbortSignal.timeout` stays the one exception. No new import.
- C2: the accepted words are now `deploy`, `summary`, `smoke-precheck`, `rollback` and `pause`. Anything else still fails `usage`. `realDeps` is unchanged: the mode uses `fetch`, `now`, `sleep`, `out` and `err` only. TASK-24.1's list of later words is now `restart` and `logs`.
- C3: `main(argv, env, deps)` calls `pause(env, deps)` for `pause`. It resolves to 0 when the mode passed and 1 otherwise, and never rejects. The other modes and their `deps` checks are unchanged.
- C5: the pause request (C50) follows C15's resume rules: `Authorization` and `Accept` only, no body, no `Content-Type`, `redirect: 'error'`, the 30 s signal, and its body never read. The `/healthz` requests (C51) are not Northflank requests: they follow C51 only.
- C9 and C17: the failure lines of the new steps take the suffix `; service may have changed` (C54). `config` keeps `; service not changed`; `error` stays exactly `northflank-deploy: failed: error`.
- C12: `STEPS` gains `'service-pause'` and `'pause'`, appended in that order after `'attestation'`. Every earlier entry and constant is unchanged.
- The file's header comment names the mode, its env names (with the test-only allowance), its exit codes, and says that the pause is checked from outside, by the public `/healthz`, never by a Northflank field.

**C48. New exports.**
- Constants:
  - `PAUSE_LIMIT_MS = 120000`
  - `HEALTHZ_PATH = '/healthz'`
  - `HEALTHZ_INTERVAL_MS = 5000`
  - `HEALTHZ_TIMEOUT_MS = 5000`
  - `HEALTHZ_STOPPED_IN_A_ROW = 2`
  - `MAX_HEALTHZ_CHECKS = 25`
  - `LOOPBACK_ALLOWANCE = 'SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP'`
- `readPauseConfig(env)` returns `{ ok: true, config }` or `{ ok: false, name }`, and never throws. `config` is `{ token, projectId, serviceId, apiUrl, origin }`, `origin` exactly the value of `SERVICE_PUBLIC_ORIGIN`.
- `waitForHealthzToStop(config, deps)` makes C52's checks and prints their lines, `healthz stopped answering` included. It resolves to `{ ok: true, checks }` (`checks` the number of checks made, 2 to 25) or to `{ ok: false, step: 'pause', detail: 'timeout' }`, or to `{ ok: false, step: 'error', detail: null }` on any throw (a `deps.now()` that is not a finite number included, as A5). It never rejects, and never prints the final failure line (A2). It is called only with a `deps` whose five members are functions (as A4).
- `pause(env, deps)` is as C49 says.

**C49. `pause(env, deps)`, in this order.**
1. It checks that each of `fetch`, `now`, `sleep`, `out` and `err` is a function. If one is not, it fails `error` before reading the env and before any call (A1). It never checks or calls `gh`, `readFile`, `appendFile` or `git`: a `deps` without them is valid.
2. `readPauseConfig(env)` (C50's table). The first failing name fails `config (<NAME>)`, before any call.
3. The health probe before the pause (C51): one GET of `<origin>/healthz`. Its answer never changes the result.
4. The pause call (C50). A failure stops the run there.
5. `waitForHealthzToStop(config, deps)` (C52).
6. `northflank-deploy: pause passed` to `deps.out`. It resolves to `{ ok: true, step: null, detail: null }`.

- A failure at any step prints the one C54 line to `deps.err` and resolves to `{ ok: false, step, detail }`. Any throw becomes `{ ok: false, step: 'error', detail: null }`, with the `error` line. It never rejects.
- **No other Northflank call.** The only request under `apiUrl` is the one pause POST. No read call comes first: no GET of the service, the job or the runs (decision 3). No resume, no PATCH, no retry.

**C50. The env, and the pause call.**

The env names, checked in this order. The first that fails stops the run with `config (<NAME>)`, before any call. Values are used as given, with no trimming. Unset or `undefined` counts as `''`, and a value that is not a string is invalid. `NORTHFLANK_JOB_ID`, `DEPLOY_*`, `ROLLBACK_*`, `GH_TOKEN`, `SMOKE_*` and `SUMMARY_*` are never read.

| Name | Rule |
|---|---|
| `NORTHFLANK_API_TOKEN` | C4's |
| `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID` | C4's |
| `SERVICE_PUBLIC_ORIGIN` | At most 2048 characters, and either the HTTPS form or, only with the allowance, the loopback form (below) |
| `NORTHFLANK_API_URL` | C4's (optional; `''` or unset means `DEFAULT_API_URL`) |

- **The HTTPS form:** `^https:\/\/L(\.L)*(:P)?$`, where `L` is `[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?` and `P` is `[1-9][0-9]{0,4}` with a value of at most 65535. So: scheme `https` in lower case, a host name of dot-separated labels, an optional port, and nothing after it: no path (not even `/`), no query, no fragment and no userinfo.
- **The loopback form, test-only:** `^http:\/\/127\.0\.0\.1:P$`, the same `P`. It is accepted only when `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP` (`LOOPBACK_ALLOWANCE`) is exactly the string `'1'`. Any other value of that name (unset, `''`, `'0'`, `'true'`, `' 1'`, `'1\n'`, a number) leaves the allowance off, and is never itself a config failure. The allowance never widens the HTTPS form or admits another loopback form. `release.yml` never sets it (U2); only the command-line test does (C56). It exists because, unlike `NORTHFLANK_API_URL`, the origin is set in production from a secret, and a loopback origin there would make every check "no answer" and so pass a pause that never happened (decision 5).
- The script may read `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP` while checking `SERVICE_PUBLIC_ORIGIN`. So the names it may read are those six.
- Accepted examples: `https://zzmark-public-54.example`, `https://Zzmark-Public-54.Example:8443`, `https://p01--media-mcp--zzmark.code.run`, `https://127.0.0.1:8443`, and `http://127.0.0.1:8080` with the allowance `'1'`.
- Refused examples (each `config (SERVICE_PUBLIC_ORIGIN)`): `''`; `zzmark-public-54.example`; `http://zzmark-public-54.example`; `https://zzmark-public-54.example/`; `https://zzmark-public-54.example/healthz`; `https://zzmark-public-54.example?x=1`; `https://zzmark-public-54.example#x`; `https://zzmark:pw@zzmark-public-54.example`; `https://zzmark-public-54.example:`; `…:0`; `…:65536`; `…:08443`; `https://-zzmark.example`; `https://zzmark-.example`; `https://zzmark..example`; `https://zzmark-public-54.example.`; `HTTPS://zzmark-public-54.example`; a leading space; a trailing `\n`; `https://[::1]:8443`; a number; `http://127.0.0.1:8080` with the allowance unset or `'true'`; and, with the allowance `'1'`, `http://localhost:8080`, `http://127.0.0.1`, `http://127.0.0.1:8080/` and `http://127.0.0.1:65536`.
- The `/healthz` URL is `origin + HEALTHZ_PATH`, for example `https://zzmark-public-54.example/healthz`.

**The pause call (step `service-pause`).**
- Exactly one `POST` to `B/projects/p/services/s/pause`, with `B` the API base, `p` and `s` the IDs.
- `init` is `{ method: 'POST', headers: { Authorization: 'Bearer <token>', Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }`: no `body` (absent, or `null` as A6) and no `Content-Type`.
- Success is any integer status from 200 to 299, or 409 (an already-paused answer is not a failure: the `/healthz` check decides, spec O7). Its body is never read, whatever the status.
- Any other integer status from 100 to 599 gives `HTTP <n>`. A network failure (a throw, a rejection, a timeout), or an answer without an integer `status` from 100 to 599, gives `network`. There is no `body` detail.
- On success it prints `northflank-deploy: service pause: HTTP <n>`, with `<n>` the actual status, and then reads `t0 = deps.now()`. It is never retried.

**C51. A `/healthz` request.** The same for the probe before the pause and for every check of C52.
- `deps.fetch(<origin>/healthz, init)`, awaited, with `init` exactly `{ method: 'GET', redirect: 'error', signal: AbortSignal.timeout(HEALTHZ_TIMEOUT_MS) }`: no `headers` (so no `Authorization` and no token of any kind), no `body`.
- **From any answer, of this request or of the pause call, the script reads only `status`.** It never reads `body`, `headers`, `text`, `json`, `arrayBuffer`, `blob` or `formData`. (Awaiting the answer may read `then`; the tests ignore that key.)
- The answer is **up** only when `status` is the number `200`.
- It is **down** otherwise: any other integer status (a 3xx, 4xx or 5xx, a 204), a network failure, a timeout, a rejection or a synchronous throw of `fetch`, a redirect that `redirect: 'error'` refuses, an answer that is not an object, or a `status` that is not an integer from 100 to 599.
- Its printed form is `HTTP <n>` when `status` is an integer from 100 to 599, and `no answer` otherwise.
- **The probe before the pause** (C49 step 3): one request, with no sleep before it, printed as `northflank-deploy: healthz before pause: HTTP <n>` or `northflank-deploy: healthz before pause: no answer`. It never fails the run, never counts as a check, and never reads `deps.now()` or calls `deps.sleep`. Its purpose is evidence (decision 4).

**C52. The checks (`waitForHealthzToStop`, step `pause`).** With `inARow = 0`, for `n` from 1 to `MAX_HEALTHZ_CHECKS` (25):
1. If `n > 1`, `await deps.sleep(HEALTHZ_INTERVAL_MS)` (5000). The first check comes right after the pause answer, with no sleep.
2. One C51 request.
3. `elapsed = deps.now() - t0`, read after the answer; `e = Math.floor(elapsed / 1000)`.
4. It prints `northflank-deploy: healthz: HTTP <n>, <e> s` or `northflank-deploy: healthz: no answer, <e> s`.
5. A down answer adds 1 to `inARow`; an up answer sets it back to 0.
6. When `inARow` reaches `HEALTHZ_STOPPED_IN_A_ROW` (2), it prints `northflank-deploy: healthz stopped answering` and resolves to `{ ok: true, checks: n }`.
7. Otherwise, when `elapsed >= PAUSE_LIMIT_MS` or `n === MAX_HEALTHZ_CHECKS`, it resolves to `{ ok: false, step: 'pause', detail: 'timeout' }`. Otherwise it checks again.

- So the run passes once two checks in a row, 5 s apart, are down, the second within 2 minutes of the pause answer, and fails when 2 minutes pass with `/healthz` still answering 200 (or with only a single down answer at the end).
- Step 6 comes before step 7: a second down answer at exactly 120 s passes.
- With the C10 clock (each `sleep` advances `now` by its argument, requests take no time), the checks are at 0, 5, …, 120 s: the 25th check is at 120 s, so both limits end the same check.
- No `/healthz` request is ever retried beyond this loop, and the checks never call Northflank.

**C53. Why two down answers in a row, and why 5 s** (decided).
- **Two in a row.** One down answer can be a blip of the public edge or the runner's network while the service still serves: a 502 during a moment's overload, a DNS failure, a timeout. Passing on it would report a rollback done when the failed version still serves. Two in a row, 5 s apart, need the service to be unreachable twice; a pause that took effect is unreachable every time, so it costs only 5 s. Three would cost 5 s more for little: the result goes to the Release Engineer, who reads the log lines (C54). An up answer between two down answers resets the count, so a service that flaps does not pass on two separate blips.
- **5 s cadence and 5 s per request.** Short enough that a pause that takes effect is seen within seconds, and 25 checks bound the loop. A request that hangs ends at 5 s as a down answer, and the 2-minute limit is still measured by `deps.now()`, so slow answers only mean fewer checks.

**C54. Output.** Every line starts `northflank-deploy: `. Everything in C9, C17 and A2 still holds.
- Progress lines to `deps.out`, in this order:
  1. `healthz before pause: HTTP <n>` or `healthz before pause: no answer`
  2. `service pause: HTTP <n>`
  3. one or more `healthz: HTTP <n>, <e> s` or `healthz: no answer, <e> s`
  4. `healthz stopped answering`
  5. `pause passed`
- Failure lines, one to `deps.err`, nothing after it:

| Step | Details | Suffix |
|---|---|---|
| `config` | the env name | `; service not changed` |
| `service-pause` | `HTTP <n>`, `network` | `; service may have changed` |
| `pause` | `timeout` | `; service may have changed` |

  For example: `northflank-deploy: failed: service-pause (HTTP 500); service may have changed` and `northflank-deploy: failed: pause (timeout); service may have changed`. `error` stays exactly `northflank-deploy: failed: error`, at any point.
- **Why "may have changed"** for both new steps: after a non-2xx answer or a network failure, Northflank may still have applied the pause; after a 409, or a pause still answering 200 at the limit, it may or may not have. The script cannot tell, and says so.
- **The no-value rule** now also covers the pause and `/healthz` answers. Never printed: the origin, the `/healthz` URL or any URL, the API base, the token, the project or service ID, any answer's body or header or part of one (a 409 body included), a status that is not an integer from 100 to 599, a thrown message, and the allowance's value. Only fixed words, env names, HTTP codes, seconds and counts are printed.

**C55. Exit codes.** `main(['pause'], env, deps)` resolves to 0 only after `pause passed`, and 1 otherwise. `main(['pause', 'x'], …)` fails `usage` with no env read. `main(['restart'], …)` and `main(['logs'], …)` still fail `usage`.

**C56. How the tests drive it.** These extend C10, C18, C30, C35 and C46's harness.

**Reference env.**
- C10's `NORTHFLANK_API_TOKEN=zzmark-token-1`, `NORTHFLANK_PROJECT_ID=zzmark-project-2`, `NORTHFLANK_SERVICE_ID=zzmark-service-3` and `NORTHFLANK_API_URL=https://zzmark-origin-6.example/v1`.
- `SERVICE_PUBLIC_ORIGIN=https://zzmark-public-54.example`.
- Names that must never be read, set to markers: `NORTHFLANK_JOB_ID=zzmark-job-4`, C10's `DEPLOY_IMAGE` and `DEPLOY_DIGEST`, `ROLLBACK_REPOSITORY=ZzMark-Owner-5/zzmark-repo-46`, `GH_TOKEN=zzmark-gh-49`, `SMOKE_MCP_TOKEN=zzmark-smoke-21`, `SMOKE_ORIGIN=https://zzmark-smoke-origin-55.example` and `SUMMARY_MODE=zzmark-summary-30`.
- The env is a `Proxy` recording keys, as C30's. The recorded keys must be a subset of `NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `SERVICE_PUBLIC_ORIGIN`, `NORTHFLANK_API_URL` and `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP`.

**No-leak assertion.** In every case, no `out` or `err` line, result or exit code matches `/zzmark/i`.

**Recording answers.** Each mocked answer is a plain object with a numeric `status`, wrapped in a `Proxy` that records every property read except `status` and `then`, and that carries `text`, `json`, `arrayBuffer`, `blob` and `formData` functions, a `body` and a `headers`, each holding a marker (such as `zzmark-healthz-56`). In every case the recorded reads are empty: the script reads only `status`.

**The mock `fetch`.** It records `{ method, url, init }` in one ordered log shared with `out`, `err` and `sleep`. It answers by method and URL. Repeated requests to the same method and URL take their answers in sequence: the `/healthz` URL first gives the probe's answer, then the checks'. It can reject or throw to simulate a network failure. The test may wrap `AbortSignal.timeout` to record its argument: 30000 for the pause request and 5000 for each `/healthz` request.

**The clock.** C10's: `now()` starts at 1800000000000; `sleep(ms)` records `ms` and advances `now` by `ms`. A variant advances it by 30000 on each sleep.

**Reference answers.**
- `/healthz` (`https://zzmark-public-54.example/healthz`): 200 with a body holding `zzmark-healthz-56`; 503 with a body holding `zzmark-healthz-57 paused`.
- Pause (`https://zzmark-origin-6.example/v1/projects/zzmark-project-2/services/zzmark-service-3/pause`): 200 with a body `{"data":{},"note":"zzmark-pause-58"}`.
- Error bodies carry markers, such as `{"message":"zzmark-error-60"}`; the 409 body is `{"message":"zzmark-error-59 already paused"}`.

**The reference run (criteria 1 and 2).** Answers: probe 200; pause 200; checks 200, 503, 503.
- `pause(env, deps)` resolves to `{ ok: true, step: null, detail: null }`, and `main(['pause'], …)` resolves to 0.
- Log, in order: GET `/healthz` (the probe); the `healthz before pause` line; POST pause; the `service pause` line; GET `/healthz`; sleep 5000; GET `/healthz`; sleep 5000; GET `/healthz`.
- `sleep` is called with `[5000, 5000]`.
- `out` lines, exactly, each with the prefix:
  1. `healthz before pause: HTTP 200`
  2. `service pause: HTTP 200`
  3. `healthz: HTTP 200, 0 s`
  4. `healthz: HTTP 503, 5 s`
  5. `healthz: HTTP 503, 10 s`
  6. `healthz stopped answering`
  7. `pause passed`
- Nothing goes to `err`.
- The pause `init` has exactly the headers `{ Authorization: 'Bearer zzmark-token-1', Accept: 'application/json' }`, `redirect: 'error'`, a signal, and no `body` (or `null`) and no `Content-Type`.
- Each `/healthz` `init` has `method: 'GET'`, `redirect: 'error'`, a signal, and no `headers` and no `body`.
- Exactly one request URL starts with `https://zzmark-origin-6.example/v1`: the pause POST. Every other request is a GET of the `/healthz` URL.

**The pause call (criterion 1).**
- Statuses 200, 201, 202, 204 and 299 each print `service pause: HTTP <n>` and go on to the checks, which pass as in the reference.
- 409, with the marker body: prints `service pause: HTTP 409` and goes on to the checks. With checks 503, 503 it passes (an already-paused service). With checks always 200 it fails `pause (timeout); service may have changed`: the 409 alone never passes.
- Statuses 100, 301, 302, 400, 401, 403, 404, 422, 500 and 502 each fail `service-pause (HTTP <n>); service may have changed`. In each, the log ends at the POST: no `/healthz` request after it, no `service pause` line, and no `sleep`.
- A rejecting `fetch`, a `fetch` that throws synchronously, and answers whose `status` is `'200'`, `200.5`, `0`, `600` or missing each fail `service-pause (network); service may have changed`, with the log ending at the POST.

**The probe before the pause.** It never changes the result:
- probe 503: the first line is `healthz before pause: HTTP 503`, and the run goes on as the reference;
- probe rejecting, or answering `{ status: '200' }`: `healthz before pause: no answer`, and the run goes on;
- probe 200 and pause 500: the run fails `service-pause (HTTP 500)` as above, after the probe line.

**The checks (criterion 2).**
1. **Stops at once:** checks 503, 503. Lines `healthz: HTTP 503, 0 s`, `healthz: HTTP 503, 5 s`, `healthz stopped answering`, `pause passed`; `sleep` `[5000]`.
2. **After some checks:** six 200s, then 404, then 502: passes at the 8th check, last check line `healthz: HTTP 502, 35 s`; `sleep` called 7 times.
3. **A single down answer is not enough:** 200, 503, 200, 503, 503: passes at the 5th check (`20 s`); the 503 at `5 s` did not pass the run.
4. **Never (the 2-minute failure):** every check 200. 25 checks; the last line `healthz: HTTP 200, 120 s`; `sleep` called 24 times with 5000; fails `pause (timeout); service may have changed`; `main` resolves to 1. No line `healthz stopped answering` or `pause passed`.
5. **A single down answer at the limit:** 24 checks of 200, then one 503 at `120 s`: fails `pause (timeout)`.
6. **A pass at exactly the limit:** 23 checks of 200, then 503 at `115 s` and 503 at `120 s`: passes, with `checks: 25`.
7. **The limit is measured by the clock:** the variant clock (30000 per sleep) with every check 200 fails `pause (timeout)` at the 5th check, last line `healthz: HTTP 200, 120 s`.
8. **Network failures count as down:** two checks that reject (a `DOMException` named `TimeoutError` with message `zzmark-timeout-61`, and a `TypeError` `zzmark-fetch-62`) print `healthz: no answer, 0 s` and `healthz: no answer, 5 s` and pass. So do a synchronous throw, a resolved `null`, `{}`, `{ status: '200' }`, `{ status: 0 }` and `{ status: 600 }`, each twice. A 503 then a rejection also passes (both down).
9. **Other non-200 statuses count as down:** 204 twice, 301 twice and 404 twice each pass, printed as `HTTP <n>`.
10. **`now` not finite** at `t0` or at a check: `failed: error`.

**Config.**
- Each of the five names missing, and each refused example of C50, fails `config (<NAME>); service not changed` with no call at all (no `fetch`, no `sleep`; the probe is not made).
- The first failing name wins: an invalid token with an invalid origin fails `config (NORTHFLANK_API_TOKEN)`.
- The allowance: `http://127.0.0.1:8080` with `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP=1` is accepted, and every `/healthz` request goes to `http://127.0.0.1:8080/healthz`. With the allowance `''`, `0`, `true`, ` 1` or `1\n`, it fails `config (SERVICE_PUBLIC_ORIGIN)`. An HTTPS origin with the allowance set passes as without it.
- `NORTHFLANK_API_URL` unset: the pause URL starts with `https://api.northflank.com/v1/projects/`.

**Deps.** Each of `fetch`, `now`, `sleep`, `out` and `err` missing or not a function: `failed: error` (nothing printed when `err` is the one missing, as A11), no env key read, no call. A `deps` with only those five members passes the reference run.

**main.** `main(['pause'], …)` resolves to 0 on the reference; `main(['pause', 'x'], …)` fails `usage` with no env key read; `main(['restart'], …)` and `main(['logs'], …)` fail `usage`.

**Command line**, spawned with a built-from-scratch env:
1. Only `PATH` set, mode `pause`: exit 1, stderr exactly `northflank-deploy: failed: config (NORTHFLANK_API_TOKEN); service not changed\n`, stdout empty.
2. The three Northflank names of the reference and `SERVICE_PUBLIC_ORIGIN=https://zzmark-public-54.example/zzmark`: exit 1, stderr exactly `northflank-deploy: failed: config (SERVICE_PUBLIC_ORIGIN); service not changed\n`, and no marker.
3. A `node:http` server on `127.0.0.1` serves both the API and the origin: `NORTHFLANK_API_URL=http://127.0.0.1:<port>`, `SERVICE_PUBLIC_ORIGIN=http://127.0.0.1:<port>` and `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP=1`. It answers `GET /healthz` with 200 until it receives `POST /projects/zzmark-project-2/services/zzmark-service-3/pause`, which it answers 200 with a marker body, and with 503 (marker body) after that. Exit 0; stderr empty; stdout lines match, in order, `healthz before pause: HTTP 200`, `service pause: HTTP 200`, `/^northflank-deploy: healthz: HTTP 503, \d+ s$/` twice, `healthz stopped answering`, `pause passed`; no marker. The server saw exactly: GET `/healthz`, POST the pause path (with `authorization: Bearer zzmark-token-1` and no body), GET `/healthz` twice. This case takes about 5 s for the check interval, plus a few seconds for the child to exit (fetch keeps the unread answers' connections open for its keep-alive time); give it a 30 s timeout.
4. The same server answering the pause with 500: exit 1, stderr exactly `northflank-deploy: failed: service-pause (HTTP 500); service may have changed\n`, and the server saw no `/healthz` request after the POST.

## Part C: the amendments to `tests/release-workflow.test.mjs`

The Tester changes exactly these, and adds U1 to U5's tests after R6. The file's opening comment gains: "TASK-24.6's Task Contract amends C5, C14a, C14b, C14e, D1, D2, D3, D5, D10, S7 and S11, and, through their constants only, W1, D9, D11 and S1, and adds clauses U1 to U5: a pause job of its own runs the pause script; operate keeps only restart and logs."

I checked the list: with U2's job spliced into a copy of `release.yml`, today's test file fails exactly these 14 tests and passes the other 156: C5 (the jobs), C14a, C14b (counts), C14e (second test), W1 (23.6), D1 (operate), D5 (count), D9 (S8, second test), D10, D11, S1, S7 (first and second tests), S11 (first test). An amended copy of the test file, written as below, passes 183 of 183 on the spliced copy, and fails 31 on today's `release.yml`.

**Constants.**
- New, after `SMOKE_IF`: `PAUSE_IF = `${DI} && inputs.mode == 'pause'``.
- `OPERATE_IF = `${DI} && (inputs.mode == 'restart' || inputs.mode == 'logs')``.
- `JOBS = ['push-checks', 'push-build', 'validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'operate']`.
- `DISPATCHED = ['validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'operate']`. `STEPPED` stays derived from it, so it gains `pause`, and with it `INPUTS_AT`, D5's per-job tests, D9's first test and D10's loop.
- New, after `ROLLBACK_SUMMARY_STEP`: `PAUSE_STEP` (U2), and `PAUSE_IDS = [undefined, 'validate', 'pause']` with the U tests.
- `SECRET_AT` gains U4's four paths and values (21 entries).
- `TOKEN_KEYS_AT` gains `'jobs.pause.steps.2.env.NORTHFLANK_API_TOKEN'` (9 entries).
- `IFS` gains `pause: PAUSE_IF`, after `rollback`; `operate` takes the new `OPERATE_IF`.
- `NEEDS` gains `pause: 'validate'` (a string), after `rollback`.
- `SHAPES` gains `pause: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 10 }`, after `rollback`.
- `INPUT_AT`, `STEP_KEYS`, `SMOKE_JOBS`, `SMOKED_JOBS` and `NOT_BUILT` are unchanged.

**Clauses.**
- **C5:** title "the jobs are exactly push-checks, push-build, validate, checks, build, deploy, smoke, rollback, pause, operate, in order". The test reads `JOBS`. The other C5 tests are unchanged and cover `pause` through `DISPATCHED`.
- **C14a:** "the environment values are seven times production, on validate, build, deploy, smoke, rollback, pause, operate only": `Array(7).fill('production')`; the job list `['validate', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'operate']`; the paths `jobs.<name>.environment` for those seven, in that order (`jobs.pause.environment` after `jobs.rollback.environment`). The `always()` assertion stays.
- **C14b (counts):** "ci.yml is called twice, the checkout used 8 times and the attest action twice": `{ [CI_CALL]: 2, [CHECKOUT.uses]: 8, [ATTEST_USES]: 2 }`. The set and pinning tests stay.
- **C14e (first test):** unchanged (`github.token` 7 times).
- **C14e (second test):** title ends "…the Northflank and smoke tokens only where S4, S5, R4 and U2 put them". It reads the extended `TOKEN_KEYS_AT`. A10 holds for the new path too.
- **W1 (23.6):** unchanged in its text; it reads the new `JOBS` and `DISPATCHED`.
- **D1:** through `IFS` (titles follow from the values): `pause` runs only if `PAUSE_IF`; `operate` only if the new `OPERATE_IF`.
- **D2:** through `NEEDS`: `pause needs exactly "validate", and so validate`.
- **D3:** through `SHAPES`: `pause` has only its keys, runs on ubuntu-latest in production, for at most 10 minutes. The other shapes, and the permissions tests, are unchanged.
- **D4:** unchanged; it passes (no `permissions` on `pause`, U5).
- **D5:** the per-job tests cover `pause` through `STEPPED`. The count test reads "scripts/release-validate.mjs is named exactly 7 times, all as the validation runs": `countOf(...) === 7` and `Array(7).fill(...)`.
- **D8:** unchanged: only `operate` keeps the placeholder. A comment may say that pause's steps are U2's.
- **D9:** both tests unchanged in their text. The first covers `pause` through `STEPPED`. The second's `INPUTS_AT` admits `pause`'s validation `INPUT_` paths through `STEPPED`; its nine `INPUT_AT` values are unchanged.
- **D10:** "vars. appears exactly 7 times, always as vars.RELEASE_ACTORS": 7 in both assertions.
- **D11:** unchanged in its text. It compares with the extended `SECRET_AT`.
- **D12:** unchanged; it covers `pause` through `DISPATCHED`.
- **S1:** unchanged in its text; it reads the new `JOBS`.
- **S2:** unchanged; it passes (pause has no `started`, `precheck` or `smoke` step, and operate's `if` holds no `smoke`).
- **S7:** first test: "the values that hold secrets. are exactly the 21 of S7, R7 and U4, each at its path", with `Object.keys(SECRET_AT).length === 21`. Second test: "secrets. appears exactly 21 times in the text, naming the six secrets as S7, R7 and U4 count them", with `=== 21` and the counts `{ SMOKE_MCP_TOKEN: 6, SERVICE_PUBLIC_ORIGIN: 4, NORTHFLANK_API_TOKEN: 3, NORTHFLANK_PROJECT_ID: 3, NORTHFLANK_SERVICE_ID: 3, NORTHFLANK_JOB_ID: 2 }`. Third test unchanged.
- **S11 (first test):** "scripts/northflank-deploy.mjs is named 9 times, all in the precheck, deploy, rollback, pause and summary runs": `countOf === 9`; `runs.length === 9`; every run is one of `PRECHECK_STEP.run`, `DEPLOY_STEP.run`, `ROLLBACK_STEP.run`, `PAUSE_STEP.run` or `DEPLOY_SUMMARY_STEP.run`; the precheck run ×3, the summary run ×3, and the deploy, rollback and pause runs ×1 each. The second S11 test is unchanged (3).
- **Unchanged and still passing on the new file:** C1 to C13, C14b's set and pinning tests, C14c, C14d, the first C14e test, W1's other tests, D2's `validate`, D3's other tests, D4, D6, D7, D8, D12, D13, S2, S4, S5, S6, S9, S10, the second S11 test, and R1 to R6.

**New tests**, after R6, under a heading "TASK-24.6: the pause job (U1 to U5)":
- **U1:** `job('pause').if === PAUSE_IF` and `job('pause').needs === 'validate'`; and no job but `pause` has an `if` holding `'pause'`. (Keys and limit are D3's; steps 0 and 1 are D5's; no `permissions` is D4's.)
- **U2:**
  - the step ids are `PAUSE_IDS`, and the keys per step, without `name`, are `[['uses','with'], ['env','id','run'], ['env','id','run']]`;
  - `steps.slice(2).map(withoutName)` `deepEqual`s `[PAUSE_STEP]`, with `steps.length === 3`;
  - the pause run (step 2) is a PLAIN scalar with the value `node scripts/northflank-deploy.mjs pause`;
  - the pause step has none of `NEW_STEP_FORBIDDEN`.
- **U3:** no step of `pause` has the id `started`, `precheck`, `smoke`, `summary` or `login`; no `env` key of its steps starts with `SMOKE_`, `SUMMARY_`, `DEPLOY_` or `ROLLBACK_`; and `JSON.stringify(job('pause'))` holds none of `shared/scripts/smoke-live.mjs`, `GITHUB_STEP_SUMMARY`, `github.token`, `NORTHFLANK_JOB_ID`, `NORTHFLANK_API_URL` and `tee `.
- **U4:** the paths under `jobs.pause.` whose values hold `secrets.` are exactly the four `jobs.pause.steps.2.env.<key>` for the keys of `PAUSE_STEP.env`. (The values and the counts are S7's and D11's tests; the token key is C14e's.)
- **U5:** `release.yml` never holds `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP` (and the pause step exists, so the test is not vacuous).
- **U6:** none (comments are not pinned). S12's rules still hold through C14d and C14e.

## Decisions taken in this contract

1. **A `pause` job of its own**, as the Team lead recommended. It holds three Northflank secrets and the origin, so it is kept apart from `operate`'s placeholder, which holds none, and `operate` keeps only restart and logs for the later Tasks. Placed after `rollback`, since it is the other way to roll back. Its shape is `operate`'s (no `permissions`, 10 minutes). Criterion 3 says "the operate job runs it": with this decision it is the `pause` job that does. The Team lead may want the criterion's wording to follow; this contract does not edit the backlog.
2. **No smoke step, no start-time step and no summary step.** The spec gives none for pause (4.1 "mode: pause": the pause call and the `/healthz` check; section 5: "the run passes once `/healthz` stops answering"). A paused service could not pass a smoke check anyway. The job's result and the step's log are the evidence.
3. **No service GET before the pause.** The spec makes none, and the pause is the last resort while there is no live version, so it should depend on as little as possible. C6's read checks (the image path, the deployment status) could refuse a pause exactly when the service is in an odd state, such as on the failed image after a failed image change (Milestone 2 notes). Northflank reports no paused field, so a read would not tell whether the pause is needed either. The token's role has view rights, so a read would work, but it would add nothing the decision needs.
4. **One health probe before the pause, for evidence only.** One `/healthz` request before the pause call, printed as `healthz before pause: HTTP <n>` or `no answer`. It never fails the run: a service already paused, or left unreachable by the failed Release, must still pause. It lets the Release Engineer tell "it served and then stopped" from "it never answered at all" (a wrong origin secret or an outage), in which case a passing pause proves nothing and the owner checks Northflank by hand. It costs at most 5 s before the pause. The Team lead may strike it: then C49 step 3, C51's probe paragraph, C54 line 1 and C56's probe cases go, and the reference run starts at the POST.
5. **The origin's loopback form needs an explicit test-only allowance** (`SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP=1`), where `NORTHFLANK_API_URL` accepts its loopback form unconditionally. `NORTHFLANK_API_URL` is never set in `release.yml`, but the origin is, from a secret; and for this mode an unreachable origin means "stopped", so a loopback origin there would pass a pause that never took effect. The name is mode-neutral so that `restart` (TASK-24.7) can reuse it for `/readyz`. `release.yml` never sets it (U5).
6. **The env name for the origin is `SERVICE_PUBLIC_ORIGIN`**, the secret's own name, which the Milestone notes give for "the steps that poll `/healthz` or `/readyz`", and which `restart` can reuse. The smoke step keeps its own `SMOKE_ORIGIN` (S6).
7. **The origin's form is strict**: HTTPS, a host name and an optional port, nothing else, with no trailing `/`, as C4 refuses a trailing slash on the API URL. A malformed secret fails `config` before any call, so the service is not changed; the owner corrects the secret and the Release Engineer dispatches again.
8. **"Stops answering 200" is two down answers in a row, 5 s apart** (C53), with every non-200 status, network failure or timeout counted as down. Only the number 200 counts as up.
9. **The first check comes right after the pause answer**, with no sleep, so a service already paused passes in about 5 s.
10. **From any answer the script reads only `status`.** Neither the pause answer's body nor any `/healthz` body is read, and no header is read. So no body can be printed, and a `/healthz` page that says "ok" in a 503 cannot be mistaken for up.
11. **Both new failure steps say "service may have changed"** (C54): the script cannot know whether Northflank applied the pause.
12. **Timeout 10 minutes** (U3), the same as `operate`.

## Traceability

- **Criterion 1** (pause calls the pause endpoint; a 2xx or an already-paused 409 goes on to the `/healthz` check, any other answer fails):
  - Contract: C49 (order, no other Northflank call), C50 (the pause call, its statuses, `network`), C54 (the `service-pause` lines).
  - Tests: C56's reference run (the call log, the pause `init`, one request under the API base), its pause-call cases (200 to 299 and 409 go on; 100, 3xx, 4xx and 5xx fail with the log ending at the POST; network failures).
- **Criterion 2** (it passes once the public `/healthz` stops answering 200 within 2 minutes, and fails otherwise):
  - Contract: C51 (the request, up and down), C52 (the loop, the limit by the clock), C53 (two in a row, the cadence).
  - Tests: C56's check cases 1 to 10 with the mocked origin and the injected clock: stops at once, after some checks, a single down answer not enough, never (the 2-minute failure), a single down answer at the limit, a pass at exactly the limit, the variant clock, network failures, other statuses; and the command-line cases 3 and 4 against a real loopback server.
- **Criterion 3** (the workflow runs it for `mode: pause`; no body, token, ID or origin is printed):
  - Contract: U1 to U5 (the `pause` job, decision 1), C54 (the no-value rule), C51 (only `status` read).
  - Tests: `tests/release-workflow.test.mjs`'s U1 to U5 and the amended C5, C14a, C14b, C14e, D1, D2, D3, D5, D10, D11, S7, S11; `tests/northflank-deploy.test.mjs`'s no-leak assertion over every case (markers in every body, ID, the origin and the never-read names), the recording answers, and the command-line cases.

Team lead's notes on approval: decision 3 (the /healthz probe before the pause, printed only) is kept: it makes a wrong origin secret visible in the log and changes no result. The runbook (Milestone 3) should tell the Release Engineer to read that line. Criterion 3's wording ("the operate job") is sent to the Manager for the rewording "its own job"; Blind Test Writing starts after the Manager's answer.

**Clarification by the Team lead, 2026-12-09, after Blind Test Writing:**
- A12 (C48, C50): `waitForHealthzToStop(config, deps)` reads its own `t0 = deps.now()` at its start; `pause` calls it right after printing the pause line, so that is the `t0` C50 names. No clock read comes before the pause line.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 661d353b6f9c13b2b4cc658bf75d3a79403cd157, 2026-12-09T14:51:32Z. The Engineers' worktrees start here too.

Criterion 3 reworded from 'The operate job' to 'Its own job in release.yml' (the Manager's decision 55).

Task Way: Contract First. Referee Rounds: 1 (green: northflank-deploy 1383/1383, release-workflow 185/185, root npm test 1800/1800). Joined work: TASK-24.6-referee 8db558a (tests 78dbabd, code 0f7f9a6).
<!-- SECTION:NOTES:END -->
