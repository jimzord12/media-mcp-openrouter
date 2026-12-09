---
id: TASK-24.4
title: release.yml's deploy job runs the deploy script and the smoke step
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:16Z'
updated_date: '2026-12-09T14:18:25Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 65000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 2 (TASK-24). Spec 4.1 deploy steps 3 to 5, mode: smoke, the smoke step, checks: full without a smoke token. Fixes the contract Milestone 3 builds to: the smoke step's command, env names, exit status and output lines. Criteria P6 and P10 kept (Review duty). Files: .github/workflows/release.yml; tests: tests/release-workflow.test.mjs (amended clauses only).
Way: Contract First. Way Signals: 1 yes (the smoke invocation is Milestone 3's interface; the secret names are the runbook's); 2 yes (Environment secrets, permissions); 3 yes (checks: full without a token must fail at once); 4 yes, by the workflow-file tests; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The deploy job, after its checkout and validation, runs the deploy script with the build job's digest; the Northflank secrets appear only in the deploy-script steps' env. Proof: node --test tests/release-workflow.test.mjs
- [ ] #2 The smoke step runs node shared/scripts/smoke-live.mjs with the fixed env names and the smoke secrets only, in deploy and in mode: smoke, and the summary step reads its result lines. Proof: the same test
- [ ] #3 checks: full with no smoke token fails before any Northflank call and never falls back to basic. Proof: the same test, and node --test tests/northflank-deploy.test.mjs for the script's refusal
- [ ] #4 P6 and P10 still hold: inputs only through env, every dispatched job's first steps unchanged, permissions unchanged, job timeouts fit the work. Proof: tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-24.4, `.github/workflows/release.yml` and the `smoke-precheck` mode of `scripts/northflank-deploy.mjs`), approved by the Team lead on 2026-12-09

This contract has three parts:
- Part A: what the jobs `deploy` and `smoke` of `release.yml` hold (S1 to S12), with the smoke step's invocation, the contract Milestone 3 builds `shared/scripts/smoke-live.mjs` to, as its own clause (S6).
- Part B: the new script mode `smoke-precheck`, extending the approved contracts of TASK-24.1 (C1 to C10, A1 to A3), TASK-24.2 (C11 to C18) and TASK-24.3 (C19 to C30, A7 to A9). Its clauses continue from C30 (C31 to C35).
- Part C: the amendments to `tests/release-workflow.test.mjs`. Each clause listed there changes as written; every clause not listed (C1 to C4, C6 to C13, C14b's pinning test, C14c, W1, D4, D6, D7, D12, D13) stays exactly as it is.

Notation, as in the test file: `E(x)` is the string `${{ x }}`. "Exactly" for a step means `deepEqual` of the step without its `name` (the file's `withoutName` convention). The step names below are what the Implementer writes; as in Milestone 1, tests do not pin them, except that a `name` must be a string.

## Part A: `release.yml`

**S1. What stays.**
- Every job's checkout step and validation step (steps 0 and 1) stay exactly as they are: D5's `D_CHECKOUT` and `VALIDATE_STEP`, the validation run a single-line plain scalar.
- The workflow's top-level keys, triggers, inputs, default permissions (`contents: read` only) and concurrency stay exactly as they are (C1 to C4).
- No job but `push-build`, `build` and `rollback` sets `permissions`. The `deploy` and `smoke` jobs run with the default `contents: read` only.
- `push-checks`, `push-build`, `validate`, `checks`, `build` and `rollback` are unchanged.

**S2. The jobs.** In this order: `push-checks`, `push-build`, `validate`, `checks`, `build`, `deploy`, `smoke`, `rollback`, `operate`. `smoke` is new. `operate`'s `if` loses `smoke`.

| Job | `if` | `needs` | `timeout-minutes` | Other keys |
|---|---|---|---|---|
| `deploy` | `github.event_name == 'workflow_dispatch' && inputs.mode == 'deploy'` (unchanged) | `[validate, build]` (unchanged) | **40** | `name`, `runs-on: ubuntu-latest`, `environment: production`, `steps` |
| `smoke` | `github.event_name == 'workflow_dispatch' && inputs.mode == 'smoke'` | `validate` (a string) | **15** | `name`, `runs-on: ubuntu-latest`, `environment: production`, `steps` |
| `operate` | `github.event_name == 'workflow_dispatch' && (inputs.mode == 'pause' \|\| inputs.mode == 'restart' \|\| inputs.mode == 'logs')` | `validate` (unchanged) | 10 (unchanged) | unchanged; its steps stay the checkout, the validation and the not-built placeholder |

- `deploy` and `smoke` have exactly the keys `environment`, `if`, `needs`, `runs-on`, `steps`, `timeout-minutes` and an optional `name`. No `permissions`, `env`, `outputs`, `defaults`, `concurrency` or `continue-on-error`.
- `operate`'s comment loses "smoke-test": it will pause, restart or read the logs.

**S3. Why the timeouts.**
- `deploy`, 40 minutes:
  - about 2 for the checkout with full history, the validation, the start time and the precheck;
  - about 2 for the read calls;
  - at most about 11 for the migration: the 10-minute limit is measured from the run's start, and the last poll can add its 10 s wait and up to 30 s of request;
  - at most about 11 for the image change, the resume and the rollout, the same way;
  - 10 for the smoke script (S6);
  - 1 for the summary;
  - and about 3 to spare.
- `smoke`, 15 minutes: about 2 for the first steps and the precheck, 10 for the smoke script, 1 for the summary, 2 to spare.
- When the job's limit is reached the job is cancelled. A cancel during the reads or the migration changes nothing. During the rollout it is the same as the script's own rollout timeout: the service changed and the run fails.

**S4. The `deploy` job's steps, exactly, in this order.** The YAML below parses as one document with no errors (checked with the `yaml` package). Its comments are what the Implementer writes; they are not pinned.

```yaml
  # Deploys the image build returned, by its digest, then runs the smoke checks and writes the
  # run's summary. The Northflank secrets reach only the deploy step, and the origin and the smoke
  # token only the smoke step; the precheck sees only whether the smoke token is set.
  deploy:
    name: Deploy
    if: github.event_name == 'workflow_dispatch' && inputs.mode == 'deploy'
    needs: [validate, build]
    runs-on: ubuntu-latest
    environment: production
    timeout-minutes: 40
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

      # The run's start: the summary shows it, and the log watch reads from it.
      - name: Record the start time
        id: started
        run: |
          set -euo pipefail
          at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
          echo "Started at ${at}"
          echo "at=${at}" >> "${GITHUB_OUTPUT}"

      # checks full with no smoke token fails here, before any Northflank call, and never
      # falls back to basic. The token itself never reaches this step.
      - name: Check the smoke token
        id: precheck
        env:
          SMOKE_CHECKS: ${{ inputs.checks }}
          SMOKE_TOKEN_SET: ${{ secrets.SMOKE_MCP_TOKEN != '' }}
        run: node scripts/northflank-deploy.mjs smoke-precheck

      # Only stdout is kept, for the summary; a failure fails the job.
      - name: Deploy to Northflank
        id: deploy
        env:
          NORTHFLANK_API_TOKEN: ${{ secrets.NORTHFLANK_API_TOKEN }}
          NORTHFLANK_PROJECT_ID: ${{ secrets.NORTHFLANK_PROJECT_ID }}
          NORTHFLANK_SERVICE_ID: ${{ secrets.NORTHFLANK_SERVICE_ID }}
          NORTHFLANK_JOB_ID: ${{ secrets.NORTHFLANK_JOB_ID }}
          DEPLOY_IMAGE: ${{ needs.build.outputs.image }}
          DEPLOY_DIGEST: ${{ needs.build.outputs.digest }}
        run: |
          set -euo pipefail
          node scripts/northflank-deploy.mjs deploy | tee "${RUNNER_TEMP}/deploy-output.txt"

      # Records the smoke script's exit status and never fails the job itself, so the summary
      # runs after a failed smoke too; the summary then fails the job.
      - name: Smoke test
        id: smoke
        env:
          SMOKE_ORIGIN: ${{ secrets.SERVICE_PUBLIC_ORIGIN }}
          SMOKE_MCP_TOKEN: ${{ secrets.SMOKE_MCP_TOKEN }}
          SMOKE_CHECKS: ${{ inputs.checks }}
          SMOKE_PERSIST_FROM: ${{ inputs.persist_from }}
          SMOKE_VERSION: ${{ github.ref_name }}
          SMOKE_RUN_ID: ${{ github.run_id }}
        run: |
          set +e
          node shared/scripts/smoke-live.mjs | tee "${RUNNER_TEMP}/smoke-output.txt"
          status="${PIPESTATUS[0]}"
          echo "exit=${status}" >> "${GITHUB_OUTPUT}"
          exit 0

      - name: Summary
        id: summary
        env:
          SUMMARY_MODE: deploy
          SUMMARY_VERSION: ${{ github.ref_name }}
          SUMMARY_STARTED_AT: ${{ steps.started.outputs.at }}
          SUMMARY_DEPLOY_OUTPUT: ${{ runner.temp }}/deploy-output.txt
          SUMMARY_CHECKS: ${{ inputs.checks }}
          SUMMARY_SMOKE_EXIT: ${{ steps.smoke.outputs.exit }}
          SUMMARY_SMOKE_OUTPUT: ${{ runner.temp }}/smoke-output.txt
        run: node scripts/northflank-deploy.mjs summary
```

As values, for the tests (each step without its `name`):

- Step ids, in order: `[undefined, 'validate', 'started', 'precheck', 'deploy', 'smoke', 'summary']`.
- Keys per step, sorted, without `name`: `['uses','with']`, `['env','id','run']`, `['id','run']`, `['env','id','run']`, `['env','id','run']`, `['env','id','run']`, `['env','id','run']`. No step has `if`, `continue-on-error`, `shell`, `working-directory`, `timeout-minutes` or (but the checkout) `uses`/`with`.
- `STARTED_STEP` = `{ id: 'started', run: 'set -euo pipefail\nat="$(date -u +%Y-%m-%dT%H:%M:%SZ)"\necho "Started at ${at}"\necho "at=${at}" >> "${GITHUB_OUTPUT}"\n' }`. No `env`.
- `PRECHECK_STEP` = `{ id: 'precheck', env: { SMOKE_CHECKS: E('inputs.checks'), SMOKE_TOKEN_SET: E("secrets.SMOKE_MCP_TOKEN != ''") }, run: 'node scripts/northflank-deploy.mjs smoke-precheck' }`. Its `run` is a single-line PLAIN scalar.
- `DEPLOY_STEP` = `{ id: 'deploy', env: { NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'), NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'), NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'), NORTHFLANK_JOB_ID: E('secrets.NORTHFLANK_JOB_ID'), DEPLOY_IMAGE: E('needs.build.outputs.image'), DEPLOY_DIGEST: E('needs.build.outputs.digest') }, run: 'set -euo pipefail\nnode scripts/northflank-deploy.mjs deploy | tee "${RUNNER_TEMP}/deploy-output.txt"\n' }`. No `NORTHFLANK_API_URL`: the script's default is used.
- `SMOKE_STEP` = `{ id: 'smoke', env: { SMOKE_ORIGIN: E('secrets.SERVICE_PUBLIC_ORIGIN'), SMOKE_MCP_TOKEN: E('secrets.SMOKE_MCP_TOKEN'), SMOKE_CHECKS: E('inputs.checks'), SMOKE_PERSIST_FROM: E('inputs.persist_from'), SMOKE_VERSION: E('github.ref_name'), SMOKE_RUN_ID: E('github.run_id') }, run: 'set +e\nnode shared/scripts/smoke-live.mjs | tee "${RUNNER_TEMP}/smoke-output.txt"\nstatus="${PIPESTATUS[0]}"\necho "exit=${status}" >> "${GITHUB_OUTPUT}"\nexit 0\n' }`.
- `DEPLOY_SUMMARY_STEP` = `{ id: 'summary', env: { SUMMARY_MODE: 'deploy', SUMMARY_VERSION: E('github.ref_name'), SUMMARY_STARTED_AT: E('steps.started.outputs.at'), SUMMARY_DEPLOY_OUTPUT: '${{ runner.temp }}/deploy-output.txt', SUMMARY_CHECKS: E('inputs.checks'), SUMMARY_SMOKE_EXIT: E('steps.smoke.outputs.exit'), SUMMARY_SMOKE_OUTPUT: '${{ runner.temp }}/smoke-output.txt' }, run: 'node scripts/northflank-deploy.mjs summary' }`. Its `run` is a single-line PLAIN scalar. `SUMMARY_MODE` is the plain string `deploy`, not an expression.
- Env key order is as written; tests may compare with `deepEqual`, which does not depend on it.

What each step does:
- **started.** Records the time the job reached it, in UTC, as `YYYY-MM-DDTHH:MM:SSZ`, which passes both `release-validate.mjs`'s `since` rule and TASK-24.3's `SUMMARY_STARTED_AT` rule. It prints it to the log and sets the step output `at`. It is the run's start: the summary shows it, and the Release Engineer passes it as `since` to `mode: logs`. It comes before any Northflank call and before the smoke checks, so all their traffic is after it.
- **precheck.** Runs C31 to C35's `smoke-precheck`. It refuses `checks: full` with no smoke token, so the job fails before the deploy step, the first step that calls Northflank. It never turns `full` into `basic`. `SMOKE_TOKEN_SET` is the expression's boolean, which GitHub gives the step as the string `true` or `false`; the token itself never reaches this step.
- **deploy.** Runs mode `deploy` with the image and digest the `build` job returned in this run. The pipeline runs under `set -euo pipefail`, so the script's exit 1 fails the step and the job. `tee` copies stdout to `$RUNNER_TEMP/deploy-output.txt` and still shows it in the log. Stderr, which holds the failure line, goes to the log only.
- **smoke.** See S6. It always exits 0 and sets the step output `exit` to the smoke script's exit status, so the summary step runs after a failed smoke without a status function (D12).
- **summary.** Runs mode `summary` (TASK-24.3) with `SUMMARY_MODE=deploy`. It fails the job when the smoke result is not `passed` (TASK-24.3, C27), so a failed or refused smoke still fails the run, after the summary is written. When the smoke step could not record its status, `SUMMARY_SMOKE_EXIT` is `''`, the result is `not run`, and the summary fails too.
- A failure of `started`, `precheck` or `deploy` fails the job there, and no later step runs, the summary included. `GITHUB_STEP_SUMMARY` is the runner's own variable and is not set in `env`.

**S5. The `smoke` job's steps, exactly, in this order.**

```yaml
  # Runs only the smoke checks against the live service, then writes the run's summary.
  smoke:
    name: Smoke
    if: github.event_name == 'workflow_dispatch' && inputs.mode == 'smoke'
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

      - name: Record the start time
        id: started
        run: |
          set -euo pipefail
          at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
          echo "Started at ${at}"
          echo "at=${at}" >> "${GITHUB_OUTPUT}"

      - name: Check the smoke token
        id: precheck
        env:
          SMOKE_CHECKS: ${{ inputs.checks }}
          SMOKE_TOKEN_SET: ${{ secrets.SMOKE_MCP_TOKEN != '' }}
        run: node scripts/northflank-deploy.mjs smoke-precheck

      - name: Smoke test
        id: smoke
        env:
          SMOKE_ORIGIN: ${{ secrets.SERVICE_PUBLIC_ORIGIN }}
          SMOKE_MCP_TOKEN: ${{ secrets.SMOKE_MCP_TOKEN }}
          SMOKE_CHECKS: ${{ inputs.checks }}
          SMOKE_PERSIST_FROM: ${{ inputs.persist_from }}
          SMOKE_VERSION: ${{ github.ref_name }}
          SMOKE_RUN_ID: ${{ github.run_id }}
        run: |
          set +e
          node shared/scripts/smoke-live.mjs | tee "${RUNNER_TEMP}/smoke-output.txt"
          status="${PIPESTATUS[0]}"
          echo "exit=${status}" >> "${GITHUB_OUTPUT}"
          exit 0

      - name: Summary
        id: summary
        env:
          SUMMARY_MODE: smoke
          SUMMARY_VERSION: ${{ github.ref_name }}
          SUMMARY_STARTED_AT: ${{ steps.started.outputs.at }}
          SUMMARY_CHECKS: ${{ inputs.checks }}
          SUMMARY_SMOKE_EXIT: ${{ steps.smoke.outputs.exit }}
          SUMMARY_SMOKE_OUTPUT: ${{ runner.temp }}/smoke-output.txt
        run: node scripts/northflank-deploy.mjs summary
```

As values:
- Step ids, in order: `[undefined, 'validate', 'started', 'precheck', 'smoke', 'summary']`.
- Keys per step, sorted, without `name`: `['uses','with']`, `['env','id','run']`, `['id','run']`, `['env','id','run']`, `['env','id','run']`, `['env','id','run']`.
- Steps `started`, `precheck` and `smoke` are exactly `STARTED_STEP`, `PRECHECK_STEP` and `SMOKE_STEP` (equal to the `deploy` job's, without `name`).
- `SMOKE_SUMMARY_STEP` = `{ id: 'summary', env: { SUMMARY_MODE: 'smoke', SUMMARY_VERSION: E('github.ref_name'), SUMMARY_STARTED_AT: E('steps.started.outputs.at'), SUMMARY_CHECKS: E('inputs.checks'), SUMMARY_SMOKE_EXIT: E('steps.smoke.outputs.exit'), SUMMARY_SMOKE_OUTPUT: '${{ runner.temp }}/smoke-output.txt' }, run: 'node scripts/northflank-deploy.mjs summary' }`. No `SUMMARY_DEPLOY_OUTPUT`: TASK-24.3's C22 never reads it for `smoke`.
- The job makes no Northflank call and holds no Northflank secret.

**S6. The smoke step's invocation: the contract Milestone 3 builds `shared/scripts/smoke-live.mjs` to.** Milestone 3 cites this clause. Every run of the smoke script by `release.yml` (in `deploy`, in `smoke`, and in TASK-24.5's `rollback`) is this one.
- **Command:** `node shared/scripts/smoke-live.mjs`, with no arguments. It runs from the repository root (the job's default working directory), after the checkout of the tag's commit.
- **Runtime:** the runner's own Node, with no `setup-node` and no install step. So the script uses Node's built-ins only (spec 4.2) and no API newer than Node 20. It reads no file but its own modules.
- **Environment:** exactly these six names are set for it. The script reads no other name of its own, except `SMOKE_ALLOW_LOOPBACK_HTTP`, which `release.yml` never sets (only its test does).

| Name | Value in `release.yml` | Form |
|---|---|---|
| `SMOKE_ORIGIN` | `secrets.SERVICE_PUBLIC_ORIGIN` | The service's public HTTPS origin, as the runbook enters it. A secret: never printed |
| `SMOKE_MCP_TOKEN` | `secrets.SMOKE_MCP_TOKEN` | The smoke user's MCP token, or `''` when the Environment has none. A secret: never printed |
| `SMOKE_CHECKS` | the `checks` input | `basic` or `full`, already validated |
| `SMOKE_PERSIST_FROM` | the `persist_from` input | `''` or a version tag `vX.Y.Z`, already validated |
| `SMOKE_VERSION` | `github.ref_name`, the run's tag | `vX.Y.Z`, already validated (check 10's `smoke-persist-<version>`, dots written as underscores) |
| `SMOKE_RUN_ID` | `github.run_id` | Decimal digits (check 11's `smoke-run-<run ID>`). The same on a re-run attempt of the same run |

- **Stdout:** exactly the format of TASK-24.3's C26: one `smoke: check <n> <name>: pass|fail` line per check run, in check order (`basic` runs 1 to 3, `full` 1 to 11), then `smoke: passed` or `smoke: failed`; or, on a refusal, `smoke: refused: <word>`. Other lines may appear (such as `::add-mask::`); the summary ignores them. `release.yml` keeps stdout in `$RUNNER_TEMP/smoke-output.txt` and shows it in the log. Stderr reaches the log only, and is never parsed.
- **Exit status:** 0 when every check run passed; 1 when one failed; 2 when it refused to run. `release.yml` records it as the step output `exit` and passes it to the summary as `SUMMARY_SMOKE_EXIT`.
- **Who refuses `checks: full` without a token:** `release.yml`'s precheck (S4, C31 to C35), before any Northflank call. The smoke script refuses it too, with exit 2 and `smoke: refused: no-smoke-token` (recommended word), as defence in depth; in `release.yml` that path is never reached.
- **Other refusals:** a value of the table that does not have its form (an origin that is not HTTPS, an empty origin, a bad version) is refused by the script with exit 2 and a `smoke: refused: <word>` line, before any request.
- **Time:** the jobs leave the smoke script 10 minutes (S3). A run that takes longer is cancelled with its job, and the summary does not run.
- **What the step itself does:** it never fails the job; the summary step does (S4). Its run text is `SMOKE_STEP`'s.
- Until Milestone 3 merges, the file does not exist: `node` exits 1, the smoke output is empty, and the summary fails the run with `summary smoke result: failed`. No deploy is meant to run before then.

**S7. Where secrets appear (P6).**
- `secrets.` appears in the file's text exactly 10 times, all as these values and nowhere else (not in a comment, a `run`, an `if`, a job or workflow `env`):

| Path | Value |
|---|---|
| `jobs.deploy.steps.3.env.SMOKE_TOKEN_SET` | `E("secrets.SMOKE_MCP_TOKEN != ''")` |
| `jobs.deploy.steps.4.env.NORTHFLANK_API_TOKEN` | `E('secrets.NORTHFLANK_API_TOKEN')` |
| `jobs.deploy.steps.4.env.NORTHFLANK_PROJECT_ID` | `E('secrets.NORTHFLANK_PROJECT_ID')` |
| `jobs.deploy.steps.4.env.NORTHFLANK_SERVICE_ID` | `E('secrets.NORTHFLANK_SERVICE_ID')` |
| `jobs.deploy.steps.4.env.NORTHFLANK_JOB_ID` | `E('secrets.NORTHFLANK_JOB_ID')` |
| `jobs.deploy.steps.5.env.SMOKE_ORIGIN` | `E('secrets.SERVICE_PUBLIC_ORIGIN')` |
| `jobs.deploy.steps.5.env.SMOKE_MCP_TOKEN` | `E('secrets.SMOKE_MCP_TOKEN')` |
| `jobs.smoke.steps.3.env.SMOKE_TOKEN_SET` | `E("secrets.SMOKE_MCP_TOKEN != ''")` |
| `jobs.smoke.steps.4.env.SMOKE_ORIGIN` | `E('secrets.SERVICE_PUBLIC_ORIGIN')` |
| `jobs.smoke.steps.4.env.SMOKE_MCP_TOKEN` | `E('secrets.SMOKE_MCP_TOKEN')` |

- So: the four Northflank secrets only in the deploy-script step's `env`; `SERVICE_PUBLIC_ORIGIN` and `SMOKE_MCP_TOKEN` only in the smoke steps' `env`; and the boolean test of `SMOKE_MCP_TOKEN` only in the precheck steps' `env`.
- The secret names used are exactly the six of the Milestone notes: `NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `NORTHFLANK_JOB_ID`, `SERVICE_PUBLIC_ORIGIN`, `SMOKE_MCP_TOKEN`. The runbook copies them.
- No `secrets` key at any depth (no `secrets: inherit` on the `checks` call).
- Every `env` key in the file is a step's: each path of an `env` key matches `^jobs\.[^.]+\.steps\.\d+\.env$`.
- No `run` holds an expression (C14c, unchanged), so no secret is ever written into a `run:` line.

**S8. Where inputs are read (P10).** `inputs.` is read only:
- in a job's `if`;
- in the `INPUT_` env of each validation step (`steps.1`);
- and in exactly these env values, each exactly `E('inputs.<name>')`:

| Path | Value |
|---|---|
| `jobs.deploy.steps.3.env.SMOKE_CHECKS` | `E('inputs.checks')` |
| `jobs.deploy.steps.5.env.SMOKE_CHECKS` | `E('inputs.checks')` |
| `jobs.deploy.steps.5.env.SMOKE_PERSIST_FROM` | `E('inputs.persist_from')` |
| `jobs.deploy.steps.6.env.SUMMARY_CHECKS` | `E('inputs.checks')` |
| `jobs.smoke.steps.3.env.SMOKE_CHECKS` | `E('inputs.checks')` |
| `jobs.smoke.steps.4.env.SMOKE_CHECKS` | `E('inputs.checks')` |
| `jobs.smoke.steps.4.env.SMOKE_PERSIST_FROM` | `E('inputs.persist_from')` |
| `jobs.smoke.steps.5.env.SUMMARY_CHECKS` | `E('inputs.checks')` |

Each of these steps comes after its job's validation step, which has already refused an invalid input.

**S9. No fallback to `basic`.**
- In the `deploy` and `smoke` jobs, the precheck has no `if` and comes before every step that calls Northflank or runs the smoke script: in `deploy`, its index (3) is below the deploy step's (4) and the smoke step's (5); in `smoke`, below the smoke step's (4).
- No step before the precheck references `secrets.`.
- Every `SMOKE_CHECKS` and `SUMMARY_CHECKS` value is exactly `E('inputs.checks')`.
- In the parsed file, the only string value that equals or contains `basic` is `on.workflow_dispatch.inputs.checks.options.0`.

**S10. The summary runs after a failed smoke, without a status function.**
- The smoke step's run's first line is `set +e`, it reads `${PIPESTATUS[0]}` right after the pipeline, and its last non-empty line is `exit 0`.
- The summary step is the last step of both jobs and has no `if`.
- No status function and no `continue-on-error` anywhere (D12, unchanged).

**S11. Script paths in the text.**
- `scripts/northflank-deploy.mjs` appears exactly 5 times, all in `run` values: `node scripts/northflank-deploy.mjs smoke-precheck` twice, `node scripts/northflank-deploy.mjs summary` twice, and once inside the deploy step's run.
- `shared/scripts/smoke-live.mjs` appears exactly 2 times, once in each smoke step's run.
- So comments name neither path in full, nor `scripts/release-validate.mjs` (D5 counts it).

**S12. The file's comments.** Not pinned, but they must stay true and must not break a text check:
- The header comment no longer says that neither chain references a secret, or that the steps that deploy and smoke-test are not built yet. It says, for example: the push chain references no secret; in a dispatched run, the Environment's secrets reach only the steps that need them; a deploy run records its start, refuses `checks: full` without a smoke token, deploys, smoke-tests and writes its summary; the steps that roll back, pause, restart and read logs are not built yet. "The token is always the run's own" becomes "The GitHub token is always the run's own".
- No comment may hold `secrets.`, `vars.`, `github.token`, `GITHUB_TOKEN`, `openrouter` in any case, `setup-node`, a status function call such as `always(`, a full script path (S11), `cache-from` or `cache-to`.

## Part B: the `smoke-precheck` mode of `scripts/northflank-deploy.mjs`

**C31. What this changes in the earlier contracts, and nothing else.**
- C2: the accepted words are now `deploy`, `summary` and `smoke-precheck`. Anything else still fails `usage`. TASK-24.1's list of later words loses `smoke`: `mode: smoke` of the workflow is the precheck, the smoke script and the summary, and needs no Northflank call, so the script gets no `smoke` mode. `main(['smoke'], …)` still fails `usage`.
- C3: `main(argv, env, deps)` calls `smokePrecheck(env, deps)` for `smoke-precheck`. It resolves to 0 when the mode passed and 1 otherwise, and never rejects.
- C1: add `smokePrecheck` to the functions whose outside effects come only through `deps`. No new import and no new `realDeps` member.
- C12: `STEPS` gains `'smoke-precheck-config'` and `'smoke-precheck'`, appended in that order after `'summary-write'`. Every earlier entry and constant is unchanged.
- C9: the failure lines of these two steps have no suffix, like the summary steps (C19). `error` stays exactly `northflank-deploy: failed: error`.
- The file's header comment names the new mode, its env names and its exit codes.

**C32. `smokePrecheck(env, deps)`, a new export.**
- It first checks that `deps.out` and `deps.err` are functions. If one is not, it fails `error` before reading the env. It never calls or checks any other member (`fetch`, `now`, `sleep`, `readFile`, `appendFile`, `git`), and makes no network call and no file read.
- It reads only `SMOKE_CHECKS` and `SMOKE_TOKEN_SET` from `env`. It never reads `SMOKE_MCP_TOKEN`, any `NORTHFLANK_*`, `DEPLOY_*`, `SUMMARY_*` or other name.
- It resolves to `{ ok: true, step: null, detail: null }` or `{ ok: false, step, detail }`, `step` one of `smoke-precheck-config`, `smoke-precheck` or `error`, and `detail` the env name, `no-smoke-token`, or `null` for `error`.
- It never rejects. Any throw becomes `{ ok: false, step: 'error', detail: null }`, with the `error` line printed.

**C33. The rule, in this order. The first that applies decides.**
- Values are used as given, with no trimming. Unset or `undefined` counts as `''`. A value that is not a string is invalid.

1. `SMOKE_CHECKS` is not exactly `basic` or `full` (so `''`, `FULL`, `full ` and the like): fail `smoke-precheck-config (SMOKE_CHECKS)`.
2. `SMOKE_TOKEN_SET` is not exactly `true` or `false` (so `''`, `True`, `1`, `yes` and the like): fail `smoke-precheck-config (SMOKE_TOKEN_SET)`. It is checked for `basic` too.
3. `SMOKE_CHECKS` is `full` and `SMOKE_TOKEN_SET` is `false`: fail `smoke-precheck (no-smoke-token)`. It never falls back to `basic`.
4. Otherwise it passes: `full` with `true`, `basic` with `true`, and `basic` with `false` (checks 1 to 3 need no token).

**C34. Output.** Every line starts `northflank-deploy: `.
- On a pass, two lines to `deps.out`, in this order, and nothing to `deps.err`:
  - `northflank-deploy: smoke precheck: checks <basic|full>, token <set|not set>`
  - `northflank-deploy: smoke precheck passed`
- On a failure, nothing to `deps.out`, and one line to `deps.err`:
  - `northflank-deploy: failed: smoke-precheck-config (SMOKE_CHECKS)`
  - `northflank-deploy: failed: smoke-precheck-config (SMOKE_TOKEN_SET)`
  - `northflank-deploy: failed: smoke-precheck (no-smoke-token)`
  - `northflank-deploy: failed: error`
- Exit code 0 only on a pass, 1 otherwise.
- Only fixed words and env names are printed. Never an env value as given, a token, or a thrown message.

**C35. How the tests drive it.**
- Reference env: `SMOKE_CHECKS=full`, `SMOKE_TOKEN_SET=true`. The env also holds C10's `NORTHFLANK_*` and `DEPLOY_*` marker values, `SMOKE_MCP_TOKEN=zzmark-smoke-21` and `SUMMARY_MODE=zzmark-summary-30`. It is a `Proxy` recording keys read, as C30's; the recorded keys must be a subset of `SMOKE_CHECKS` and `SMOKE_TOKEN_SET`.
- Fake deps: `out` and `err` record lines in one ordered log; `fetch`, `now`, `sleep`, `readFile`, `appendFile` and `git` are present, record calls, and must be called zero times.
- Cases, each with `smokePrecheck(env, deps)` and `main(['smoke-precheck'], env, deps)`:
  - `full`/`true`: passes; out `smoke precheck: checks full, token set`, `smoke precheck passed`; code 0.
  - `basic`/`true`: passes; `checks basic, token set`; code 0.
  - `basic`/`false`: passes; `checks basic, token not set`; code 0.
  - `full`/`false`: `{ ok: false, step: 'smoke-precheck', detail: 'no-smoke-token' }`; no out line (so no line holds `basic`); err `northflank-deploy: failed: smoke-precheck (no-smoke-token)`; code 1.
  - `SMOKE_CHECKS` unset, `''`, `FULL`, `full ` (trailing space), `basic\n`, `zzmark-checks-31`, or a number: `smoke-precheck-config (SMOKE_CHECKS)`, code 1, `SMOKE_TOKEN_SET` not needed for the result.
  - `SMOKE_TOKEN_SET` unset, `''`, `True`, `TRUE`, `1`, `0`, `zzmark-set-32`, or a boolean `true` (not a string), with `full` and with `basic`: `smoke-precheck-config (SMOKE_TOKEN_SET)`, code 1.
  - Both invalid: the `SMOKE_CHECKS` line.
  - `deps.out` or `deps.err` not a function: `error`, no env key read; with `out` alone missing, the `error` line goes to `err`.
  - `main(['smoke'], …)` and `main(['smoke-precheck', 'x'], …)`: `usage`, code 1, no env key read.
- No-leak: in every case, no `out` or `err` line, result or code holds `zzmark`.
- Command line, spawned with a built-from-scratch env:
  1. `SMOKE_CHECKS=full`, `SMOKE_TOKEN_SET=false`, `SMOKE_MCP_TOKEN=zzmark-smoke-21`: exit 1, stderr exactly `northflank-deploy: failed: smoke-precheck (no-smoke-token)\n`, stdout empty.
  2. `SMOKE_CHECKS=basic`, `SMOKE_TOKEN_SET=false`: exit 0, stdout exactly the two pass lines, stderr empty.
  3. `SMOKE_CHECKS=full`, `SMOKE_TOKEN_SET=true`: exit 0.

## Part C: the amendments to `tests/release-workflow.test.mjs`

The Tester changes exactly these, and adds S1 to S11's tests after D13. The file's opening comment gains: "TASK-24.4's Task Contract amends C5, C14a, C14b, C14d, C14e, D1, D2, D3, D5, D8, D9, D10 and D11, and adds clauses S1 to S11: the deploy job runs the deploy script, the smoke step and the summary, and a new smoke job runs the smoke step and the summary."

Constants:
- `SMOKE_IF = `${DI} && inputs.mode == 'smoke'``.
- `OPERATE_IF = `${DI} && (inputs.mode == 'pause' || inputs.mode == 'restart' || inputs.mode == 'logs')``.
- `JOBS = ['push-checks', 'push-build', 'validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'operate']`.
- `DISPATCHED = ['validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'operate']`. `STEPPED` stays derived from it, so it gains `smoke`.
- New: `STARTED_STEP`, `PRECHECK_STEP`, `DEPLOY_STEP`, `SMOKE_STEP`, `DEPLOY_SUMMARY_STEP`, `SMOKE_SUMMARY_STEP` (S4, S5), and `SECRET_AT` and `INPUT_AT` tables (S7, S8).

Clauses:
- **C5:** "the jobs are exactly push-checks, push-build, validate, checks, build, deploy, smoke, rollback, operate, in order". The test reads `JOBS`; only its title changes.
- **C14a:** "the environment values are six times production, on validate, build, deploy, smoke, rollback, operate only": `Array(6).fill('production')`, the job list `['validate', 'build', 'deploy', 'smoke', 'rollback', 'operate']`, and the paths `jobs.<name>.environment` for those six, in that order. The `always()` assertion stays.
- **C14b (23.6) counts:** "ci.yml is called twice, the checkout used 7 times and the attest action twice": `{ [CI_CALL]: 2, [CHECKOUT.uses]: 7, [ATTEST_USES]: 2 }`. The set test and the pinning test stay.
- **C14d:** "no OpenRouter and no imported caches anywhere in the text (T7); secrets only as S7 says". The `doesNotMatch(text, /secrets\./)` assertion is removed (S7 replaces it). The `openrouter` and cache assertions stay.
- **C14e (token keys):** the second C14e test allows, besides `GH_TOKEN` and `id-token`, exactly these keys at exactly these paths: `NORTHFLANK_API_TOKEN` at `jobs.deploy.steps.4.env`; `SMOKE_MCP_TOKEN` at `jobs.deploy.steps.5.env` and `jobs.smoke.steps.4.env`; `SMOKE_TOKEN_SET` at `jobs.deploy.steps.3.env` and `jobs.smoke.steps.3.env`. Any other key matching `/token/i` fails. The text assertion on `GITHUB_TOKEN|github-token|ACTIONS_RUNTIME_TOKEN|ACTIONS_ID_TOKEN_REQUEST_TOKEN` stays. The first C14e test (`github.token` exactly five times) is unchanged.
- **D1:** `IFS` gains `smoke: SMOKE_IF`, in `JOBS` order after `deploy`; `operate` takes the new `OPERATE_IF`.
- **D2:** `NEEDS` gains `smoke: 'validate'` (a string).
- **D3:** `SHAPES.deploy.timeout` becomes 40; `SHAPES` gains `smoke: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 15 }`. The other shapes stay.
- **D5:** the per-job tests cover `smoke` through `STEPPED`. The count test reads "scripts/release-validate.mjs is named exactly 6 times, all as the validation runs": `countOf(...) === 6` and `Array(6).fill(...)`.
- **D8:** "rollback's and operate's steps are the checkout, the validation and the not-built placeholder, nothing else": both D8 tests loop over `['rollback', 'operate']` only. The `deploy` job's steps are S4's; `smoke` never had a placeholder.
- **D9:** the first test (where expressions sit) is unchanged; its "not vacuous" check covers `smoke` through `STEPPED`. The second test reads "inputs. is read only in a job's if, in the INPUT_ env of each validation step, and in S8's eight env values": a path holding `inputs.` passes when it matches the existing `INPUTS_AT` or is one of S8's eight paths. Each of S8's eight paths must be found, with exactly its value.
- **D10:** "vars. appears exactly 6 times, always as vars.RELEASE_ACTORS": 6 in both assertions.
- **D11:** "no secrets key at any depth, not even on the checks call; secrets. only where S7 says". The `pathsOfKey(W, 'secrets')` assertion stays. The `doesNotMatch(text, /secrets\./)` assertion is replaced by S7's tests.
- **D12:** unchanged in its text. It now also covers the `smoke` job through `DISPATCHED`, and S10 depends on it.
- **W1 (23.6)** reads `JOBS` and `DISPATCHED`, so it covers the new job without a change to its text.

New tests, one or more per clause:
- **S1:** steps 0 and 1 of `deploy` and `smoke` are D5's (D5 already covers this through `STEPPED`); `deploy` and `smoke` have no `permissions` key (D4 already covers this); the job order is C5's.
- **S2:** `deploy`'s and `smoke`'s `if`, `needs`, keys and timeouts are covered by D1 to D3. S2's own test asserts that `operate`'s `if` does not hold `'smoke'`, and that no job other than `deploy` and `smoke` has a step with id `started`, `precheck` or `smoke`.
- **S3:** none beyond D3's numbers.
- **S4:** `deploy`'s step ids and keys per step; each step after the validation `deepEqual` to its constant (`withoutName`); the precheck's and the summary's `run` are PLAIN scalars; no new step has `if`, `continue-on-error`, `shell`, `working-directory` or `timeout-minutes`.
- **S5:** the same for `smoke`, with `started`, `precheck` and `smoke` `deepEqual` to the `deploy` job's.
- **S6:** in both jobs, the smoke step's env keys are exactly the six names in S6's order; its run holds exactly one line that starts with `node `, which is `node shared/scripts/smoke-live.mjs | tee "${RUNNER_TEMP}/smoke-output.txt"`, with no argument after the script path; the summary's `SUMMARY_SMOKE_OUTPUT` is `${{ runner.temp }}/smoke-output.txt` and `SUMMARY_SMOKE_EXIT` reads the smoke step's `exit` output; in `deploy`, `SUMMARY_DEPLOY_OUTPUT` is `${{ runner.temp }}/deploy-output.txt`, the file the deploy step's `tee` writes. No `SMOKE_ALLOW_LOOPBACK_HTTP` in the text.
- **S7:** a walk of the parsed file: the paths whose string values hold `secrets.` are exactly S7's ten, each with its value; `(text.match(/secrets\./g) ?? []).length === 10`; the names matched by `/secrets\.([A-Za-z0-9_]+)/g` are, as a multiset, `SMOKE_MCP_TOKEN` ×4, `SERVICE_PUBLIC_ORIGIN` ×2, and each of the four `NORTHFLANK_*` ×1; every `env` key's path matches `^jobs\.[^.]+\.steps\.\d+\.env$`; no `secrets` key (D11).
- **S8:** D9's second test as amended.
- **S9:** in `deploy`, the index of `precheck` is below those of `deploy` and `smoke`; in `smoke`, below that of `smoke`; the precheck has no `if`; no step before the precheck holds `secrets.`; every `SMOKE_CHECKS` and `SUMMARY_CHECKS` value is `E('inputs.checks')`; the only parsed string value holding `basic` is at `on.workflow_dispatch.inputs.checks.options.0`.
- **S10:** in both jobs, the smoke step's run lines (trimmed) start with `set +e`, hold `status="${PIPESTATUS[0]}"` right after the `node shared/scripts/smoke-live.mjs` line and `echo "exit=${status}" >> "${GITHUB_OUTPUT}"` after it, and the last non-empty line is `exit 0`; the summary is the last step and has no `if`.
- **S11:** `countOf(text, 'scripts/northflank-deploy.mjs') === 5`, every `run` value holding it is one of the three in S11; `countOf(text, 'shared/scripts/smoke-live.mjs') === 2`.

## Decisions taken in this contract

1. **A separate `smoke` job**, as recommended: `mode: smoke` needs no Northflank secret, so it gets a job that holds none, and `operate` keeps only pause, restart and logs, which later Tasks build. Placed after `deploy` in the job order, next to the other job that runs the smoke step.
2. **The smoke-token refusal is a script mode** (`smoke-precheck`), as recommended, so `node --test` proves it and its lines are fixed words. The step sees only the boolean `secrets.SMOKE_MCP_TOKEN != ''`, never the token. Its failure lines carry no "service not changed" suffix, as the summary steps' do not: it changes nothing and makes no call.
3. **No `smoke` script mode.** TASK-24.1's C2 listed `smoke` among later words; it is not needed, since the workflow's `mode: smoke` is the precheck, the smoke script and the summary.
4. **The precheck sits in the `deploy` job, after the start time.** It fails before any Northflank call, as criterion 3 asks. In a deploy run it comes after the `checks` and `build` jobs, so a run with `checks: full` and no token still spends the CI run and pushes and attests the version's image before it fails. The alternative is to add the precheck to `validate` too, which amends D6 and puts a secret's boolean in `validate`. It is left to the Team lead; this contract does not do it.
5. **The start time is the job's, recorded in the step after the validation**, since steps 0 and 1 must stay unchanged. It is a few seconds after the job starts and before any Northflank call or smoke request, so the log watch's window from it covers all of the run's traffic. It is printed to the log too, so the Release Engineer has it even when the summary does not run.
6. **Captured output: stdout only, through `tee` to fixed names under `$RUNNER_TEMP`.** The run lines use the runner's `RUNNER_TEMP` variable (no expression in a `run`); the summary's env uses `${{ runner.temp }}`, the same directory. Stderr, which holds the failure lines, goes to the log only, as TASK-24.3's notes say.
7. **The smoke step records its status and exits 0; the summary fails the job.** This is how the summary runs after a failed smoke with no status function and no `continue-on-error`. A smoke step that cannot write its output leaves `SUMMARY_SMOKE_EXIT` empty, which the summary shows as `not run` and fails on: it fails closed.
8. **`SUMMARY_MODE` is a literal per job**, not `inputs.mode`, so the summary's mode cannot differ from the job's.
9. **Timeouts 40 and 15 minutes** (S3), with 10 minutes left to the smoke script, which S6 states for Milestone 3.
10. **The smoke script's refusal word for a missing token**, `no-smoke-token`, is recommended to Milestone 3, not required: C26 accepts any `^[a-z0-9-]{1,40}$` word and the summary never prints it.
11. **Files.** The Task's description names only `release.yml` and its test, but criterion 3 names `node --test tests/northflank-deploy.test.mjs` for the script's refusal. So this Task also changes `scripts/northflank-deploy.mjs` (Part B) and `tests/northflank-deploy.test.mjs` (C35's cases).

## Traceability

- **Criterion 1** (the deploy job runs the deploy script with the build job's digest after its checkout and validation; the Northflank secrets only in the deploy-script step's env): S1, S2, S4 (`DEPLOY_STEP`, with `needs.build.outputs.digest` and `.image`), S7; tests S4, S7, and the amended C14d, C14e, D3, D8, D11.
- **Criterion 2** (the smoke step runs `node shared/scripts/smoke-live.mjs` with the fixed env names and the smoke secrets only, in deploy and in `mode: smoke`, and the summary step reads its result lines): S4, S5, S6 (Milestone 3's invocation), S7, S10; TASK-24.3's C26 for the lines; tests S5, S6, S7, S10, and the amended C5, C14a, C14b, D1, D2, D3.
- **Criterion 3** (`checks: full` with no smoke token fails before any Northflank call and never falls back to basic): S4's precheck, S9, C31 to C34; tests S9, and `tests/northflank-deploy.test.mjs`'s C35 cases, the command-line case 1 among them.
- **Criterion 4** (P6 and P10 still hold: inputs only through env, every dispatched job's first steps unchanged, permissions unchanged, job timeouts fit the work): S1, S3, S7, S8; tests S8 (D9 amended), D5 (amended count, covering `smoke`), D4 and C3 (unchanged), D3 (timeouts), C14c (unchanged).

Team lead's notes on approval:
- Decision 4 is settled: the precheck stays in the `deploy` and `smoke` jobs only, and `validate` is unchanged. Criterion 3 asks for the refusal before any Northflank call, which the precheck gives; a version image pushed and attested by a run that then refuses deploys nothing, and changing `validate` would reopen Milestone 1's D6 and put a secret's boolean in the job every dispatched run passes through.
- TASK-24.5 adds the rollback job's smoke and summary steps; its contract amends S7's count and paths.

**Clarifications by the Team lead, 2026-12-09, after Blind Test Writing:**
- A10 (C14e): the five token-named keys are required at their paths, as S4 and S5 already require; no other token-named key is allowed.
- A11 (C32, C34): when `deps.err` is not a function, nothing is printed at all (nothing to `out` either). When `err` throws while printing a failure line, the result is `ok: false` and the code 1; which step the result names is not fixed.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 95e67da62613aad0f067e05fa8193687c66e0f1b, 2026-12-09T13:57:55Z.

Task Way: Contract First. Referee Rounds: 1 (green: release-workflow 150/150, northflank-deploy 1017/1017, root npm test 1399/1399). Joined work: TASK-24.4-referee c3cfeb5 (tests 4e939c9, code 6563032). Departure: the Implementer made its first batch of script edits with a Python string replace in Bash, against CLAUDE.md's Edit-and-Write rule; each replacement asserted its old text, and the Team lead read the whole diff. Decision: the smoke-token precheck sits in the deploy and smoke jobs, not in validate (see the contract's notes).
<!-- SECTION:NOTES:END -->
