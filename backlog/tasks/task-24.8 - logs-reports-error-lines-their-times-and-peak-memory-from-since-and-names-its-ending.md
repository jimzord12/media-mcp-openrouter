---
id: TASK-24.8
title: >-
  logs reports error lines, their times and peak memory from since, and names
  its ending
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:17Z'
updated_date: '2026-12-09T19:02:36Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 69000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 8 of Milestone 2 (TASK-24). Spec 4.1 mode: logs and its three endings. Criterion P11 (logs), P12 for this path. Files: scripts/northflank-deploy.mjs, .github/workflows/release.yml (operate job, its timeout); tests: tests/northflank-deploy.test.mjs, tests/release-workflow.test.mjs.
Way: Contract First. Way Signals: 1 yes (the endings are read by the Release Engineer and decide a rollback); 2 no; 3 yes (watch could not run versus errors found); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 It waits 15 minutes from its own start, then reads runtime logs and memory from since to the end of the wait, walking the log pages forward without counting a line twice. Proof: node --test tests/northflank-deploy-logs.test.mjs, the recorded query windows
- [ ] #2 It prints only the count of lines at level error or above, the time of each, and peak memory in percent; never a line's text. Proof: the same test, a marker in a log line
- [ ] #3 It ends passed (no error line), errors found (one or more), or watch could not run (a logs or metrics call failed or answered unexpectedly, never errors found). Proof: the same test
- [ ] #4 Its own job in release.yml runs it for mode: logs with a timeout that fits the wait; operate is removed. Proof: tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-24.8, mode logs and release.yml's logs job), approved by the Team lead on 2026-12-09

This contract has three parts:
- Part A: the new `logs` job of `release.yml`, and the removal of `operate` (L1 to L5).
- Part B: the new script mode `logs`, extending the approved contracts of TASK-24.1 to TASK-24.7 (C1 to C66, A1 to A12, S1 to S12, R1 to R8, U1 to U6, V1 to V6). Everything in them still holds except the amendments in C67. Clause numbers continue from C66 (C67 to C78).
- Part C: the amendments to `tests/release-workflow.test.mjs`. Each clause listed there changes as written. Every clause not listed stays exactly as it is.

Notation, as in TASK-24.4 to TASK-24.7: `E(x)` is the string `${{ x }}`. "Exactly" for a step means `deepEqual` of the step without its `name` (`withoutName`). Step names and comments are what the Implementer writes. They are not pinned, but they must keep S12's rules.

Files: `scripts/northflank-deploy.mjs`, `.github/workflows/release.yml`, `tests/northflank-deploy-logs.test.mjs` (new), `tests/northflank-deploy.test.mjs` (only the changes C78 lists), `tests/release-workflow.test.mjs`. No new fixture file and no new dependency.

## Part A: `release.yml`

**L1. The jobs, and what goes.**
- The jobs, in this order: `push-checks`, `push-build`, `validate`, `checks`, `build`, `deploy`, `smoke`, `rollback`, `pause`, `restart`, `logs`. `logs` is new and last. **`operate` is removed**, with its comment and its not-built placeholder step: no job keeps a placeholder, and the text no longer holds "not built yet".
- `logs`:

| Key | Value |
|---|---|
| `name` | `Log watch` (not pinned; a string) |
| `if` | `github.event_name == 'workflow_dispatch' && inputs.mode == 'logs'` |
| `needs` | `validate` (a string) |
| `runs-on` | `ubuntu-latest` |
| `environment` | `production` |
| `timeout-minutes` | `30` (a number; L3) |
| `steps` | L2's three steps |

  It has exactly the keys `environment`, `if`, `needs`, `runs-on`, `steps`, `timeout-minutes` and an optional `name`. No `permissions`, `env`, `outputs`, `defaults`, `concurrency` or `continue-on-error`.
- Every other job is unchanged. The top-level keys, triggers, inputs (the `since` input included), default permissions and concurrency are unchanged. `mode: logs` reaches exactly one job: no `if` but `logs`'s holds `'logs'`.

**L2. The `logs` job, exactly.** The YAML below is the whole job. Spliced into the current file in place of the text from `operate`'s comment to the end of the file (with L5's header), it parses with the `yaml` package as one document with no errors: I checked this on a copy (`parseAllDocuments` gives 1 document and 0 errors; the jobs are L1's eleven, in L1's order).

```yaml
  # The Log Watch: waits 15 minutes from its own start, then reads the live service's runtime logs
  # and its memory from since, the start of the deploy run it watches, to the end of the wait. It
  # prints only the number of error lines, the time of each and the peak memory in percent, never
  # a line's text. It ends passed (exit 0), errors found (exit 2) or watch could not run (exit 1);
  # a job that ends any other way, cancelled at its limit included, is a watch that could not run.
  # No smoke checks and no summary step: the logs step writes its own lines and ending to the
  # step summary. The Northflank token and the project and service IDs reach only the logs step,
  # and since reaches it only through env. 30 minutes: about 2 for the first steps, 15 for the
  # wait, at most about 11 for the reads (at most 21 requests of at most 30 s each), 2 to spare.
  logs:
    name: Log watch
    if: github.event_name == 'workflow_dispatch' && inputs.mode == 'logs'
    needs: validate
    runs-on: ubuntu-latest
    environment: production
    timeout-minutes: 30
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

      # The script's exit status is the step's, so the job fails on errors found and on a watch
      # that could not run, and the exit code tells the two apart.
      - name: Watch the logs on Northflank
        id: logs
        env:
          NORTHFLANK_API_TOKEN: ${{ secrets.NORTHFLANK_API_TOKEN }}
          NORTHFLANK_PROJECT_ID: ${{ secrets.NORTHFLANK_PROJECT_ID }}
          NORTHFLANK_SERVICE_ID: ${{ secrets.NORTHFLANK_SERVICE_ID }}
          LOGS_SINCE: ${{ inputs.since }}
        run: node scripts/northflank-deploy.mjs logs
```

As values, for the tests:
- Step ids, in order: `LOGS_IDS = [undefined, 'validate', 'logs']`.
- Keys per step, sorted, without `name`: `['uses','with']`, `['env','id','run']`, `['env','id','run']`.
- Steps 0 and 1 are exactly D5's `D_CHECKOUT` and `VALIDATE_STEP`; the validation's `run` is a single-line PLAIN scalar.
- `LOGS_STEP` = `{ id: 'logs', env: { NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'), NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'), NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'), LOGS_SINCE: E('inputs.since') }, run: 'node scripts/northflank-deploy.mjs logs' }`. Its `run` is a single-line PLAIN scalar, with no pipe and no `tee`.
- The logs step has no `if`, `continue-on-error`, `shell`, `working-directory`, `timeout-minutes`, `uses` or `with`.
- Its env has no `NORTHFLANK_JOB_ID`, no `NORTHFLANK_API_URL` (the script's default is used), no `SERVICE_PUBLIC_ORIGIN` (the watch reads Northflank only), no `GH_TOKEN`, no `SMOKE_*`, `SUMMARY_*`, `DEPLOY_*` or `ROLLBACK_*` name. `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP` still appears nowhere in the file (U5).

What the steps do:
- **Steps 0 and 1.** D5's checkout and validation, unchanged, so P10 holds: a re-run of this job alone repeats the validation. `validate` already refuses `mode: logs` with an empty or invalid `since` (`input-since`).
- **logs.** Runs mode `logs` (Part B). `since` reaches the script only through `LOGS_SINCE` (P10: inputs reach steps only through `env:`). The step's exit status is the script's: 0 passes the job; 2 (errors found) and 1 (watch could not run) fail it. Stdout and stderr go to the log; the script itself appends its result lines and ending to the step summary (C76), through the file the runner names in `GITHUB_STEP_SUMMARY`. The runner sets that name in every step, so the YAML does not (L3 of Part C still finds no `GITHUB_STEP_SUMMARY` in the job).
- **No start-time step, no smoke, no separate summary step.** The window's start is the `since` input, which the deploy run's `Record the start time` step printed (spec section 5's Log Watch row).

**L3. Why 30 minutes.**
- About 2 for the checkout with full history and the validation.
- 15 for the wait (C70).
- At most about 11 for the reads: at most `MAX_LOG_PAGES` (20) log pages and one metrics request, each at most 30 s (C5's `REQUEST_TIMEOUT_MS`, which covers the body too), 10.5 minutes in the worst case.
- About 2 to spare. So the job limit never cuts the script short: the script always prints its ending. A cancel at the limit anyway (a runner stall) ends the job without an ending line; the Release Engineer reads it as "watch could not run" (L1's comment, C75).

**L4. Secrets, tokens and inputs.**
- `secrets.` now appears 28 times: TASK-24.7's 25, plus these three, each exactly as written:

| Path | Value |
|---|---|
| `jobs.logs.steps.2.env.NORTHFLANK_API_TOKEN` | `E('secrets.NORTHFLANK_API_TOKEN')` |
| `jobs.logs.steps.2.env.NORTHFLANK_PROJECT_ID` | `E('secrets.NORTHFLANK_PROJECT_ID')` |
| `jobs.logs.steps.2.env.NORTHFLANK_SERVICE_ID` | `E('secrets.NORTHFLANK_SERVICE_ID')` |

  The multiset of names: `SMOKE_MCP_TOKEN` ×6, `SERVICE_PUBLIC_ORIGIN` ×5, `NORTHFLANK_API_TOKEN` ×5, `NORTHFLANK_PROJECT_ID` ×5, `NORTHFLANK_SERVICE_ID` ×5, `NORTHFLANK_JOB_ID` ×2. So the Northflank secrets are still only in the deploy-script steps (`deploy`, `rollback`, `pause`, `restart`, `logs`), as P6 says.
- Token-named keys (C14e's walk): TASK-24.7's ten, plus `jobs.logs.steps.2.env.NORTHFLANK_API_TOKEN`.
- `github.token` stays at 7; `docker login` at 3.
- `inputs.`: the logs job's `if`, its validation's `INPUT_` env, and **`jobs.logs.steps.2.env.LOGS_SINCE` = `E('inputs.since')`**, the tenth entry of S8's `INPUT_AT`. `inputs.since` appears 9 times in the text: the eight validations and `LOGS_SINCE`.
- `vars.` stays at 8 (the logs job's validation replaces operate's). `scripts/release-validate.mjs` stays at 8. The pinned checkout stays at 9. `environment: production` stays at 8: on `validate`, `build`, `deploy`, `smoke`, `rollback`, `pause`, `restart`, `logs`.
- `scripts/northflank-deploy.mjs` appears 11 times, all in `run` values: the precheck run ×3, the summary run ×3, the deploy, rollback, pause, restart and logs runs ×1 each. `shared/scripts/smoke-live.mjs` stays at 3.
- No run holds an expression (C14c). Every `env` key is a step's.

**L5. Permissions and comments.**
- Permissions: the default `contents: read` only. D4's list is unchanged.
- The header's "A restart restarts the service and passes only once its rollout is complete and its public readiness check answers ready. The steps that read logs are not built yet: that job stops with an error after its first steps." becomes "A restart restarts the service and passes only once its rollout is complete and its public readiness check answers ready. A log watch waits 15 minutes, then reads the service's logs and memory from the start of the deploy run it watches, and ends passed, errors found or watch could not run." (not pinned, but the text must not hold "not built yet", D8 as amended).
- S12's rules hold for L2's comments and the header: checked, the spliced copy passes C14d, both C14e tests and D12.

## Part B: the `logs` mode of `scripts/northflank-deploy.mjs`

**C67. What this changes in the earlier contracts, and nothing else.**
- C1: add `readLogsConfig`, `readSummaryPath`, `isErrorLine` (all three pure) and `logs` to the module's functions; `logs`'s outside effects come only through `deps`. `AbortSignal.timeout` stays the one exception. No new import.
- C2: the accepted words are now `deploy`, `summary`, `smoke-precheck`, `rollback`, `pause`, `restart` and `logs`. Anything else still fails `usage`. TASK-24.1's list of later words is now empty. `realDeps` is unchanged (its `appendFile` is C20's): the mode uses `fetch`, `now`, `sleep`, `appendFile`, `out` and `err` only.
- C3: `main(argv, env, deps)` calls `logs(env, deps)` for `logs`. **For `logs` only** it resolves to `0` when the ending is passed, `2` when it is errors found, and `1` otherwise (watch could not run, `error`). For every other mode it still resolves to 0 or 1. `usage` and a throw in `main` still give 1. It never rejects.
- C5: the logs GETs (C71) follow C5's request rules (`Authorization` and `Accept` only, no body, `redirect: 'error'`, the 30 s signal, 200 only, `HTTP <n>`, `network`, the body read once with `text()` only on 200), except that the body's `data` must be an **array** (C5's "`data` is an object" rule does not apply to them). The metrics GET (C72) follows C5 unchanged.
- C9 and C17: the failure lines of the new steps take the suffixes C74 gives. `error` stays exactly `northflank-deploy: failed: error`; `usage` is unchanged.
- C12: `STEPS` gains `'logs-config'`, `'read-logs'`, `'read-metrics'` and `'logs'`, appended in that order after `'restart'`. Every earlier entry and constant is unchanged.
- `isValidTime` (the copy of `release-validate.mjs`'s rule, already in the file for mode summary) and C22's path rule (`PATH`) are reused unchanged.
- Every other mode is unchanged in behaviour.
- The header comment names the mode, its env names (`NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `LOGS_SINCE`, `NORTHFLANK_API_URL` optional, `GITHUB_STEP_SUMMARY`), its three exit codes, and says that it waits 15 minutes from its own start, reads the runtime logs page by page and the memory from `LOGS_SINCE` to the end of the wait, skips and counts lines outside that window, and prints and appends to the step summary only counts, times, the peak memory in percent and its ending, never a line's text.

**C68. New exports.**
- Constants:
  - `LOG_WATCH_MS = 900000` (the Release Log Watch Window)
  - `LOG_LINE_LIMIT = 1000` (Northflank's documented maximum `lineLimit`)
  - `MAX_LOG_PAGES = 20`
  - `MAX_WAIT_SLEEPS = 10`
  - `ERROR_LEVEL = 50`
  - `MAX_MEMORY_PERCENT = 1000`
- `readLogsConfig(env, now)` (C69), and `readSummaryPath(env)` (C76).
- `isErrorLine(log)` (C73): `true` when the line counts as an error line. Pure, never throws (any throw inside counts as `true`).
- `logs(env, deps)` (C70). It resolves to `{ ok: true, step: null, detail: null, ending: 'passed', summaryWritten }`, or `{ ok: false, step: 'logs', detail: 'errors found', ending: 'errors found', summaryWritten }`, or `{ ok: false, step, detail, ending: 'watch could not run', summaryWritten }` with `step` one of `logs-config`, `read-logs`, `read-metrics`, `error`, and `summaryWritten` a boolean (C76). `summaryWritten` never changes `ok`, `step`, `ending` or the exit code. Never rejects.

**C69. `readLogsConfig(env, now)`.** `now` is a finite number (the run's `t0`). Names in this order; each is read once; `undefined` is `''`; a value that is not a string fails; values are used as given, no trimming. The first failing name is returned as `{ ok: false, name }`.

| Key | Name | Rule |
|---|---|---|
| `token` | `NORTHFLANK_API_TOKEN` | C4's `TOKEN` |
| `projectId` | `NORTHFLANK_PROJECT_ID` | C4's `ID` |
| `serviceId` | `NORTHFLANK_SERVICE_ID` | C4's `ID` |
| `sinceMs` | `LOGS_SINCE` | `isValidTime(v)`, and its instant `isoMs(v)` is `<= now` (not in the future) |
| `apiUrl` | `NORTHFLANK_API_URL` | `''` (then `DEFAULT_API_URL`) or C4's `API_URL` |

- **`isoMs(v)`** (internal) is the instant of a value that passed `isValidTime`, in milliseconds, computed from the rule's groups, never with `Date.parse`: `Date.UTC(year, month - 1, day, hour, minute, second)` plus the fraction's first three digits, right-padded with zeros (`.5` is 500, `.123456789` is 123: truncated, not rounded), minus the offset (`+hh:mm` subtracts, `-hh:mm` adds `(hh × 60 + mm) × 60000`; `Z` is 0).
- Success is `{ ok: true, config: { token, projectId, serviceId, apiUrl, sinceMs } }`. Any throw gives `{ ok: false, name }` with the name being read.
- It reads no other env name. In particular never `NORTHFLANK_JOB_ID`, `SERVICE_PUBLIC_ORIGIN` or `SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP`. `GITHUB_STEP_SUMMARY` is read apart, by `readSummaryPath` (C76), and its absence never fails the config.

**C70. `logs(env, deps)`, in this order.**
1. It checks that each of `fetch`, `now`, `sleep`, `appendFile`, `out` and `err` is a function; if one is not, it fails `error` before reading the env and before any call (A1), and writes no summary.
2. `summaryPath = readSummaryPath(env)` (C76): a valid path or `null`. It never fails the run.
3. `t0 = readNow(deps)` (a non-finite `now` fails `error`).
4. `readLogsConfig(env, t0)`. A failure fails `logs-config (<NAME>)`, before any `sleep` or `fetch`.
5. `end = t0 + LOG_WATCH_MS`. It prints `northflank-deploy: watch window: <S> to <E>`, where `<S>` is `new Date(sinceMs).toISOString()` and `<E>` is `new Date(end).toISOString()`.
6. **The wait.** For `n` from 0: `remaining = end - readNow(deps)`; if `remaining <= 0` the wait is over; else if `n === MAX_WAIT_SLEEPS` it fails `error`; else `await deps.sleep(remaining)`. With C10's clock this is one `sleep(900000)`. A sleep that wakes early is followed by a sleep of the rest. No request is made before the wait is over.
7. **The log walk** (C71). A failure stops the run there.
8. **The memory read** (C72). A failure stops the run there.
9. **The result lines**, to `deps.out`, only once both reads succeeded: `error lines: <n>`; then, for each error line in walk order, `error line at <ts>` (the line's `ts` as received; C71 validated it); then `peak memory: <p> %`, with `<p>` = `peak.toFixed(1)`.
10. **The step summary** (C76): once the ending is known (from step 4 on: a `logs-config` failure, a read failure, or step 9's result), one append of the Markdown, before the final line. A missing path or a failed append prints C76's notice line and nothing else changes.
11. **The ending.** With `n === 0`: `northflank-deploy: logs passed` to `deps.out`, and it resolves to the passed result. With `n > 0`: the failure line `northflank-deploy: failed: logs (errors found)` to `deps.err`, and it resolves to the errors-found result.
- A failure at any step prints its one C74 line to `deps.err`, after the step summary's append (step 10), and resolves to its result. Any throw becomes `error`, with no append (the `error` line is exactly A2's, and a throw means the run's own state cannot be trusted to describe). It never rejects.
- **No other call.** The requests are the log pages of C71 and the one metrics GET of C72, all under `apiUrl`. No write to Northflank, no service read, no job read, no `/healthz` or `/readyz`, no retry. The only other outside effect is at most one `appendFile` (C76).

**C71. The log walk (step `read-logs`).** `B` is `apiUrl`, `p` and `s` the IDs. `pageStart = sinceMs`, `pages = 0`, `lines = 0`, `outside = 0`, `seen` an empty set, `errors` an empty list. Then, repeatedly:
1. `pages += 1`. One `GET B/projects/p/services/s/logs?type=runtime&startTime=<A>&endTime=<Z>&lineLimit=1000&direction=forward`, the parameters in that order, `<A>` = `encodeURIComponent(new Date(pageStart).toISOString())` and `<Z>` = `encodeURIComponent(new Date(end).toISOString())`. For example `…/logs?type=runtime&startTime=2027-01-15T07%3A00%3A00.000Z&endTime=2027-01-15T08%3A15%3A00.000Z&lineLimit=1000&direction=forward`.
2. Accepts 200 only (`HTTP <n>` otherwise; `network` for a failure or a status not an integer 100 to 599).
3. Body checks, all `read-logs (body)` when they fail: the text parses as JSON; the value is an object (not an array) whose `data` is an array of at most `LOG_LINE_LIMIT` entries; each entry is an object with `log` a string, `containerId` a string and `ts` a string that passes `isValidTime`; and the entries' `isoMs(ts)` never decrease, over the whole page (an entry outside the window included: the walk relies on the page's order). The whole page is checked before any of its lines is counted.
4. Each entry, in order: its key is `JSON.stringify([ts, containerId, log])`. If the key is in `seen`, it is skipped. Otherwise it is added to `seen`, and:
   - **outside the window**, `isoMs(ts) < sinceMs` or `isoMs(ts) > end`: `outside += 1`; it is not counted in `lines`, never passed to `isErrorLine`, and never counted as an error line;
   - **inside**: `lines += 1`, and when `isErrorLine(log)` its `ts` is appended to `errors`.
   An entry inside the window but before this page's `pageStart` (a `startTime` the API rounded down) is treated like any other inside entry: a repeat is skipped by its key, a new one counted.
5. If `data.length < LOG_LINE_LIMIT`, the walk is complete. If the page is full and its last entry is after `end`, the walk is complete too (every later line is outside the window). Otherwise (a full page): `next = isoMs(last entry's ts)`. If `next <= pageStart` it fails `read-logs (pages)` (the page cannot move forward; a full page wholly before `since` ends here). If `pages === MAX_LOG_PAGES` it fails `read-logs (pages)` (too many pages). Else `pageStart = next` and it reads the next page.
- On completion it prints `northflank-deploy: read logs: HTTP 200, pages <pages>, lines <lines>`, then `northflank-deploy: lines outside window: <outside>` (printed always, `0` included).
- **Why this walk.** Northflank documents no paging, only `startTime` and `lineLimit` with `direction=forward`. So a full page may have been cut, and the next page starts at the last line's instant. `startTime` is taken as inclusive, so lines at that instant can come again; and since the next `startTime` is that instant truncated to the millisecond, any line in that millisecond can come again. Every line before the cut instant was on the earlier page, because the page is in time order (step 3 checks it). So a repeat is only ever a line already seen, and the key skips it. An outside line goes into `seen` too, so a repeated one is counted in `outside` once.
- **Why outside lines are skipped, not refused** (the Team lead, decision 9). If Northflank rounds `startTime` or `endTime`, a strict check would end every watch "could not run". A line before `since` belongs to an earlier run and a line after `end` to a time the watch did not cover, so neither may count as an error line; the printed count keeps them visible. Out-of-order entries, malformed entries and a page that cannot move forward still end "watch could not run".
- **Why the key is `ts` + `containerId` + `log`.** Northflank gives a line no ID. These three are all it gives, and together they tell two real lines apart unless the same container printed the same text at the same instant to the nanosecond (pino puts its own `time` in every line, so such lines are the same line). Counting such a pair once can only lower the count by a copy, and never turns errors found into passed: at least one copy is counted.

**C72. The memory read (step `read-metrics`).**
- One `GET B/projects/p/services/s/metrics?queryType=range&metricTypes=memory&startTime=<S>&endTime=<Z>`, the parameters in that order, `<S>` = `encodeURIComponent(new Date(sinceMs).toISOString())`, `<Z>` as in C71. C5 unchanged: 200 only, `HTTP <n>`, `network`, `body` (C5's general rule: a JSON object whose `data` is an object).
- Then, each failing `read-metrics (body)` unless said otherwise: `data.memory` is an object; `data.memory.metricInfo` is an object whose `metricUnit` is a string; **`metricUnit !== 'pct'` fails `read-metrics (unit)`** (decided; the unit is never printed); `data.memory.values` is an array; each element is an object whose `data` is an array; each point is an object whose `value` is a number, finite, `>= 0` and `<= MAX_MEMORY_PERCENT`. A point's `ts` is not read (the script does not use it).
- No point at all (an empty `values`, or every `data` empty) fails `read-metrics (empty)`.
- On success: `peak` is the largest `value`, and it prints `northflank-deploy: read memory: HTTP 200, points <k>`, `<k>` the number of points.

**C73. `isErrorLine(log)`: how a line is parsed.**
1. A prefix matching `/^(?:\d{4}-\d{2}-\d{2}T\S+ )?(?:stdout|stderr) [FP] /` is removed once (the container runtime's form: an optional time, the stream, the full or partial tag). Otherwise the line is taken whole (bare JSON).
2. The rest is parsed with `JSON.parse` (surrounding whitespace and a trailing newline are allowed by JSON). A parse failure, or a value that is not a non-array object, counts as an error line.
3. `level`:
   - a number: an error line when `Number.isFinite(level) && level >= ERROR_LEVEL` (pino's `error` is 50, `fatal` 60); a number below 50 is not. A non-finite number cannot come from JSON.
   - a string: `'error'` and `'fatal'` are error lines; `'trace'`, `'debug'`, `'info'` and `'warn'` are not; any other string (`'ERROR'` and `''` included) counts as an error line.
   - missing, `null`, a boolean, an object or an array: an error line (decided: a line not parseable for `level`).
- So an empty `log`, a line of plain text (a Node warning on stderr), a partial (`P`) line and a non-pino JSON line all count. The service's own logger (`shared/src/logger.ts`) writes numeric levels, one JSON object per line.

**C74. Output.** Every line starts `northflank-deploy: `. C9, C17 and A2 still hold.
- To `deps.out`, in this order: `watch window: <S> to <E>`; `read logs: HTTP 200, pages <n>, lines <m>`; `lines outside window: <k>`; `read memory: HTTP 200, points <k>`; `error lines: <n>`; `error line at <ts>` per error line; `peak memory: <p> %`; and, when passed, `logs passed`.
- At most one notice to `deps.err`, just before the final line, when the step summary was not written (C76): `northflank-deploy: step summary not written: GITHUB_STEP_SUMMARY` or `northflank-deploy: step summary not written: append`. It is not a failure line, changes no ending and no exit code.
- Failure lines, one to `deps.err`, nothing after it:

| Step | Details | Suffix | Ending |
|---|---|---|---|
| `logs-config` | the env name | `; watch could not run` | watch could not run |
| `read-logs` | `HTTP <n>`, `network`, `body`, `pages` | `; watch could not run` | watch could not run |
| `read-metrics` | `HTTP <n>`, `network`, `body`, `unit`, `empty` | `; watch could not run` | watch could not run |
| `logs` | `errors found` | none | errors found |
| `error` | none | none: exactly `northflank-deploy: failed: error` | watch could not run |

  For example `northflank-deploy: failed: read-logs (HTTP 500); watch could not run`, `northflank-deploy: failed: read-metrics (unit); watch could not run` and `northflank-deploy: failed: logs (errors found)`.
- **A failed call is never errors found.** Any read failure ends watch could not run, even after error lines were counted; and the result lines (`error lines`, `error line at`, `peak memory`) are printed only when both reads succeeded, so a run that could not finish never shows a count.
- **The no-value rule** now also covers the logs and metrics answers, and holds for the step summary's text exactly as for the lines. Never printed or written: a line's `log` text or any part of it, a `containerId`, an outside line's `ts`, any answer's body or header, the metric unit, a point's `ts`, a value that failed its check, a thrown message, any URL, the API base, the token, the project or service ID, the step summary's path, and `LOGS_SINCE` as given (only its normalised UTC form `<S>`). Only fixed words, env names, HTTP codes, counts, ISO times that passed `isValidTime` (or were made by `toISOString`) and the peak with one decimal are printed or written.

**C75. Exit codes and how the Release Engineer reads them.**
- `0`: passed. `2`: errors found (a failure of the Release: rollback). `1`: watch could not run (goes to the Manager), and also `usage`, `error` and an uncaught failure.
- Only exit `2` means errors found, and only the `logs` ending produces it. Every unexpected path (a crash, Node's own exit 1, a cancelled job, a missing script) lands on "could not run", the side that does not roll back a service with no evidence against it (spec 4.1: "No rollback: nothing shows the service is at fault").

- The step summary (C76) never changes the exit code: a missing path or a failed append leaves 0, 2 and 1 as they were.

**C76. The step summary** (the Team lead, decision 14: spec 4.1's "each named in its summary").
- **`readSummaryPath(env)`** (exported) reads `GITHUB_STEP_SUMMARY` once, with C22's path rule: a string of 1 to 4096 characters, none in 0x00 to 0x1f or equal to 0x7f (`PATH`), used as given. It returns the path, or `null` when the name is unset, `''`, not a string, fails the rule, or reading it throws. It never fails the run.
- **When.** Exactly one `deps.appendFile(summaryPath, text)` call per run that reaches C70 step 4: after every `out` line and before the final line (the `logs passed` line, or the one failure line). None when `deps` fails C70 step 1, and none on the `error` path (A2's line stays the run's last and only failure line). It is awaited; it is never retried.
- **The Markdown.** `text` is the lines below that apply, joined with `\n`, ending with `\n`. Each holds exactly the value of the `out` line it mirrors, and is present exactly when that `out` line was printed; the ending line is always present.

```
## Log watch

- Window: `<S>` to `<E>`
- Log pages read: <pages>, lines: <lines>
- Lines outside window: <outside>
- Memory points read: <k>
- Error lines: <n>
- Error line at: `<ts>`            (one per error line, in walk order)
- Peak memory: <p> %
- Ending: <ending>
```

  `<ending>` is `passed`, `errors found`, or `watch could not run (<step>: <detail>)` with C74's step and detail (for example `watch could not run (read-logs: HTTP 500)`, `watch could not run (logs-config: LOGS_SINCE)`).
- **When the summary cannot be written.** If `summaryPath` is `null`, no `appendFile` is called and `deps.err` gets `northflank-deploy: step summary not written: GITHUB_STEP_SUMMARY`. If `appendFile` rejects or throws (synchronously or not), `deps.err` gets `northflank-deploy: step summary not written: append`. In both, the notice comes just before the final line, and **nothing else changes**: the ending, the final line, the result's `ok`, `step`, `detail` and `ending`, and `main`'s exit code (0, 2 or 1) are those the run would have had with the summary written. The result's `summaryWritten` is `false`; it is `true` only after an `appendFile` that resolved. So "errors found" stays exit 2 with its `failed: logs (errors found)` line whatever happens to the summary, and a passed run with no summary still exits 0: its log holds the same lines.
- **The no-value rule** of C74 holds for `text`: only the values above; never the path, a line's text, a `containerId`, a body, the token or an ID.

**C77. How the tests drive it.** The tests go in a new file, `tests/northflank-deploy-logs.test.mjs`, which imports from `../scripts/northflank-deploy.mjs` and defines its own small harness (it imports nothing from the other test files). One test per case; small tables only where a case is a list of inputs with one expected result.

**Reference env.** `NORTHFLANK_API_TOKEN=zzmark-token-1`, `NORTHFLANK_PROJECT_ID=zzmark-project-2`, `NORTHFLANK_SERVICE_ID=zzmark-service-3`, `NORTHFLANK_API_URL=https://zzmark-origin-6.example/v1`, `LOGS_SINCE=2027-01-15T07:00:00Z`. Never read, set to markers: `NORTHFLANK_JOB_ID=zzmark-job-4`, `SERVICE_PUBLIC_ORIGIN=https://zzmark-public-54.example`, `DEPLOY_IMAGE=ghcr.io/zzmark-owner-5/media-mcp`, `GH_TOKEN=zzmark-gh-49`, `SMOKE_MCP_TOKEN=zzmark-smoke-21`, `SUMMARY_MODE=zzmark-summary-30`, and `GITHUB_STEP_SUMMARY=/tmp/zzmark-summary-79.md` (read, but its value is a marker that must never be printed or written). The env is a recording `Proxy`; the keys read are a subset of the five reference names and `GITHUB_STEP_SUMMARY`.

**The `appendFile` mock.** Records `(path, text)` in the shared ordered log and resolves; variants reject, throw synchronously, or resolve to a value (ignored).

**No-leak assertion.** In every case, no `out` or `err` line, appended `text`, result or exit code matches `/zzmark/i`. The appended path, which holds a marker, is checked by equality only.

**The clock.** C10's: `now()` starts at `1800000000000` (`2027-01-15T08:00:00.000Z`); `sleep(ms)` records `ms` and advances `now` by `ms`. So `<S>` is `2027-01-15T07:00:00.000Z` and `<E>` `2027-01-15T08:15:00.000Z`.

**The mock `fetch`.** Records `{ method, url, init }` in one ordered log shared with `out`, `err` and `sleep`; answers by URL, the log pages in sequence; can reject or throw. Answers are recording `Proxy`s carrying marker `text`, `json`, `body` and `headers`: for 200 answers the reads (ignoring `status` and `then`) are at most `text`; for others, none.

**Reference answers.**
- `line(ts, json, containerId = 'zzmark-container-73')` is `{ ts, containerId, log: JSON.stringify(json) }`; every `json` carries `msg: 'zzmark-line-71 <n>'`.
- Logs page: `{ data: [ ... ] }` (with an extra marker field `note: 'zzmark-logs-74'`).
- Metrics: `{ data: { memory: { metricInfo: { metricUnit: 'pct' }, values: [ { data: [ { value: 12.5, ts: 'zzmark-ts-75' }, { value: 37.4, ts: 1 } ] }, { data: [ { value: 20, ts: 2 } ] } ] } } }`.

**Reference run, passed (criteria 1 to 3).** One page of three lines, all at `07:10:00Z` to `07:12:00Z`: a bare `{level:30}`, a `stdout F ` + `{level:40}`, and a bare `{level:'info'}`.
- Resolves to the passed result; `main(['logs'], …)` resolves to 0.
- Log, in order: the `watch window` line; `sleep(900000)`; the logs GET (exact URL as C71's example); the `read logs` and `lines outside window` lines; the metrics GET (`…/metrics?queryType=range&metricTypes=memory&startTime=2027-01-15T07%3A00%3A00.000Z&endTime=2027-01-15T08%3A15%3A00.000Z`); the `read memory`, `error lines` and `peak memory` lines; the `appendFile`; `logs passed`.
- `out`, exactly: `watch window: 2027-01-15T07:00:00.000Z to 2027-01-15T08:15:00.000Z`, `read logs: HTTP 200, pages 1, lines 3`, `lines outside window: 0`, `read memory: HTTP 200, points 3`, `error lines: 0`, `peak memory: 37.4 %`, `logs passed`. Nothing to `err`. `summaryWritten` is `true`.
- The one `appendFile` has the path `/tmp/zzmark-summary-79.md` and exactly the text `## Log watch\n\n- Window: \`2027-01-15T07:00:00.000Z\` to \`2027-01-15T08:15:00.000Z\`\n- Log pages read: 1, lines: 3\n- Lines outside window: 0\n- Memory points read: 3\n- Error lines: 0\n- Peak memory: 37.4 %\n- Ending: passed\n`.
- Each `init`: `method: 'GET'`, exactly the headers `{ Authorization: 'Bearer zzmark-token-1', Accept: 'application/json' }`, `redirect: 'error'`, a signal (30000 when `AbortSignal.timeout` is wrapped), no `body`.

**Reference run, errors found (criteria 2 and 3).** As above, plus `{level:50, msg:'zzmark-line-72 …'}` at `2027-01-15T07:30:00.123456789Z` and `stderr F {"level":"fatal",…}` at `2027-01-15T07:31:00Z`. `out` holds `error lines: 2`, `error line at 2027-01-15T07:30:00.123456789Z`, `error line at 2027-01-15T07:31:00Z`, `peak memory: 37.4 %`, and no `logs passed`; `err` is exactly `northflank-deploy: failed: logs (errors found)`; `main` resolves to **2**. Neither marker of the lines appears. The appended text has `- Error lines: 2`, ``- Error line at: `2027-01-15T07:30:00.123456789Z` ``, ``- Error line at: `2027-01-15T07:31:00Z` ``, `- Peak memory: 37.4 %` and ends `- Ending: errors found\n`, and comes before the failure line in the log.

**The step summary (C76).**
1. **Errors found survives a missing summary:** the errors-found reference with `GITHUB_STEP_SUMMARY` unset, `''`, `'a\nb'` and `'x'.repeat(4097)`: no `appendFile`; `err` is exactly `northflank-deploy: step summary not written: GITHUB_STEP_SUMMARY` then `northflank-deploy: failed: logs (errors found)`; the result's `ending` is `errors found`, `summaryWritten` `false`; `main` resolves to 2.
2. **Errors found survives a failed append:** the same with an `appendFile` that rejects (marker message), and one that throws synchronously: `err` is `…step summary not written: append` then `…failed: logs (errors found)`; `main` 2.
3. **Passed with no summary** stays passed: the passed reference with `GITHUB_STEP_SUMMARY` unset: `out` unchanged and ending `logs passed`, `err` exactly the notice; `main` 0.
4. **Could not run is written too:** a logs GET answering 500: the text is the `## Log watch` heading, the window line and `- Ending: watch could not run (read-logs: HTTP 500)`; then `err`'s failure line; `main` 1. A metrics `unit` failure: the text holds the heading, the window, `- Log pages read: 1, lines: 1` and `- Lines outside window: 0` lines, no memory, error or peak line, and ends `- Ending: watch could not run (read-metrics: unit)`.
5. **A config failure is written:** `LOGS_SINCE` in the future: the text is the heading and `- Ending: watch could not run (logs-config: LOGS_SINCE)` (no window line); no `sleep`, no `fetch`.
6. **No append on `error`:** a non-finite `now` at `t0` and a never-advancing clock: `failed: error` alone, no `appendFile`.
7. **A failed append is never retried:** at most one `appendFile` call in every case of this file.

**The window (criterion 1).**
1. `LOGS_SINCE=2027-01-15T08:00:00+01:00` gives `<S>` `2027-01-15T07:00:00.000Z` and the same URLs as the reference.
2. `LOGS_SINCE=2027-01-15T07:00:00.123456789Z` gives `startTime=2027-01-15T07%3A00%3A00.123Z`.
3. `LOGS_SINCE` equal to `t0` (`2027-01-15T08:00:00Z`) is accepted.
4. A sleep that advances the clock by `ms - 1000`: `sleep` is called `[900000, 1000]`, and the reads come after the second.
5. A sleep that never advances the clock: 10 sleeps, then `failed: error`, no `fetch`, `main` 1.
6. `now` not finite at `t0` or in the wait: `failed: error`.

**The walk (criterion 1).**
1. **Two pages with a repeat:** page 1 holds 1000 lines, its last three at `2027-01-15T07:40:00.5Z` (one of them `level:50`). Page 2's request has `startTime=2027-01-15T07%3A40%3A00.500Z`; it holds those three again plus two new lines. `read logs: HTTP 200, pages 2, lines 1002`, `error lines: 1`.
2. **Repeats in the same millisecond:** page 1 (full, 1000 lines) ends at `…07:40:00.5004Z`; page 2 starts at `.500Z` and repeats a line at `.5001Z` from page 1: counted once.
3. **A page that cannot move forward:** a full page whose 1000 lines are all at the `since` instant fails `read-logs (pages); watch could not run`, the log ending at that GET, no metrics GET, no result lines; `main` 1.
4. **Too many pages:** 20 full pages, each moving forward one second, fail `read-logs (pages)` after the 20th GET (no 21st). 19 full pages then a 20th of 5 lines passes with `pages 20`.
5. **An empty page** passes with `pages 1, lines 0`, `lines outside window: 0`, `error lines: 0`.
6. **Two identical lines from different containers** are both counted.
7. **Lines outside the window are skipped and counted** (decision 9): one page holding, in order, a `level:50` line at `2027-01-15T06:59:59.999Z` (1 ms before `since`), a `level:30` line at `07:10:00Z`, and a `level:60` line at `2027-01-15T08:15:00.001Z` (1 ms after `end`). Passes: `read logs: HTTP 200, pages 1, lines 1`, `lines outside window: 2`, `error lines: 0`, `logs passed`, `main` 0; neither outside `ts` is printed or written. Lines at exactly `since` and exactly `end` are inside (a `level:50` line at each gives `error lines: 2`).
8. **A repeated outside line is counted once:** a full page 1 whose last three lines are inside at `07:40:00.5Z`, page 2 repeating them and adding one line after `end`: `lines outside window: 1`.
9. **A full page ending after `end` completes the walk:** 1000 lines, the last 10 after `end`: `pages 1`, `lines outside window: 10`, no second GET.
10. **A full page wholly before `since`** (1000 lines at `06:00:00Z`) cannot move forward: `read-logs (pages); watch could not run`.

**Read failures (criterion 3), each ending watch could not run, `main` 1, no result lines, the log ending at the failing GET:**
- Logs GET: 401, 404, 500 (marker body) give `read-logs (HTTP <n>)`; a rejecting `fetch`, a synchronous throw, a status `'200'` or `600` give `read-logs (network)`.
- `read-logs (body)`: not JSON; `[]`; `{data:{}}`; `{data:null}`; 1001 entries; an entry that is not an object; `log`, `ts` or `containerId` missing or not a string; `ts` `'2027-02-30T00:00:00Z'` or `'zzmark-ts-76'`; two entries inside the window out of order; an entry before `since` that follows an inside entry (out of order over the page). The case whose page holds an error line before the bad entry also ends watch could not run, never errors found.
- Metrics GET (after a page with one `level:50` line): 500 gives `read-metrics (HTTP 500)`; a rejection gives `read-metrics (network)`; `{data:[]}`, a missing `memory`, `metricInfo` or `metricUnit`, `values` not an array, an element without a `data` array, a `value` of `'37.4'`, `-1`, `1000.5` or `null` give `read-metrics (body)`; `metricUnit` `'bytes'` or `'zzmark-unit-77'` gives `read-metrics (unit)`; `values: []` or every `data` empty gives `read-metrics (empty)`. In each, `err` is the one failure line and `out` has no `error lines` line.

**`isErrorLine` (criterion 2),** one table test each for true and false:
- false: `'{"level":30}'`, `'{"level":49.9}'`, `'stdout F {"level":30}'`, `'2027-01-15T07:00:00.1Z stdout F {"level":40}\n'`, `'{"level":"info"}'`, `'{"level":"warn"}'`, `' {"level":10} '`.
- true: `'{"level":50}'`, `'{"level":60}'`, `'stderr F {"level":"error"}'`, `'{"level":"fatal"}'`, `'{"level":"ERROR"}'`, `'{"level":"30"}'`, `'{}'`, `'{"level":null}'`, `'[{"level":30}]'`, `'30'`, `''`, `'plain text zzmark-line-78'`, `'stdout P {"level":30,"msg":"cut'`, `'stdout X {"level":30}'` (unknown tag: the whole line is not JSON).

**Config.** Each of the five names missing (except `NORTHFLANK_API_URL`, whose absence means the default URL) and each refused value fails `logs-config (<NAME>); watch could not run` with no `sleep` and no `fetch`: `LOGS_SINCE` `''`, `'2027-01-15'`, `'2027-01-15 07:00:00Z'`, `'2027-01-15T07:00:00'`, `'2027-02-29T00:00:00Z'`, `' 2027-01-15T07:00:00Z'`, and `'2027-01-15T08:00:01Z'` (one second in the future). The first failing name wins (a bad token with a bad since gives `NORTHFLANK_API_TOKEN`). `NORTHFLANK_API_URL` unset: every URL starts `https://api.northflank.com/v1/projects/`. `readLogsConfig` exported: success returns `sinceMs` `1799996400000` for the reference. `readSummaryPath` returns the reference path, and `null` for unset, `''`, `42`, `'a\u0000b'`, `'a\u007fb'` and 4097 characters (4096 accepted).

**Deps.** Each of `fetch`, `now`, `sleep`, `appendFile`, `out` and `err` missing or not a function: `failed: error`, no env key read, no call (nothing printed when `err` is the one missing, as A11). A `deps` with only those six passes the reference.

**main.** `main(['logs'], …)` resolves 0, 2 and 1 on the passed, errors-found and could-not-run references; `main(['logs', 'x'], …)` fails `usage` (1); `main(['operate'], …)` fails `usage`.

**Command line,** spawned with a built-from-scratch env (the 15-minute wait keeps a full run out of the command-line tests; `main`'s exit codes are pinned in process):
1. Only `PATH`, mode `logs`: exit 1, stderr exactly `northflank-deploy: step summary not written: GITHUB_STEP_SUMMARY\nnorthflank-deploy: failed: logs-config (NORTHFLANK_API_TOKEN); watch could not run\n`, stdout empty.
2. The reference token, IDs and API URL with `LOGS_SINCE=2999-01-01T00:00:00Z` and `GITHUB_STEP_SUMMARY` a file in a temporary directory the test makes: exit 1, stderr exactly `northflank-deploy: failed: logs-config (LOGS_SINCE); watch could not run\n`, stdout empty, at once (no wait); the file then holds exactly `## Log watch\n\n- Ending: watch could not run (logs-config: LOGS_SINCE)\n`. The test removes its directory.

**C78. What changes in `tests/northflank-deploy.test.mjs`.** I have not read that file (Contract First). The Tester finds these by searching it for `STEPS` and `'logs'`, and changes nothing else in it.
1. **The `STEPS` test** (C12): its expected list gains `'logs-config'`, `'read-logs'`, `'read-metrics'`, `'logs'`, appended in that order after `'restart'`.
2. **Every case that expects `logs` to fail `usage`** (TASK-24.1's later words, C56's and C66's "main" cases): `logs` is now accepted, so each such case takes the word `operate` instead (a word that was never a mode). A test that listed the later words still to come now expects none. No new `logs` test goes in that file.
3. Nothing else: no other mode's behaviour, line or constant changes.

## Part C: the amendments to `tests/release-workflow.test.mjs`

The Tester changes exactly these, and adds L1 to L4's tests after V4. An amended test whose title carries a Task tag takes `(24.8)` where it says so below; each amended constant or test may carry a one-line comment naming TASK-24.8 and its L clause. The file's opening comment gains: "TASK-24.8's Task Contract amends C5, C14a, C14e, D1, D2, D3, D8, D9, S2, S7 and S11, removes V5, and, through their constants only, W1, D5, D10, D11, D12 and S1, and adds clauses L1 to L4: a logs job of its own runs the log watch; operate and its placeholder are removed."

**How I checked it.** In a scratch copy of the repository (the three workflows, this test file, `tests/support/`, `node_modules` linked), with L2's job spliced in place of `operate` and L5's header: today's test file fails exactly these 24 tests and passes the other 176: C5 (the jobs; no push job needs a dispatched job), C14a, C14e (second), W1 (23.6), D1 (operate), D2 (operate), D3 (operate), D5 (operate ×2; no step but the second has the id validate), D8 (both), D9 (both), D10, D11, D12, S1, S2, S7 (first and second), S11 (first), V5. Each is amended below, directly or through a constant. The amended copy written exactly as below passes **208 of 208** on the spliced copy and fails 32 on today's `release.yml`. The approval's changes alter only one comment of L2's job (it now says the logs step writes to the step summary); no value, key or count moves, so these counts stand.

**Constants.**
- `OPERATE_IF` is removed. New, in its place: `LOGS_IF = `${DI} && inputs.mode == 'logs'``.
- `JOBS = ['push-checks', 'push-build', 'validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'restart', 'logs']`.
- `DISPATCHED = ['validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'restart', 'logs']`. `STEPPED` stays derived, so `operate` leaves and `logs` joins D5's per-job tests, D9, D10 and `INPUTS_AT`.
- `NOT_BUILT` is removed (no test reads it any more).
- New, after `RESTART_IDS`: `LOGS_STEP` (L2) and `LOGS_IDS = [undefined, 'validate', 'logs']`.
- `SECRET_AT` gains L4's three paths and values, after the restart step's four (28 entries).
- `INPUT_AT` gains `'jobs.logs.steps.2.env.LOGS_SINCE': E('inputs.since')`, last (10 entries).
- `TOKEN_KEYS_AT` gains `'jobs.logs.steps.2.env.NORTHFLANK_API_TOKEN'`, last (11 entries).
- `IFS`: `operate` is removed; `logs: LOGS_IF` is added after `restart`.
- `NEEDS`: `operate` is removed; `logs: 'validate'` is added after `restart`.
- `SHAPES`: `operate` is removed; `logs: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 30 }` is added after `restart`.
- Unchanged: `RESTART_IF`, `PAUSE_IF`, `STEP_KEYS`, `SMOKE_JOBS`, `SMOKED_JOBS`, `NEW_STEP_FORBIDDEN`, `PAUSE_STEP`, `RESTART_STEP`, `runLines` (still used by C9 and C10).

**Clauses.**
- **C5:** title "the jobs are exactly push-checks, push-build, validate, checks, build, deploy, smoke, rollback, pause, restart, logs, in order"; reads `JOBS`. The other C5 tests are unchanged and cover `logs` through `DISPATCHED`.
- **C14a:** "C14a (24.8): the environment values are eight times production, on validate, build, deploy, smoke, rollback, pause, restart, logs only": `Array(8).fill('production')`; the job list ends `'restart', 'logs'`; the paths end `'jobs.restart.environment', 'jobs.logs.environment'`. The `always()` assertion stays.
- **C14b:** unchanged and passing (the checkout still 9 times).
- **C14e (second test):** "C14e (24.8): no other token is used (no GITHUB_TOKEN, github-token input or runtime token); the Northflank and smoke tokens only where S4, S5, R4, U2, V2 and L2 put them"; reads the extended `TOKEN_KEYS_AT`. The first C14e test is unchanged (7).
- **W1 (23.6):** unchanged in its text; reads the new `JOBS` and `DISPATCHED`.
- **D1, D2, D3:** through `IFS`, `NEEDS` and `SHAPES` (titles follow from the values): `logs runs only if LOGS_IF`; `logs needs exactly "validate", and so validate`; `logs has only its keys, runs on ubuntu-latest in production, for at most 30 minutes (a number)`. No operate tests remain.
- **D4:** unchanged; passes.
- **D5:** the per-job tests cover `logs` through `STEPPED`. The count test is unchanged (8).
- **D8:** its two tests are replaced by one: "D8 (24.8): no job keeps the not-built placeholder, and no job is named operate": `job('logs')` is called first (not vacuous before this Task); `W.jobs` has no own key `operate`; no step of any job has the id `not-built`; the text does not include `not built yet`.
- **D9 (first test):** unchanged in its text; covers `logs` through `STEPPED`.
- **D9 (second test):** title "D9 (24.8): inputs. is read only in a job's if, in the INPUT_ env of each validation step, and in the ten env values of S8, R7 and L4"; body unchanged, it reads the extended `INPUT_AT`.
- **D10:** unchanged in its text (8); covers `logs` through `STEPPED`.
- **D11:** unchanged in its text; compares with the extended `SECRET_AT`.
- **D12:** unchanged; covers `logs` through `DISPATCHED`.
- **S1:** unchanged in its text; reads the new `JOBS`.
- **S2:** "S2 (24.8): logs does not run for smoke, and only deploy, smoke and rollback have started, precheck or smoke steps": its first assertion reads `job('logs').if` in place of `job('operate').if`; the rest is unchanged.
- **S7:** first test "S7: the values that hold secrets. are exactly the 28 of S7, R7, U4, V4 and L4, each at its path", with `Object.keys(SECRET_AT).length === 28`. Second test "S7: secrets. appears exactly 28 times in the text, naming the six secrets as S7, R7, U4, V4 and L4 count them", with `=== 28` and `{ SMOKE_MCP_TOKEN: 6, SERVICE_PUBLIC_ORIGIN: 5, NORTHFLANK_API_TOKEN: 5, NORTHFLANK_PROJECT_ID: 5, NORTHFLANK_SERVICE_ID: 5, NORTHFLANK_JOB_ID: 2 }`. Third test unchanged.
- **S11 (first test):** "S11: scripts/northflank-deploy.mjs is named 11 times, all in the precheck, deploy, rollback, pause, restart, logs and summary runs": `countOf === 11`; `runs.length === 11`; every run is one of `PRECHECK_STEP.run`, `DEPLOY_STEP.run`, `ROLLBACK_STEP.run`, `PAUSE_STEP.run`, `RESTART_STEP.run`, `LOGS_STEP.run`, `DEPLOY_SUMMARY_STEP.run`; the existing per-run counts stay, and the logs run ×1 is added. The second S11 test is unchanged (3).
- **U1 to U5, V1 to V4:** unchanged and passing.
- **V5:** removed, with a one-line comment in its place saying operate is gone and L1 holds its check for logs.

**New tests**, after that comment, under a heading "TASK-24.8: the logs job (L1 to L4)":
- **L1:** `job('logs').if === LOGS_IF` and `job('logs').needs === 'validate'`; and no job but `logs` has an `if` holding `'logs'` (with `job('logs')` called first).
- **L2:** the step ids are `LOGS_IDS` and the keys per step, without `name`, are `[['uses','with'], ['env','id','run'], ['env','id','run']]`; `steps.slice(2).map(withoutName)` `deepEqual`s `[LOGS_STEP]` with `steps.length === 3`; step 2's run node is PLAIN with the value `node scripts/northflank-deploy.mjs logs`; the logs step has none of `NEW_STEP_FORBIDDEN`.
- **L3:** no step of `logs` has the id `started`, `precheck`, `smoke`, `summary` or `login`; no env key of its steps starts with `SMOKE_`, `SUMMARY_`, `DEPLOY_` or `ROLLBACK_`; `JSON.stringify(job('logs'))` holds `northflank-deploy.mjs logs` and none of `shared/scripts/smoke-live.mjs`, `GITHUB_STEP_SUMMARY`, `github.token`, `NORTHFLANK_JOB_ID`, `NORTHFLANK_API_URL`, `SERVICE_PUBLIC_ORIGIN` and `tee `.
- **L4:** the paths under `jobs.logs.` whose values hold `secrets.` are exactly `jobs.logs.steps.2.env.NORTHFLANK_API_TOKEN`, `…NORTHFLANK_PROJECT_ID`, `…NORTHFLANK_SERVICE_ID`. And `stringsHolding(job('logs'), 'inputs.')` is exactly `{ if: LOGS_IF, 'steps.1.env.<K>': <value> for each INPUT_ key of VALIDATE_STEP.env, 'steps.2.env.LOGS_SINCE': E('inputs.since') }`, and `countOf(text, 'inputs.since') === 9`.
- (The limit is D3's; steps 0 and 1 are D5's; no `permissions` is D4's; the secret values and counts are S7's and D11's; `INPUT_AT` is D9's; the token key is C14e's.)

The amended copy was a scratch file and is removed; it is reproduced exactly by the clauses above (its diff against today's file was 387 lines).

## Decisions taken in this contract

1. **A `logs` job of its own, named `logs`, and `operate` removed** with its placeholder (brief, the Manager's decision 55). D8 then pins no job, so it becomes one test that no placeholder and no `operate` job remain, rather than an empty loop that would pass vacuously. V5, which pinned `operate`'s `if`, is removed and its check moves to L1.
2. **Exit codes: 0 passed, 2 errors found, 1 everything else.** Errors found gets the one code nothing else in the script, in Node or in the shell produces, so only a counted error line can lead to a rollback, and every unexpected ending (usage, crash, cancel) falls on "could not run", which goes to the Manager without a rollback.
3. **30 minutes** (L3): the worst case of the wait and the capped reads fits, so the script always prints its ending.
4. **`LOGS_SINCE`** names the env (the mode's own prefix, like `SMOKE_*` and `SUMMARY_*`); it is the tenth `INPUT_AT` entry, so P10 holds. `since` must pass the ISO rule and not be in the future by the injected clock. **No limit on its age**: the Smoke Proof Walk includes the owner's steps and can take long; the page cap bounds the read instead.
5. **The window is `[since, t0 + 15 min]`**, the end fixed at the start and printed before the wait (`watch window` line), so the owner's manual watch (O6) can use the same window. A sleep that wakes early is followed by the rest; 10 sleeps without reaching the end is `error`.
6. **Times in queries are `toISOString()` UTC with milliseconds**, from `isoMs`, computed from the rule's groups rather than `Date.parse`, so a nine-digit fraction and an offset are handled the same everywhere. A page's next `startTime` is the last line's instant truncated to the millisecond: more overlap, never a gap; the key removes the overlap.
7. **The line key is `ts` + `containerId` + `log`** (C71, with why). A global `seen` set: at most 20,000 lines.
8. **`LOG_LINE_LIMIT = 1000`** (the documented maximum) and **`MAX_LOG_PAGES = 20`** (20,000 lines: more than a few hours of the service's logs; more is not a listing to trust, as `MAX_RUN_PAGES`).
9. **Lines outside the window are skipped and counted; the rest of the page checks stay strict** (the alternative, taken by the Team lead). A line before `since` or after the window's end is not counted as a line or an error line, and is counted once in `lines outside window: <n>` (out and summary). A malformed entry, entries out of time order and a page that cannot move forward still end "watch could not run": the forward walk is only sound when pages are in order. So an API that rounds `startTime` or `endTime` no longer ends every watch "could not run".
10. **Line forms accepted** (C73): bare JSON and the container runtime's `stdout|stderr F|P ` prefix, with an optional leading time. Accepting more true forms lowers false "errors found" (a rollback) without hiding a real error, since `level` still decides. `level` ≥ 50 or `error`/`fatal`; anything not readable for `level` counts (decided), an empty line included.
11. **Memory:** unit not `pct` is `unit` (decided); `value` must be a number from 0 to 1000 (a numeric string is `body`: the stricter reading; P9 shows the live type); no point is `empty`. Peak printed with one decimal. Point times are not read.
12. **Results only when both reads succeed,** and any read failure is watch could not run even after error lines were counted (criterion 3: never errors found). The logs are read first, then memory, as the brief says.
13. **Failure lines:** new steps `logs-config`, `read-logs`, `read-metrics`, `logs`; the three read/config steps carry `; watch could not run`, so the ending is named on the line; errors found is `failed: logs (errors found)`. `error` stays exactly `failed: error` (A2), named "could not run" by its exit code 1.
14. **The step summary is written by the script** (the alternative, taken by the Team lead: spec 4.1's "each named in its summary"). One `deps.appendFile` to `GITHUB_STEP_SUMMARY` (C22's path rule), mirroring the out lines and always naming the ending, before the final line (C76). The runner sets the name, so the YAML is unchanged apart from a comment, and L3 still finds no `GITHUB_STEP_SUMMARY` in the job. **A missing or invalid path or a failed append never changes the ending or the exit code**: it adds one notice line to stderr before the final line and sets `summaryWritten: false`. So errors found stays exit 2 and `failed: logs (errors found)`; the step's log still holds every line. No append on the `error` path, where A2's single line stays.
15. **Command-line tests stop at config,** because a full run waits 15 real minutes; `main`'s three exit codes are pinned in process. The second command-line case writes a real step-summary file in a temporary directory.

## Traceability

- **Criterion 1** (waits 15 minutes from its own start, reads runtime logs and memory from since to the end of the wait, walking pages forward without counting a line twice):
  - Contract: C69 (`since`), C70 steps 3 to 6 (the wait, the window), C71 (the walk, the key, the caps, lines outside the window), C72 (memory over the same window).
  - Tests: `tests/northflank-deploy-logs.test.mjs` (C77): the reference runs' recorded query URLs and `sleep` calls, the window cases 1 to 6, the walk cases 1 to 10.
- **Criterion 2** (prints only the error-line count, the time of each and peak memory in percent; never a line's text):
  - Contract: C70 step 9, C73, C74 (lines and the no-value rule), C76 (the same rule for the step summary).
  - Tests: the errors-found reference (marker in the error lines' text, absent from the output and the appended text), walk case 7 (outside lines never printed), the `isErrorLine` tables, the no-leak assertion in every case.
- **Criterion 3** (ends passed, errors found or watch could not run; a failed or unexpected call is never errors found):
  - Contract: C70 steps 10 and 11, C74's table, C75 (exit codes), C76 (each ending named in the step summary; a summary failure changes no ending).
  - Tests: both references with `main` 0 and 2; the read-failure cases (`main` 1, no result lines), including those with an error line counted before the failure; the step-summary cases 1 to 7; the config and command-line cases.
- **Criterion 4** (its own job in `release.yml` runs it for `mode: logs` with a timeout that fits the wait; `operate` is removed):
  - Contract: L1 to L5.
  - Tests: `tests/release-workflow.test.mjs`'s L1 to L4 and the amended C5, C14a, C14e, D1, D2, D3 (30 minutes), D8, D9, S2, S7, S11, with V5 removed.

Team lead's notes on approval:
Decisions 9 and 14 take their alternatives (the Team lead, at Task Contract Examination); every other decision is accepted as written. Watch in the first live log run (P9): whether empty entries or stderr warnings make 'errors found'.

**Clarification by the Team lead, 2026-12-09, after Blind Test Writing:**
- A13 (C78): C78 covers every existing test that expects `logs` to fail `usage`, in any test file: also C66's `main` case in `tests/northflank-deploy-restart.test.mjs` ("main(['restart', 'x']) and main(['logs']) fail usage"), where `['logs']` becomes `['operate']`.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Criterion 4 reworded from 'The operate job' to 'Its own job in release.yml' (the Manager's decision 55).

The proofs name tests/northflank-deploy-logs.test.mjs, the Task's own test file (the Manager's decision 56).

Task start: commit 6f4a7cdc973b2dcde558b6b2bd616042bff09aa4, 2026-12-09T15:42:25Z. The Engineers' worktrees start here too.

Task Way: Contract First. Referee Rounds: 1 (green: logs 94/94, restart 98/98, northflank-deploy 1382/1382, release-workflow 208/208, root npm test 2014/2014). Joined work: TASK-24.8-referee 86d23da (tests f87ff26, code 9d5a84b). Open for Harden: an infinite numeric level is not counted as an error line.
<!-- SECTION:NOTES:END -->
