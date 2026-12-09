---
id: TASK-24.5
title: >-
  A rollback deploys an earlier version's image only after verifying its
  attestation
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:16Z'
updated_date: '2026-12-09T14:51:27Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 66000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 2 (TASK-24). Spec 4.1 mode: rollback. Criterion P8, P12 for this path. Uses Milestone 1's verification command verbatim. Files: scripts/northflank-deploy.mjs, .github/workflows/release.yml (rollback job); tests: tests/northflank-deploy.test.mjs, tests/release-workflow.test.mjs.
Way: Contract First. Way Signals: 1 yes (the verification command is Milestone 1's contract); 2 yes (trust of the image deployed to production); 3 yes (a refused rollback is what the caller sees); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The version's GHCR tag is resolved to a digest once; that digest is verified with gh attestation verify oci://<image>@<digest> --repo --signer-workflow <repo>/.github/workflows/release.yml --source-ref refs/tags/<version> --source-digest <commit>, and the revision label must equal the tag's commit, before any Northflank call. Proof: node --test tests/northflank-deploy.test.mjs, the gh arguments compared with Milestone 1's command
- [ ] #2 Refused before any change, one case each: no attestation, an attestation from another workflow or ref, a mismatched label, a matching label without a valid attestation. Proof: the same test
- [ ] #3 After verification: the read calls, the previous digest, the patch and resume and rollout as in deploy, with no checks, build or migration call. Proof: the same test, the call list
- [ ] #4 The rollback job runs the script and the smoke step with checks full and persist_from the version rolled back to, keeping only contents, packages and attestations read. Proof: tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-24.5, `scripts/northflank-deploy.mjs` mode `rollback`, `release.yml`'s `rollback` job), approved by the Team lead on 2026-12-09

This contract has three parts:
- Part A: what the `rollback` job of `release.yml` holds (R1 to R8).
- Part B: the new script mode `rollback`, extending the approved contracts of TASK-24.1 (C1 to C10, A1 to A3), TASK-24.2 (C11 to C18, A4 to A6), TASK-24.3 (C19 to C30, A7 to A9) and TASK-24.4 (C31 to C35, S1 to S12, A10, A11). Everything in them still holds except the amendments in C36. Clause numbers continue from C35 (C36 to C46).
- Part C: the amendments to `tests/release-workflow.test.mjs`. Each clause listed there changes as written. Every clause not listed stays exactly as it is.

Notation, as in TASK-24.4: `E(x)` is the string `${{ x }}`. "Exactly" for a step means `deepEqual` of the step without its `name` (`withoutName`). Step names and comments are what the Implementer writes. They are not pinned, but they must keep S12's rules.

Files: `scripts/northflank-deploy.mjs`, `.github/workflows/release.yml`, `tests/northflank-deploy.test.mjs`, `tests/release-workflow.test.mjs`. There are no new fixture files: the registry fixtures are built inline (C46).

## Part A: `release.yml`

**R1. What stays.**
- In the `rollback` job: the `if`, the `needs: validate`, `runs-on`, `environment: production`, the `permissions` (exactly `contents: read`, `packages: read`, `attestations: read`), and steps 0 and 1 (D5's `D_CHECKOUT` and `VALIDATE_STEP`). The validation's `run` stays a single-line PLAIN scalar.
- Every other job is unchanged. `operate` keeps its not-built placeholder.
- The workflow's top-level keys, triggers, inputs, default permissions and concurrency are unchanged.
- The rollback job keeps exactly the keys `environment`, `if`, `needs`, `permissions`, `runs-on`, `steps`, `timeout-minutes` and an optional `name`.
- `timeout-minutes` changes from 10 to **35** (R3).

**R2. Tags in the checkout.** `actions/checkout` with `fetch-depth: 0` fetches the whole history of every branch and every tag: the action's README documents it as "fetch all history for all tags and branches". So `refs/tags/<rolled_back_from>` is present for the summary's `git show` (TASK-24.3, C23), and the checkout step stays exactly D5's, with nothing added. If that tag does not exist, the summary's schema fact is `unreadable` and the summary fails the run (C27). That shows; it is never guessed.

**R3. Why 35 minutes.**
- About 2 for the checkout with full history, the validation, the start time, the precheck and the sign-in.
- At most about 6 for the registry and the verification: four registry requests of at most 30 s each, and three `gh` attempts of at most 60 s each with two 10 s waits (C41).
- About 2 for the read calls.
- At most about 11 for the image change, the resume and the rollout (TASK-24.2's 10-minute limit, measured from the resume, plus the last poll's wait and request).
- 10 for the smoke script (S6).
- 1 for the summary.
- 3 to spare.
- There is no migration. A cancel at the job limit before the image change changes nothing. During the rollout it is the same as the script's own rollout timeout: the service changed and the run failed.

**R4. The `rollback` job, exactly.** The YAML below is the whole job. Spliced into the current file in place of today's `rollback` job, it parses with the `yaml` package as one document with no errors. I checked this on a copy: `parseAllDocuments` gives 1 document and 0 errors.

```yaml
  # Deploys an earlier version's image by its digest: the run is on that version's tag. Before any
  # Northflank call the script resolves the version's GHCR tag to one digest, checks the image's
  # revision label against the tag's commit and verifies that digest's attestation. No checks, no
  # build and no migration. Then the smoke checks, always full and finding the persistence job of
  # the version rolled back to, and the summary, whose schema state is the version rolled back
  # from. The GitHub token reaches only the GHCR sign-in, which the attestation check's registry
  # read uses, and the rollback step, for the attestation. 35 minutes: about 2 for the first steps, at most
  # about 6 for the registry and the verification, about 2 for the reads, at most about 11 for
  # the image change and rollout, 10 for the smoke checks, 1 for the summary, 3 to spare.
  rollback:
    name: Roll back
    if: github.event_name == 'workflow_dispatch' && inputs.mode == 'rollback'
    needs: validate
    runs-on: ubuntu-latest
    environment: production
    timeout-minutes: 35
    permissions:
      contents: read
      packages: read
      attestations: read
    steps:
      # The whole history with every tag, so the summary can read the journal at the tag of the
      # version rolled back from.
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

      # A rollback's smoke checks are always full, whatever the checks input says, so a missing
      # smoke token fails here, before the registry or Northflank is called.
      - name: Check the smoke token
        id: precheck
        env:
          SMOKE_CHECKS: full
          SMOKE_TOKEN_SET: ${{ secrets.SMOKE_MCP_TOKEN != '' }}
        run: node scripts/northflank-deploy.mjs smoke-precheck

      # Signs in so the attestation check can read the image from GHCR.
      - name: Sign in to GHCR
        id: login
        env:
          GH_TOKEN: ${{ github.token }}
          ACTOR: ${{ github.actor }}
        run: |
          set -euo pipefail
          printf '%s' "${GH_TOKEN}" | docker login ghcr.io --username "${ACTOR}" --password-stdin

      # Only stdout is kept, for the summary; a failure fails the job.
      - name: Roll back on Northflank
        id: rollback
        env:
          NORTHFLANK_API_TOKEN: ${{ secrets.NORTHFLANK_API_TOKEN }}
          NORTHFLANK_PROJECT_ID: ${{ secrets.NORTHFLANK_PROJECT_ID }}
          NORTHFLANK_SERVICE_ID: ${{ secrets.NORTHFLANK_SERVICE_ID }}
          NORTHFLANK_JOB_ID: ${{ secrets.NORTHFLANK_JOB_ID }}
          ROLLBACK_REPOSITORY: ${{ github.repository }}
          ROLLBACK_VERSION: ${{ github.ref_name }}
          ROLLBACK_COMMIT: ${{ github.sha }}
          GH_TOKEN: ${{ github.token }}
        run: |
          set -euo pipefail
          node scripts/northflank-deploy.mjs rollback | tee "${RUNNER_TEMP}/rollback-output.txt"

      # As in deploy, with checks full and the version rolled back to as persist_from, fixed.
      - name: Smoke test
        id: smoke
        env:
          SMOKE_ORIGIN: ${{ secrets.SERVICE_PUBLIC_ORIGIN }}
          SMOKE_MCP_TOKEN: ${{ secrets.SMOKE_MCP_TOKEN }}
          SMOKE_CHECKS: full
          SMOKE_PERSIST_FROM: ${{ github.ref_name }}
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
          SUMMARY_MODE: rollback
          SUMMARY_VERSION: ${{ github.ref_name }}
          SUMMARY_ROLLED_BACK_FROM: ${{ inputs.rolled_back_from }}
          SUMMARY_STARTED_AT: ${{ steps.started.outputs.at }}
          SUMMARY_DEPLOY_OUTPUT: ${{ runner.temp }}/rollback-output.txt
          SUMMARY_CHECKS: full
          SUMMARY_SMOKE_EXIT: ${{ steps.smoke.outputs.exit }}
          SUMMARY_SMOKE_OUTPUT: ${{ runner.temp }}/smoke-output.txt
        run: node scripts/northflank-deploy.mjs summary
```

As values, for the tests (each step without its `name`):
- Step ids, in order: `[undefined, 'validate', 'started', 'precheck', 'login', 'rollback', 'smoke', 'summary']`. So the precheck is step 3, the sign-in step 4, the rollback step 5, the smoke step 6 and the summary step 7.
- Keys per step, sorted, without `name`: `['uses','with']`, then seven times `['env','id','run']`, except `started`, which is `['id','run']`.
- Step `started` is exactly TASK-24.4's `STARTED_STEP`.
- Step `login` is exactly the build jobs' `login` step without its name: `withoutName(stepOf('rollback', 'login'))` `deepEqual`s `withoutName(stepOf('build', 'login'))`, which is `{ id: 'login', env: { GH_TOKEN: E('github.token'), ACTOR: E('github.actor') }, run: 'set -euo pipefail\nprintf \'%s\' "${GH_TOKEN}" | docker login ghcr.io --username "${ACTOR}" --password-stdin\n' }`.
- `ROLLBACK_PRECHECK_STEP` = `{ id: 'precheck', env: { SMOKE_CHECKS: 'full', SMOKE_TOKEN_SET: E("secrets.SMOKE_MCP_TOKEN != ''") }, run: 'node scripts/northflank-deploy.mjs smoke-precheck' }`. Its `run` is a single-line PLAIN scalar. Its `SMOKE_CHECKS` is the plain string `full`, not an expression.
- `ROLLBACK_STEP` = `{ id: 'rollback', env: { NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'), NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'), NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'), NORTHFLANK_JOB_ID: E('secrets.NORTHFLANK_JOB_ID'), ROLLBACK_REPOSITORY: E('github.repository'), ROLLBACK_VERSION: E('github.ref_name'), ROLLBACK_COMMIT: E('github.sha'), GH_TOKEN: E('github.token') }, run: 'set -euo pipefail\nnode scripts/northflank-deploy.mjs rollback | tee "${RUNNER_TEMP}/rollback-output.txt"\n' }`. It has no `NORTHFLANK_API_URL` (the script's default is used) and no `DEPLOY_IMAGE` or `DEPLOY_DIGEST`.
- `ROLLBACK_SMOKE_STEP` = `{ id: 'smoke', env: { SMOKE_ORIGIN: E('secrets.SERVICE_PUBLIC_ORIGIN'), SMOKE_MCP_TOKEN: E('secrets.SMOKE_MCP_TOKEN'), SMOKE_CHECKS: 'full', SMOKE_PERSIST_FROM: E('github.ref_name'), SMOKE_VERSION: E('github.ref_name'), SMOKE_RUN_ID: E('github.run_id') }, run: <SMOKE_STEP.run, the same string> }`.
- `ROLLBACK_SUMMARY_STEP` = `{ id: 'summary', env: { SUMMARY_MODE: 'rollback', SUMMARY_VERSION: E('github.ref_name'), SUMMARY_ROLLED_BACK_FROM: E('inputs.rolled_back_from'), SUMMARY_STARTED_AT: E('steps.started.outputs.at'), SUMMARY_DEPLOY_OUTPUT: '${{ runner.temp }}/rollback-output.txt', SUMMARY_CHECKS: 'full', SUMMARY_SMOKE_EXIT: E('steps.smoke.outputs.exit'), SUMMARY_SMOKE_OUTPUT: '${{ runner.temp }}/smoke-output.txt' }, run: 'node scripts/northflank-deploy.mjs summary' }`. Its `run` is a single-line PLAIN scalar. `SUMMARY_MODE` and `SUMMARY_CHECKS` are plain strings.
- No step after the validation has `if`, `continue-on-error`, `shell`, `working-directory`, `timeout-minutes`, `uses` or `with`.

What each step does:
- **started, precheck.** As in `deploy` (S4), except that `SMOKE_CHECKS` is fixed to `full`. Spec 4.1 fixes the rollback's checks as full, not the input. So a rollback with no smoke token fails at the precheck, before the sign-in and before any registry or Northflank call, and never falls back to basic.
- **login.** The spec's registry sign-in (`packages: read`, "the registry sign-in that oci:// needs"), identical to the build jobs'. The run token goes to `docker login` on stdin, never on the command line (C9). `docker login` stores the credentials in the runner's Docker config, and `gh attestation verify oci://…` reads the image's manifest with them through the Docker credential keychain. A failed sign-in fails the job before the rollback step, so nothing changes.
- **rollback.** Runs mode `rollback` (Part B).
  - The run's ref is the tag of the version it goes back to. `ROLLBACK_VERSION` is that tag's name and `ROLLBACK_COMMIT` is `github.sha`, its commit, which `validate` has checked equals `expected_commit`. `ROLLBACK_REPOSITORY` is `owner/repo` as GitHub gives it: the `--repo` value of Milestone 1's command, not lower-cased.
  - `GH_TOKEN` is the run's own token, with this job's `contents`, `packages` and `attestations` read. It is for `gh attestation verify`, which reads the attestation from GitHub's attestation store; the attestation is not in the registry (`push-to-registry: false`).
  - The pipeline runs under `set -euo pipefail`: the script's exit 1 fails the step and the job, and the smoke and summary steps do not run. `tee` keeps stdout in `$RUNNER_TEMP/rollback-output.txt`. Stderr goes to the log only.
- **smoke.** S6's invocation, with the same six names. `SMOKE_CHECKS` is `full`. `SMOKE_PERSIST_FROM` is the version rolled back to, the run's tag (spec 4.1: "persist_from: <the version rolled back to>"). It never reads the `checks` or `persist_from` input.
- **summary.** TASK-24.3's mode `summary` with `SUMMARY_MODE=rollback`. Its digests come from the rollback step's two C7 lines (C43), and its schema state from `git show refs/tags/<rolled_back_from>:shared/migrations/meta/_journal.json`. `SUMMARY_ROLLED_BACK_FROM` is the `rolled_back_from` input, through `env` only, already validated by step 1 (`input-rolled-back-from` requires a version tag in mode `rollback`).

**R5. The GHCR sign-in, for `gh` only.**
- The rollback job signs in to GHCR as the spec says (`packages: read`, "the registry sign-in that oci:// needs"), with the `login` step, which is exactly the build jobs' `login` step (R4). It comes after the precheck and before the rollback step.
- `gh attestation verify oci://…` reads the image's manifest with those credentials, through the Docker credential keychain.
- The script's own registry reads (C40: token endpoint, manifest, blob) stay anonymous. They never read the Docker config, and they send no GitHub token to the registry. What the rollback trusts is the sha256 of the bytes, the label in the hashed config and the attestation, never the registry's answer or identity, so authenticating these reads would add nothing. The package is public (Milestone 1's notes).
- If the package is ever made private, the script refuses at `registry-token` or `registry-manifest (HTTP 401)` before any change. That costs availability only, and the line says where it stopped.
- `docker login` now appears 3 times in the text, once in each `login` step (push-build, build, rollback), each with `--password-stdin`, so C9's test still passes.

**R6. What the job never does.**
- No `crane`, `skopeo` or `gh` command and no `manifest` in any `run` of the job. The only `docker` in the job is the `login` step's `docker login`. The attestation is verified inside the script (C41), so the file's `gh attestation verify` line still appears exactly twice, in the two build jobs (C12 unchanged).
- No `needs.build`, and no `inputs.checks` or `inputs.persist_from` outside step 1.
- No migration: the script makes none (C43).

**R7. Secrets, tokens and inputs.**
- `secrets.` now appears 17 times: TASK-24.4's ten, plus these seven, each exactly as written:

| Path | Value |
|---|---|
| `jobs.rollback.steps.3.env.SMOKE_TOKEN_SET` | `E("secrets.SMOKE_MCP_TOKEN != ''")` |
| `jobs.rollback.steps.5.env.NORTHFLANK_API_TOKEN` | `E('secrets.NORTHFLANK_API_TOKEN')` |
| `jobs.rollback.steps.5.env.NORTHFLANK_PROJECT_ID` | `E('secrets.NORTHFLANK_PROJECT_ID')` |
| `jobs.rollback.steps.5.env.NORTHFLANK_SERVICE_ID` | `E('secrets.NORTHFLANK_SERVICE_ID')` |
| `jobs.rollback.steps.5.env.NORTHFLANK_JOB_ID` | `E('secrets.NORTHFLANK_JOB_ID')` |
| `jobs.rollback.steps.6.env.SMOKE_ORIGIN` | `E('secrets.SERVICE_PUBLIC_ORIGIN')` |
| `jobs.rollback.steps.6.env.SMOKE_MCP_TOKEN` | `E('secrets.SMOKE_MCP_TOKEN')` |

  The multiset of names: `SMOKE_MCP_TOKEN` ×6, `SERVICE_PUBLIC_ORIGIN` ×3, and each of the four `NORTHFLANK_*` ×2.
- `github.token` now appears 7 times: the five of C14e, plus `jobs.rollback.steps.4.env.GH_TOKEN` (the sign-in) and `jobs.rollback.steps.5.env.GH_TOKEN` (the rollback step).
- Token-named keys (C14e's walk, besides `GH_TOKEN` and `id-token`): TASK-24.4's five, plus `jobs.rollback.steps.3.env.SMOKE_TOKEN_SET`, `jobs.rollback.steps.5.env.NORTHFLANK_API_TOKEN` and `jobs.rollback.steps.6.env.SMOKE_MCP_TOKEN`.
- `inputs.`: besides the `if` values and the validation steps, S8's eight env values plus one: `jobs.rollback.steps.7.env.SUMMARY_ROLLED_BACK_FROM` = `E('inputs.rolled_back_from')`.
- `docker login`: 3 times (R5).
- In document order, the `SMOKE_CHECKS` values are `[E('inputs.checks') ×4, 'full', 'full']` and the `SUMMARY_CHECKS` values are `[E('inputs.checks'), E('inputs.checks'), 'full']`. The only string value holding `basic` is still `on.workflow_dispatch.inputs.checks.options.0`.
- `scripts/northflank-deploy.mjs` appears 8 times, all in `run` values:
  - the precheck run 3 times;
  - the summary run 3 times;
  - the deploy run once;
  - the rollback run once.

  `shared/scripts/smoke-live.mjs` appears 3 times, once in each smoke step. `scripts/release-validate.mjs` stays at 6 and `vars.` stays at 6. No comment names a script path, `secrets.`, `vars.`, `github.token` or `GITHUB_TOKEN` (S12).
- No run holds an expression (C14c). Every `env` key is a step's.

**R8. The file's comments (not pinned).**
- The header comment's "The steps that roll back, pause, restart and read logs are not built yet: those jobs stop with an error after their first steps" becomes "The steps that pause, restart and read logs are not built yet: that job stops with an error after its first steps".
- The header comment adds that a rollback, on the tag of the version it goes back to, verifies that version's image and deploys it by its digest, then smoke-tests and writes its summary.
- The build jobs' "The same verification a rollback runs" stays true: C41 runs the same command.

## Part B: the `rollback` mode of `scripts/northflank-deploy.mjs`

**C36. What this changes in the earlier contracts, and nothing else.**
- C1:
  - The script may also import `node:crypto` (`createHash`). It uses it only to hash the registry bytes. The globals `TextDecoder` and `URL` are used too; both are in Node 20.
  - Add `readRollbackConfig`, `resolveImage`, `verifyAttestation` and `rollback` to the functions whose outside effects come only through `deps`. `AbortSignal.timeout` stays the one exception, for the registry requests too.
- C2:
  - The accepted words are now `deploy`, `summary`, `smoke-precheck` and `rollback`. Anything else still fails `usage`.
  - `realDeps` gains `gh: (args) => new Promise((resolve) => execFile('gh', args, { encoding: 'utf8', maxBuffer: MAX_INPUT_CHARS, timeout: GH_TIMEOUT_MS, windowsHide: true, env: ghEnv(process.env) }, (error) => resolve({ status: error ? (Number.isInteger(error.code) ? error.code : 1) : 0 }))))`.
  - No shell. gh's stdout and stderr are never read, kept or printed. A gh that times out, is killed, overflows the buffer or is missing resolves to a status that is not 0.
- C3: `main` calls `rollback(env, deps)` for `rollback`. It resolves to 0 when the mode passed and 1 otherwise, and never rejects. `deploy`, `summary` and `smokePrecheck` and their `deps` checks are unchanged. `deploy` never needs `gh`.
- C5:
  - The registry requests (C39, C40) are not Northflank requests. They use C39's headers and answer rules, not C5's `Authorization`, `Accept` or JSON `data` rule.
  - Every Northflank request of mode `rollback` follows C5 exactly, as in `deploy`.
- C9: the new steps' failure lines take the suffix `; service not changed` (C44). `failureLine`'s default already gives it.
- C12: `STEPS` gains `'registry-token'`, `'registry-manifest'`, `'registry-config'` and `'attestation'`, appended in that order after `'smoke-precheck'`. Every earlier entry and constant is unchanged.
- TASK-24.1's C2 list of later words now lacks `rollback` and `smoke`. `pause`, `restart` and `logs` are still to come.
- The file's header comment names the mode, its env names and its exit codes. It also says the rollback trusts no tag or label alone: the digest it deploys is the one whose bytes it hashed and whose attestation `gh` verified.

**C37. New exports.**
- Constants:
  - `REGISTRY_URL = 'https://ghcr.io'`. It is fixed: no env name can change it.
  - `MAX_REGISTRY_BYTES = 4194304`
  - `GH_ATTEMPTS = 3`
  - `GH_RETRY_MS = 10000`
  - `GH_TIMEOUT_MS = 60000`
  - `REVISION_LABEL = 'org.opencontainers.image.revision'`
  - `MANIFEST_TYPES` frozen `['application/vnd.oci.image.manifest.v1+json', 'application/vnd.docker.distribution.manifest.v2+json']`
  - `INDEX_TYPES` frozen `['application/vnd.oci.image.index.v1+json', 'application/vnd.docker.distribution.manifest.list.v2+json']`
  - `CONFIG_TYPES` frozen `['application/vnd.oci.image.config.v1+json', 'application/vnd.docker.container.image.v1+json']`
  - `MANIFEST_ACCEPT = [...MANIFEST_TYPES, ...INDEX_TYPES].join(', ')`
  - `CONFIG_ACCEPT = CONFIG_TYPES.join(', ')`
- `readRollbackConfig(env)` returns `{ ok: true, config }` or `{ ok: false, name }`. It never throws.
  - `config` is `{ token, projectId, serviceId, jobId, apiUrl, repository, image, version, commit }`.
  - `GH_TOKEN` is checked but not kept in `config`: the script never uses it. `gh` reads it from its own environment.
- `resolveImage(config, deps)` makes C39 and C40 and prints their lines. It resolves to `{ ok: true, digest }` or `{ ok: false, step, detail }`, and never rejects.
- `verifyAttestation(config, digest, deps)` runs C41 and prints its lines. It resolves to `{ ok: true, attempts }` or `{ ok: false, step: 'attestation', detail: 'refused' }`, or to `{ ok: false, step: 'error', detail: null }` on a throw. It never rejects.
- `ghEnv(env)` returns a new plain object holding every own enumerable key of `env` whose value is a string and whose name does not match `/^NORTHFLANK_/i`. It does not change `env`. It never throws: for a non-object `env` it returns `{}`. So `gh` gets `GH_TOKEN`, `PATH`, `HOME` and the runner's other variables, and never a Northflank secret.
- `rollback(env, deps)` is as C38 says.
- None of these functions, except `rollback`, prints the final failure line (A2).

**C38. `rollback(env, deps)`, in this order.**
1. It checks that each of `fetch`, `now`, `sleep`, `out`, `err` and `gh` is a function. If one is not, it fails `error` before reading the env and before any call (A1).
2. `readRollbackConfig` (C39's table). The first failing name fails `config (<NAME>)`, before any call.
3. `resolveImage`: the registry token, then the manifest (the version's tag, resolved once, to the digest `D`), then the config blob and the revision label.
4. `verifyAttestation(config, D, deps)`.
5. Only then, `readState(deployConfig, deps)` (C6), where `deployConfig = { token, projectId, serviceId, jobId, apiUrl, image, digest: D }`, with `image` from C39 (the image of the version rolled back to).
6. The active-run refusal (C7): with `k > 0` active runs it fails `migration-active (<k>)`, with no write call and no digest line.
7. The two C7 lines, exactly, in this order: `northflank-deploy: previous digest: <the service's current digest>`, then `northflank-deploy: new digest: <D>`.
8. No migration: no POST to the job's runs URL, and no GET of a run.
9. `runRollout(deployConfig, deps)` (C14 to C16): the image change to `<image>@<D>`, the resume, the rollout polls.
10. `northflank-deploy: rollback passed` to `deps.out`. It resolves to `{ ok: true, step: null, detail: null }`.

- A failure at any step prints the one C44 line and resolves to `{ ok: false, step, detail }`. Any throw becomes `{ ok: false, step: 'error', detail: null }`, with the `error` line. It never rejects.
- So no Northflank request (no URL under `apiUrl`) is made before `attestation verified` is printed. No `gh` call is made before the label check passes.
- `D` is the one digest of C39 step 2. It is used for the blob, the `gh` subject, the new-digest line, the PATCH and the rollout check. The tag is never resolved again, and no other digest is ever used.
- When the service already runs `<image>@<D>` (a rollback run again), the rollback goes on as usual. The PATCH sets the same image.

**C39. The env, and how the image name is made.** Checked in this order. The first that fails stops the run with `config (<NAME>)`, before any call. Values are used as given, with no trimming. Unset or `undefined` counts as `''`, and a value that is not a string is invalid. `DEPLOY_IMAGE`, `DEPLOY_DIGEST`, `SMOKE_*` and `SUMMARY_*` are never read.

| Name | Rule |
|---|---|
| `NORTHFLANK_API_TOKEN` | C4's |
| `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `NORTHFLANK_JOB_ID` | C4's |
| `ROLLBACK_REPOSITORY` | `^[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9._-]{1,100}$`, and the part after `/` is neither `.` nor `..` |
| `ROLLBACK_VERSION` | `^v[0-9]+\.[0-9]+\.[0-9]+$` |
| `ROLLBACK_COMMIT` | `^[0-9a-f]{40}$` |
| `GH_TOKEN` | C4's token rule: 1 to 4096 characters, each in 0x21 to 0x7e |
| `NORTHFLANK_API_URL` | C4's (optional; `''` or unset means `DEFAULT_API_URL`) |

- **The image name.** `image = 'ghcr.io/' + <the part of ROLLBACK_REPOSITORY before '/'>.toLowerCase() + '/media-mcp'`. This is exactly how the build jobs make it (`tr '[:upper:]' '[:lower:]'` on `github.repository_owner`, which is that same part). It must then match C4's `DEPLOY_IMAGE` rule, `^ghcr\.io/[a-z0-9][a-z0-9-]{0,38}/media-mcp$`, or the run fails `config (ROLLBACK_REPOSITORY)`. The owner comes from `ROLLBACK_REPOSITORY` and not from a second name, so the image's owner and the `--repo` owner cannot disagree.
- `repository` is `ROLLBACK_REPOSITORY` as given, case kept, for `--repo` and `--signer-workflow`.
- Refused examples:
  - `ROLLBACK_REPOSITORY`: `''`, `owner`, `owner/`, `-owner/repo`, `owner/repo/x`, `owner/..`, `ow ner/repo`, or an owner of 40 characters.
  - `ROLLBACK_VERSION`: `1.4.0`, `v1.4`, `v1.4.0-rc1`, `refs/tags/v1.4.0`, `v1.4.0\n`, or `v1.4.0;zzmark`.
  - `ROLLBACK_COMMIT`: 39 hex, upper-case hex, or 64 hex.
  - `GH_TOKEN`: `''`, or a value holding a space.

**C40. The registry: the tag resolved once, then the config blob (`resolveImage`).** `O` is the lower-case owner and `R = REGISTRY_URL + '/v2/' + O + '/media-mcp'`.

- **Requests.** Every request is `deps.fetch(url, init)`, awaited, one at a time, with `init = { method: 'GET', headers, redirect, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }` and no body.
- **Network.** An answer counts as `network` when `fetch` throws or rejects, or answers without an integer `status` from 100 to 599.
- **Bad status.** A status not accepted for that call gives `HTTP <n>`, and that body is never read.
- **Reading the bytes.** "The bytes" of an answer means `await response.arrayBuffer()`, read once. The result must be an ArrayBuffer (`Object.prototype.toString.call(x) === '[object ArrayBuffer]'`) of 1 to `MAX_REGISTRY_BYTES` bytes. Otherwise, or when it rejects or throws, the detail is `body`.
- **Hashing and decoding.** `sha256(bytes)` is `'sha256:' + createHash('sha256').update(new Uint8Array(bytes)).digest('hex')`. Decoding is `new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)` followed by `JSON.parse`. A throw there gives `body`. So does a parsed value that is not an object (A3).

1. **Registry token** (step `registry-token`).
   - GET `https://ghcr.io/token?scope=repository:<O>/media-mcp:pull&service=ghcr.io`, exactly that string.
   - Headers exactly `{ Accept: 'application/json' }`. No `Authorization`: the pull is anonymous (R5). `redirect: 'error'`.
   - Accepts 200 only.
   - The body is read once with `text()` and parsed with `JSON.parse`. It must be an object with a string `token` matching `^[\x21-\x7e]{1,8192}$`. Otherwise, or when `text()` rejects, the detail is `body`. No other field is read.
   - Prints `northflank-deploy: registry token: HTTP 200`.
2. **Manifest: the version's tag, resolved once** (step `registry-manifest`).
   - GET `R + '/manifests/' + <ROLLBACK_VERSION>`.
   - Headers exactly `{ Authorization: 'Bearer <registry token>', Accept: MANIFEST_ACCEPT }`. `redirect: 'error'`.
   - Accepts 200 only. Then, in this order:
     1. `response.headers.get('Docker-Content-Digest')` must be a string matching `^sha256:[0-9a-f]{64}$`. Otherwise, or when `headers` or `get` is missing or throws, the detail is `digest`. This is `D`.
     2. The bytes, as above (`body`).
     3. `sha256(bytes)` must equal `D`, or `digest`. So the digest is both the header and the hash of what was received.
     4. Decode and parse (`body`).
     5. If the object has an own `manifests` key, or its `mediaType` is one of `INDEX_TYPES`, the detail is `index`. The build makes a single manifest (`--provenance=false --sbom=false`), and an index is refused.
     6. All of these must hold, or `body`: `schemaVersion === 2`; `mediaType` is one of `MANIFEST_TYPES`; `config` is an object whose `mediaType` is one of `CONFIG_TYPES` and whose `digest` matches `^sha256:[0-9a-f]{64}$` (call it `C`); and `layers` is an array.
   - The `Content-Type` header is not read.
   - Prints `northflank-deploy: registry manifest: HTTP 200, digest <D>`.
3. **Config blob** (step `registry-config`).
   - GET `R + '/blobs/' + C`.
   - Headers exactly `{ Authorization: 'Bearer <registry token>', Accept: CONFIG_ACCEPT }`. `redirect: 'manual'`, since GHCR answers a blob GET with a redirect to its storage.
   - On 200, its bytes are read.
   - On 301, 302, 303, 307 or 308, `response.headers.get('Location')` must be a string that `new URL(<it>)` parses (no base, so a relative Location fails), with `protocol === 'https:'`, `username === ''` and `password === ''`. Otherwise, or on a throw, the detail is `redirect`.
     - Then exactly one more GET to that URL's `href`, with headers exactly `{ Accept: CONFIG_ACCEPT }` (no `Authorization`: the registry token never leaves `ghcr.io`), `redirect: 'error'` and the timeout signal.
     - It accepts 200 only: another status gives `HTTP <n>`, and a network failure `network`.
     - The first answer's body is never read.
   - Any other first status gives `HTTP <n>`.
   - Then, on the bytes read:
     1. `sha256(bytes)` must equal `C`, or `digest`.
     2. Decode and parse (`body`).
     3. The label: `config` (the parsed object's own key) is an object, its own `Labels` is an object, and `Labels[REVISION_LABEL]` (own key) is a string exactly equal to `ROLLBACK_COMMIT`. Otherwise the detail is `label`. This covers a missing `config`, `Labels` that is `null`, a missing label, another commit, upper-case hex, and a trailing newline.
   - Prints `northflank-deploy: registry config: HTTP 200, revision matches`.
- The label is checked before the attestation. It is never enough alone: C41 still runs. A label that does not match refuses with no `gh` call.
- No registry request is retried. The registry token, the manifest and config fields, the label's value, the `Location`, any URL, the owner, the repository and the version are never printed.

**C41. The attestation (`verifyAttestation`, step `attestation`).**
- The argument list, exactly these 11 strings in this order. It is Milestone 1's command (`release.yml`'s verify line) word for word, with `IMAGE` = `image`, `DIGEST` = `D`, `GITHUB_REPOSITORY` = `repository`, `SOURCE_REF` = `refs/tags/<version>` and `SOURCE_DIGEST` = `commit`:

  `['attestation', 'verify', 'oci://<image>@<D>', '--repo', '<repository>', '--signer-workflow', '<repository>/.github/workflows/release.yml', '--source-ref', 'refs/tags/<version>', '--source-digest', '<commit>']`

- Up to `GH_ATTEMPTS` (3) attempts. Each is `await deps.gh(args)`, with a fresh copy of the same list.
  - An attempt passes only when it resolves to an object whose `status` is exactly the number `0`.
  - Anything else fails the attempt: a rejection, a throw, a non-object, a `status` of `1`, `'0'` or missing.
  - On a pass it prints `northflank-deploy: attestation verified` and resolves to `{ ok: true, attempts: n }`.
  - On a failed attempt it prints `northflank-deploy: attestation verify: attempt <n> failed`. Then, if `n < 3`, it calls `await deps.sleep(GH_RETRY_MS)`.
  - After the third failed attempt it resolves to `{ ok: false, step: 'attestation', detail: 'refused' }`.
- **Why it retries** (decided): it uses the same three tries, 10 s apart, as the build jobs' verification. A rollback's attestation is old, so the wait is not for it to appear. It is for a passing moment in GitHub's attestation API or the Sigstore trust root download, during an incident, when a refused rollback costs most. A retry cannot weaken the check: every attempt is the whole verification of the same digest with the same flags. A forged or mismatched image costs 20 s more before the same refusal.
- gh's output is never printed, and the arguments are never printed either.

**C42. The `deps` member `gh`.** `gh(args)` resolves to `{ status }` or rejects. The tests inject a recording fake (C46). `realDeps.gh` is C36's: no shell, the `ghEnv` environment, a 60 s timeout, and its output discarded.

**C43. After the verification.**
- **The read calls** are C6's, unchanged, with `deployConfig`. The service's `imagePath` must be `<image>@sha256:<64 hex>`. The image is that of the version rolled back to, the same repository the failed version used.
- **The active-run refusal applies** (decided: the stricter reading). The spec lists steps 3.3 and 3.5 of deploy, not 3.2, but a migration run still active means the database's schema is changing. D13's promise (the older image accepts the schema the later migrations left) holds only for a schema that has settled. A rollback during a running migration could start the older image on a half-migrated database.
  - The refusal costs availability only. The Release Engineer runs the rollback again once the run has concluded.
  - It is rare: a deploy whose migration failed or timed out never changed the service, and a deploy that changed the service had a migration that passed.
- **The two digest lines** are C7's exact lines, so `parseDigests` (C24) reads them from `rollback-output.txt`: previous = the service's current digest, new = `D`.
- **No migration.** There is no `runMigration` call, no POST to `…/jobs/<j>/runs`, and no GET of a run.
- **Then `runRollout`** (C14 to C16), unchanged: the PATCH body `{"deployment":{"external":{"imagePath":"<image>@<D>"}}}`, the resume (2xx or 409), and the polls that need `imagePath === <image>@<D>`.
- After a failed deploy, the service may be on the failed image and paused (Milestone 2 notes). The PATCH and the resume take it back to `D` and running.

**C44. Output.** Everything in C9, C17 and A2 still holds.
- Progress lines to `deps.out`, in this order, each with the `northflank-deploy: ` prefix:
  1. `registry token: HTTP 200`
  2. `registry manifest: HTTP 200, digest sha256:<D hex>`
  3. `registry config: HTTP 200, revision matches`
  4. zero to two `attestation verify: attempt <n> failed`, then `attestation verified`
  5. C6's three lines
  6. C7's two digest lines
  7. C17's lines from `service image set: HTTP 200` to `rollout completed`
  8. `rollback passed`
- Failure lines, one to `deps.err`, nothing after it:

| Step | Details | Suffix |
|---|---|---|
| `config` | the env name | `; service not changed` |
| `registry-token` | `HTTP <n>`, `network`, `body` | `; service not changed` |
| `registry-manifest` | `HTTP <n>`, `network`, `digest`, `body`, `index` | `; service not changed` |
| `registry-config` | `HTTP <n>`, `network`, `redirect`, `body`, `digest`, `label` | `; service not changed` |
| `attestation` | `refused` | `; service not changed` |
| `read-service`, `read-job`, `read-job-runs`, `migration-active` | as C9 | `; service not changed` |
| `service-update`, `service-resume`, `rollout-poll`, `rollout` | as C17 | as C17 |

  For example: `northflank-deploy: failed: attestation (refused); service not changed`. `error` stays exactly `northflank-deploy: failed: error`.
- The no-value rule now also covers the registry and `gh`. Never printed:
  - the registry token;
  - any registry answer's body or header, or any part of one (a manifest or config field, an annotation, a layer digest, `C`);
  - the label's value;
  - the `Location` or any URL;
  - the owner, the image, the repository, the version or the commit;
  - `GH_TOKEN`;
  - gh's arguments or output;
  - a thrown message.

  Only fixed words, env names, HTTP codes, attempt numbers, `D`, the previous digest, enum statuses, seconds and counts are printed. `D` and the previous digest are validated to the digest pattern.

**C45. Exit codes.** `main(['rollback'], env, deps)` resolves to 0 only after `rollback passed`, and 1 otherwise. `main(['rollback', 'x'], …)` fails `usage` with no env read.

**C46. How the tests drive it.** These extend C10, C18 and C30's harness.

**Reference env.**
- C10's `NORTHFLANK_API_TOKEN`, `NORTHFLANK_PROJECT_ID`, `NORTHFLANK_SERVICE_ID`, `NORTHFLANK_JOB_ID` and `NORTHFLANK_API_URL`.
- `ROLLBACK_REPOSITORY=ZzMark-Owner-5/zzmark-repo-46`, so the image is `ghcr.io/zzmark-owner-5/media-mcp`, C10's image, and the owner is lower-cased.
- `ROLLBACK_VERSION=v1.4.0`, `ROLLBACK_COMMIT=0123456789abcdef0123456789abcdef01234567`, `GH_TOKEN=zzmark-gh-49`.
- Names that must never be read, set to markers: `DEPLOY_IMAGE=ghcr.io/zzmark-other-48/media-mcp`, `DEPLOY_DIGEST=sha256:` + `f`×64, `SMOKE_MCP_TOKEN=zzmark-smoke-21` and `SUMMARY_MODE=zzmark-summary-30`.
- The env is a `Proxy` recording keys, as C30's. The recorded keys must be a subset of C39's nine names.

**No-leak assertion.** In every case, no `out` or `err` line, result or exit code matches `/zzmark/i`. It is case-insensitive, because the owner holds `ZzMark`.

**Reference registry, built inline.**
- `CONFIG_TEXT` = `JSON.stringify({ architecture: 'amd64', os: 'linux', config: { Labels: { 'org.opencontainers.image.revision': COMMIT, 'org.opencontainers.image.source': 'https://zzmark-source-42.example' }, Env: ['ZZMARK=zzmark-env-43'] }, rootfs: { type: 'layers', diff_ids: [] } })`.
- `C = sha256(CONFIG_TEXT)`.
- `MANIFEST_TEXT` = `JSON.stringify({ schemaVersion: 2, mediaType: 'application/vnd.oci.image.manifest.v1+json', config: { mediaType: 'application/vnd.oci.image.config.v1+json', digest: C, size: <bytes> }, layers: [{ mediaType: 'application/vnd.oci.image.layer.v1.tar+gzip', digest: 'sha256:' + 'e'.repeat(64), size: 1 }], annotations: { 'zzmark-annotation-41': 'zzmark-41' } })`.
- `D = sha256(MANIFEST_TEXT)`. Each hash is computed in the test with `node:crypto`.
- Answers:
  - token: `{"token":"zzmark-registry-40","expires_in":300}`, status 200;
  - manifest: a `Response` of `MANIFEST_TEXT`'s bytes, status 200, `Headers` `Docker-Content-Digest: D` and `Content-Type: application/vnd.oci.image.manifest.v1+json`;
  - blob: status 307 with `Location: https://zzmark-blobs-44.example/ghcr1/blobs/<C>?sig=zzmark-sig-45` (already in `href` form), body `zzmark-redirect-50`;
  - Location URL: status 200, `CONFIG_TEXT`'s bytes.
- Every error body carries a marker, such as `{"errors":[{"code":"MANIFEST_UNKNOWN","message":"zzmark-error-51"}]}`.
- A variant answers the blob directly with 200 (no redirect) and passes.
- A variant uses the Docker v2 types (`application/vnd.docker.distribution.manifest.v2+json` with config `application/vnd.docker.container.image.v1+json`) and passes.

**Fake `gh`.**
- It records a copy of `args` in the shared ordered log, with `fetch`, `out` and `err`.
- It models the attestation store: a list of entries `{ digest, repo, signer, sourceRef, sourceDigest }`. It resolves `{ status: 0 }` only when `args[0..1]` are `attestation verify`, `args[2]` is `oci://ghcr.io/zzmark-owner-5/media-mcp@<entry.digest>`, and the flags `--repo`, `--signer-workflow`, `--source-ref` and `--source-digest` each hold the entry's value. Otherwise it resolves `{ status: 1 }`.
- The reference store holds one entry: `{ digest: D, repo: 'ZzMark-Owner-5/zzmark-repo-46', signer: 'ZzMark-Owner-5/zzmark-repo-46/.github/workflows/release.yml', sourceRef: 'refs/tags/v1.4.0', sourceDigest: COMMIT }`.
- Variants: a fixed sequence of answers, a rejection, `{ status: '0' }`, `{}` and `null`.

**Milestone 1's command, compared.**
- The test reads `.github/workflows/release.yml` with the `yaml` package and takes the `build` job's `verify` step's trimmed run line that starts with `gh attestation verify `.
- It splits that line on single spaces and strips one pair of surrounding double quotes from each word. It substitutes `${IMAGE}` → `ghcr.io/zzmark-owner-5/media-mcp`, `${DIGEST}` → `D`, `${GITHUB_REPOSITORY}` → `ZzMark-Owner-5/zzmark-repo-46`, `${SOURCE_REF}` → `refs/tags/v1.4.0` and `${SOURCE_DIGEST}` → `COMMIT`, and drops the first word, `gh`.
- Every recorded `gh` call's `args` must `deepEqual` the result. The test also states the 11-string list of C41 literally.

**The reference run (criteria 1 and 3).** `rollback(env, deps)` resolves to `{ ok: true, step: null, detail: null }`, and `main(['rollback'], …)` resolves to 0.
- Log, in order:
  1. GET token
  2. GET manifest
  3. GET blob
  4. GET Location URL
  5. gh (once)
  6. GET service
  7. GET job
  8. GET runs `?per_page=100`
  9. GET runs `…&cursor=zzmarkcursor000000000001`
  10. PATCH `…/services/deployment/zzmark-service-3`
  11. POST `…/services/zzmark-service-3/resume`
  12. GET service, three times
- The C18 answers have every `b`×64 replaced by `D`'s hex: the PATCH answer and the three polls. The PATCH's parsed body `deepEqual`s `{ deployment: { external: { imagePath: 'ghcr.io/zzmark-owner-5/media-mcp@' + D } } }`.
- `sleep` is called with three 10000s, from the rollout only.
- No request URL ends in `/runs` or holds `/runs/` with method POST, and no GET of a run is made: there is no migration. No checks or build call: every request is one of the above.
- `out` lines, exactly, each with the prefix:
  1. `registry token: HTTP 200`
  2. `registry manifest: HTTP 200, digest <D>`
  3. `registry config: HTTP 200, revision matches`
  4. `attestation verified`
  5. `read service: HTTP 200, deployment COMPLETED`
  6. `read job: HTTP 200`
  7. `read job runs: HTTP 200, pages 2, runs 3, active 0`
  8. `previous digest: sha256:` + `a`×64
  9. `new digest: <D>`
  10. `service image set: HTTP 200`
  11. `service resume: HTTP 200`
  12. `rollout: PENDING, 10 s`
  13. `rollout: IN_PROGRESS, 20 s`
  14. `rollout: COMPLETED, 30 s`
  15. `rollout completed`
  16. `rollback passed`
- Nothing goes to `err`.
- `parseDigests(<the out lines joined with \n>)` gives `{ previous: 'sha256:' + 'a'×64, next: D }`.
- Request headers:
  - the token request has no `Authorization`;
  - the manifest and blob requests have `Authorization: 'Bearer zzmark-registry-40'` and exactly `MANIFEST_ACCEPT` and `CONFIG_ACCEPT`;
  - the Location request has no `Authorization`;
  - `init.redirect` is `'error'`, `'error'`, `'manual'` and `'error'` for the four registry requests;
  - every Northflank request has C5's headers with `zzmark-token-1`.
- Order: the first Northflank request comes after the `attestation verified` line and after the `gh` call. The `gh` call comes after the `registry config` line.

**P8's refusals (criteria 1 and 2).** In each case:
- no request under `https://zzmark-origin-6.example/v1` (no Northflank call at all);
- no `previous digest` or `new digest` line;
- `main` resolves to 1;
- the exact final `err` line ends `; service not changed`.

The cases:
1. **No attestation**: an empty store. `gh` is called 3 times, each with the exact list. `sleep` gets `[10000, 10000]`. The out lines are the three registry lines and `attestation verify: attempt 1 failed`, `… attempt 2 failed`, `… attempt 3 failed`. It fails `attestation (refused)`.
2. **An attestation from another workflow or ref**: a store whose one entry differs from the reference in exactly one field. The variants are `signer` `ZzMark-Owner-5/zzmark-repo-46/.github/workflows/zzmark-other.yml`; `sourceRef` `refs/heads/batch/zzmark-47`; `sourceRef` `refs/tags/v1.5.0`; `sourceDigest` `f`×40; and `repo` `ZzMark-Owner-5/zzmark-fork-52`. Each fails `attestation (refused)`, and the recorded `args` are exactly the expected list: the script asked for `release.yml` on `refs/tags/v1.4.0` at `COMMIT`.
3. **A mismatched label**: `CONFIG_TEXT` with the revision `f`×40, with `C` and `D` recomputed so every hash matches. It fails `registry-config (label)`, with **no `gh` call**. The variants fail the same way: the label missing, `Labels: null`, no `config` key, the commit in upper case, and the commit plus `\n`.
4. **A matching label without a valid attestation**: the reference registry with an empty store, as case 1. It fails `attestation (refused)` after 3 `gh` calls. The variants: `gh` rejecting each time; `gh` resolving `{ status: '0' }`, `{}` or `null`.
5. **A manifest whose bytes do not hash to the header's digest**: `Docker-Content-Digest` set to `sha256(MANIFEST_TEXT + ' ')`. It fails `registry-manifest (digest)`, with no blob request. The variants fail the same way: the header absent, upper-case hex, `sha512:` + 128 hex, and `D` + `\n`.
6. **A manifest index**: an OCI index `{ schemaVersion: 2, mediaType: 'application/vnd.oci.image.index.v1+json', manifests: [{ mediaType: 'application/vnd.oci.image.manifest.v1+json', digest: D, size: 1, platform: { architecture: 'amd64', os: 'linux' } }] }` with its true digest in the header. It fails `registry-manifest (index)`, with no blob request and no `gh` call. The variants: a Docker manifest list, and an object with `manifests` but no `mediaType`.
7. **A tag that does not resolve**: the manifest answers 404 with the marker body. It fails `registry-manifest (HTTP 404)`, and the body's `text()`/`arrayBuffer()` is never called. Also 401.

**Other registry cases.** Each fails with the detail shown, makes no Northflank call, and, for a failure before C41, makes no `gh` call.
- Token: 401 or 500 (`HTTP <n>`); a rejecting fetch (`network`); a body that is not JSON, `{}`, `{"token":""}`, or `{"token":"zz mark"}` (`body`).
- Manifest: a rejecting fetch (`network`); bytes that are not JSON but carry a matching header (`body`); `schemaVersion: 1`; `mediaType` missing or `text/plain`; `config.digest` `sha256:` + 63 hex; `config.mediaType` unknown; `layers` missing; `arrayBuffer` rejecting; a buffer of `MAX_REGISTRY_BYTES + 1` bytes; invalid UTF-8 bytes with a matching header (all `body`).
- Blob:
  - 404 or 500 (`HTTP <n>`); a rejecting fetch (`network`);
  - a 307 with no `Location`, `http://zzmark-blobs-44.example/x`, `/relative-zzmark`, or `https://u:zzmark@zzmark-blobs-44.example/x` (`redirect`);
  - the Location request answering 500 or 307 (`HTTP <n>`), or rejecting (`network`);
  - bytes that hash to another digest (`digest`); valid hash but not JSON (`body`).
- The Location request's recorded headers never hold `Authorization`.

**Retry.**
- `gh` answers `{ status: 1 }` and then `{ status: 0 }`: the out lines hold `attestation verify: attempt 1 failed` and then `attestation verified`; `sleep` gets one 10000 before any Northflank call; the run passes.
- Answers 1, 1, 0: passes on the third attempt.

**After the verification (criterion 3).**
- An active run on page 2 fails `migration-active (1); service not changed`, with no write call and no digest line.
- A read failure (service 500) fails `read-service (HTTP 500); service not changed`.
- A service `imagePath` of another image fails `read-service (image)`.
- The rollout cases take C17's lines: `FAILED` gives `rollout (FAILED); service changed`, and a PATCH of 500 gives `service-update (HTTP 500); service may have changed`, with no resume.
- In every rollback case, no POST to the job's runs URL and no GET of a run.

**Config.**
- Each C39 name missing, and each refused example, fails `config (<NAME>)` with no call at all (no `fetch`, no `gh`).
- `ROLLBACK_REPOSITORY=Media-Owner/x` gives the image `ghcr.io/media-owner/media-mcp` in the token scope and the manifest URL.

**Deps.** `gh` missing or not a function: `failed: error`, no env key read, no call. The same for each of the other five members.

**ghEnv.** `ghEnv({ PATH: '/bin', HOME: '/h', GH_TOKEN: 'zzmark-gh-49', NORTHFLANK_API_TOKEN: 'zzmark-token-1', NORTHFLANK_JOB_ID: 'zzmark-job-4', northflank_x: 'zzmark-53', N: 1 })` `deepEqual`s `{ PATH: '/bin', HOME: '/h', GH_TOKEN: 'zzmark-gh-49' }`. The input is unchanged. `ghEnv(null)` is `{}`.

**Command line**, spawned with a built-from-scratch env, never reaching the network or `gh`:
1. Only `PATH` set: exit 1, stderr exactly `northflank-deploy: failed: config (NORTHFLANK_API_TOKEN); service not changed\n`, stdout empty.
2. C10's four Northflank names, `ROLLBACK_REPOSITORY=ZzMark-Owner-5/zzmark-repo-46` and `ROLLBACK_VERSION=v1.4.0;zzmark`: exit 1, stderr exactly `northflank-deploy: failed: config (ROLLBACK_VERSION); service not changed\n`, and no marker.

## Part C: the amendments to `tests/release-workflow.test.mjs`

The Tester changes exactly these, and adds R1 to R8's tests after S11. The file's opening comment gains: "TASK-24.5's Task Contract amends C14e, D3, D8, D9 (S8), S2, S6, S7, S9, S10 and S11, and adds clauses R1 to R8: the rollback job runs the precheck, the GHCR sign-in, the rollback script, the smoke step and the summary."

**Constants.**
- New: `ROLLBACK_PRECHECK_STEP`, `ROLLBACK_STEP`, `ROLLBACK_SMOKE_STEP` and `ROLLBACK_SUMMARY_STEP` (R4), and `ROLLBACK_IDS = [undefined, 'validate', 'started', 'precheck', 'login', 'rollback', 'smoke', 'summary']`. The sign-in step is compared with `withoutName(stepOf('build', 'login'))`, not with a new constant.
- New: `SMOKED_JOBS = ['deploy', 'smoke', 'rollback']`, the jobs that run the smoke step. `SMOKE_JOBS` stays `['deploy', 'smoke']`, for S1 and S4/S5.
- `STEP_KEYS` gains `login: ['env', 'id', 'run']` and `rollback: ['env', 'id', 'run']`.
- `SECRET_AT` gains R7's seven paths and values (17 entries).
- `INPUT_AT` gains `'jobs.rollback.steps.7.env.SUMMARY_ROLLED_BACK_FROM': E('inputs.rolled_back_from')` (9 entries).
- `TOKEN_KEYS_AT` gains `'jobs.rollback.steps.3.env.SMOKE_TOKEN_SET'`, `'jobs.rollback.steps.5.env.NORTHFLANK_API_TOKEN'` and `'jobs.rollback.steps.6.env.SMOKE_MCP_TOKEN'` (8 entries).

**Clauses.**
- **C14e (first test):** "github.token appears exactly seven times, in the GH_TOKEN of the login of both build jobs and of rollback, of both build jobs' verify, of prune, and of rollback's rollback step". `countOf(text, 'github.token') === 7`, and the list gains `['rollback', 'login']` and `['rollback', 'rollback']`.
- **C9:** unchanged. Its "no docker login line passes a password on the command line" test now also covers rollback's `login`.
- **C14e (second test):** its text unchanged except the title ends "…where S4, S5 and R4 put them". It reads the extended `TOKEN_KEYS_AT`. A10 holds for the three new paths too.
- **C12 (23.6):** unchanged. The verify line still appears exactly twice. R6's test adds that the rollback job holds no `gh` command.
- **D3:** `SHAPES.rollback.timeout` becomes 35. Its keys are unchanged. The permissions test is unchanged.
- **D4:** unchanged.
- **D8:** "operate's steps are the checkout, the validation and the not-built placeholder, nothing else". Both D8 tests loop over `['operate']` only. The `rollback` job's steps are R4's.
- **D9 (S8), second test:** "inputs. is read only in a job's if, in the INPUT_ env of each validation step, and in the nine env values of S8 and R7". It reads the extended `INPUT_AT`.
- **D11:** unchanged in its text. It compares with the extended `SECRET_AT`.
- **S2:** "operate no longer runs for smoke, and only deploy, smoke and rollback have started, precheck or smoke steps". The loop skips `SMOKED_JOBS`.
- **S6:** the three per-job tests loop over `SMOKED_JOBS`. One more test: "rollback's summary reads rollback-output.txt, the file its rollback step's tee writes". It asserts that `SUMMARY_DEPLOY_OUTPUT` is `'${{ runner.temp }}/rollback-output.txt'`, and that the rollback step's run lines holding `tee ` are exactly `['node scripts/northflank-deploy.mjs rollback | tee "${RUNNER_TEMP}/rollback-output.txt"']`.
- **S7:** first test: the extended `SECRET_AT`, 17 paths. Second test: "secrets. appears exactly 17 times in the text…", with `=== 17` and the counts `{ SMOKE_MCP_TOKEN: 6, SERVICE_PUBLIC_ORIGIN: 3, NORTHFLANK_API_TOKEN: 2, NORTHFLANK_PROJECT_ID: 2, NORTHFLANK_SERVICE_ID: 2, NORTHFLANK_JOB_ID: 2 }`. Third test unchanged.
- **S9:**
  - The first test adds, for `rollback`: the precheck's index (3) is below the `login` step's (4), the `rollback` step's (5) and the `smoke` step's (6). The no-`if` loop and the second test ("no step before the precheck references secrets.") loop over `SMOKED_JOBS`.
  - The third test reads "every SMOKE_CHECKS and SUMMARY_CHECKS is the checks input in deploy and smoke and full in rollback, and basic appears only as its first option". `valuesOfKey(W, 'SMOKE_CHECKS')` `deepEqual`s `[...Array(4).fill(E('inputs.checks')), 'full', 'full']`, and `valuesOfKey(W, 'SUMMARY_CHECKS')` `deepEqual`s `[E('inputs.checks'), E('inputs.checks'), 'full']`. The `basic` assertion is unchanged.
- **S10:** both tests loop over `SMOKED_JOBS`.
- **S11:**
  - "scripts/northflank-deploy.mjs is named 8 times, all in the precheck, deploy, rollback and summary runs": `countOf === 8`; `runs.length === 8`; every run is one of `PRECHECK_STEP.run`, `DEPLOY_STEP.run`, `ROLLBACK_STEP.run` or `DEPLOY_SUMMARY_STEP.run`; and the precheck run ×3, the summary run ×3, the deploy run ×1, the rollback run ×1.
  - "shared/scripts/smoke-live.mjs is named exactly 3 times, once in each smoke step": `countOf === 3`, looping over `SMOKED_JOBS`.
- **Unchanged and still passing on the new file** (I checked on a copy holding R4's job; only the 13 tests of the clauses above fail there): C1 to C13 (C9 with three `docker login` lines), C14a, C14b (checkout 7 times), C14c, C14d, D1, D2, D4, D5 (6 validations), D6, D7, D10 (6), D12, D13, W1, S1, S3, S4, S5. S4's "SUMMARY_MODE" test is unchanged; R4 pins rollback's.

**New tests.**
- **R1:** the rollback job's keys are R1's (D3 covers this); its `permissions` `deepEqual` `{ contents: 'read', packages: 'read', attestations: 'read' }` (D3 covers this); steps 0 and 1 are D5's (D5 covers this through `STEPPED`). R1's own test: `job('rollback').if === ROLLBACK_IF` and `needs === 'validate'`, unchanged.
- **R2:** step 0 of `rollback` `deepEqual`s `D_CHECKOUT`, so `fetch-depth` is the number 0.
- **R3:** none beyond D3's 35.
- **R4:**
  - the step ids are `ROLLBACK_IDS`;
  - the keys per step are `STEP_KEYS`;
  - `steps.slice(2).map(withoutName)` `deepEqual`s `[STARTED_STEP, ROLLBACK_PRECHECK_STEP, withoutName(stepOf('build', 'login')), ROLLBACK_STEP, ROLLBACK_SMOKE_STEP, ROLLBACK_SUMMARY_STEP]`;
  - the precheck's and the summary's `run`, and the `SMOKE_CHECKS`, `SUMMARY_CHECKS` and `SUMMARY_MODE` values in the precheck, smoke and summary env, are PLAIN scalars (`parseDocument`), with the values `full`, `full`, `full` and `rollback`;
  - no step after the validation has any of `NEW_STEP_FORBIDDEN`.
- **R5:**
  - rollback's `login` step, without its name, `deepEqual`s the `build` job's and the `push-build` job's `login` step;
  - its index (4) is above the precheck's (3) and below the rollback step's (5);
  - `countOf(text, 'docker login') === 3`, and the three are the `login` steps of `push-build`, `build` and `rollback`;
  - the rollback step's env holds no `ACTOR` and no Docker config name: the script reads the registry without it.
- **R6:**
  - no `run` of the rollback job holds `gh `, `crane`, `skopeo` or `manifest`, and no `run` but the `login` step's holds `docker`;
  - `JSON.stringify(job('rollback'))` holds no `needs.build`;
  - outside step 1, the rollback job's string values hold no `inputs.checks` and no `inputs.persist_from`;
  - `SUMMARY_ROLLED_BACK_FROM` is exactly `E('inputs.rolled_back_from')`.
- **R7:** covered by the amended C14e, D9, D11, S7 and S11.
- **R8:** none (comments are not pinned). S12's comment rules still hold, and C14d and C14e already cover them.

## Decisions taken in this contract

1. **The spec's GHCR sign-in for `gh`; anonymous reads in the script** (R5, C40; decided by the Team lead).
   - The rollback job signs in with a step identical to the build jobs' `login` step, as spec 4.1 gives `packages: read` for "the registry sign-in that oci:// needs". It sits after the precheck and before the rollback step. We do not depart from the spec where nothing is gained.
   - The script's own registry reads (token endpoint, manifest, blob) stay anonymous. The trust is the hashes, the label in the hashed config and the attestation, never the registry's answer or identity, so authenticating them gains nothing. It would also put the run token into more requests and give the script one more credential to keep out of its output.
2. **The image name is made by the script from `ROLLBACK_REPOSITORY`'s owner, lower-cased** (C39), then checked with C4's rule. One input gives both the `--repo` value (case kept) and the image (lower case), so they cannot disagree.
3. **The version comes from `github.ref_name`** (`ROLLBACK_VERSION`). The GHCR tag is exactly the build job's `${image}:${VERSION}`, and `--source-ref` is `refs/tags/<version>`, as spec 4.1 writes it. `validate` has already required the ref to be a version tag.
4. **The manifest's digest is the header, and must equal the sha256 of the received bytes**, read with `arrayBuffer()` so no decoding can change them. The media type is decided from the hashed body, not from `Content-Type`. An index or list is refused by its `manifests` key or its media type.
5. **The blob request follows GHCR's redirect by hand** (`redirect: 'manual'`, one hop, `https:` only, no credentials in the URL, no `Authorization` to the storage host). With `redirect: 'error'` every real blob read would fail. With `'follow'`, whether the token is dropped would depend on undici. On Node 26 here, `redirect: 'manual'` returns the 307 with its `Location`. Node 20's undici does the same; watch for it in Release's first rollback (P9-like).
6. **The label is checked before `gh`, and `gh` always runs after it.** A label mismatch refuses without the slower call. A matching label never skips the attestation.
7. **`gh` retries: 3 attempts, 10 s apart**, as the build jobs do (C41): for availability during an incident, with no loss of trust.
8. **`gh` gets the process env minus every `NORTHFLANK_*` name** (`ghEnv`), so the Northflank token never reaches the child process. The script checks `GH_TOKEN` is present (a fixed config line instead of an opaque gh failure), but never uses or passes it itself.
9. **An active migration run refuses the rollback** (C43), for the reason given there.
10. **A rollback to the digest the service already runs is not refused.** A rollback run again after a failed rollout must work.
11. **The smoke precheck's, the smoke step's and the summary's `checks` are the literal `full`**, and `persist_from` is `github.ref_name`. Spec 4.1 fixes them, so the inputs cannot weaken a rollback's smoke.
12. **Timeout 35 minutes** (R3), with `GH_TIMEOUT_MS = 60000` bounding the verification.
13. **The registry URL is a constant.** No env name redirects it, and the command-line tests stop at config failures, so no test reaches `ghcr.io` or runs `gh`.
14. **For Milestone 3:**
    - In a rollback, `SMOKE_VERSION` and `SMOKE_PERSIST_FROM` are the same version, so smoke check 10's `smoke-persist-<version>` job already exists from that version's own deploy.
    - The smoke script must accept that: the lookup finds the existing job, and a submit with the same request ID returns that same job.
15. **The runner's Docker image store.** If the runner's Docker switches to the containerd image store, a pushed version tag may resolve to an index. The rollback then refuses with `registry-manifest (index)`, before any change. Watch the build's digest, and Release's first rollback.

## Traceability

- **Criterion 1** (the tag resolved to a digest once; that digest verified with Milestone 1's command; the label equals the tag's commit; all before any Northflank call):
  - Contract: C38's order, C39 (image, repository, version, commit), C40 step 2 (one manifest GET; header equal to the bytes' sha256), C40 step 3 (label), C41 (the 11 arguments).
  - Tests: C46's reference run (the log order, the single manifest GET, the `gh` args compared with `release.yml`'s verify line and with the literal list), and the order assertions.
- **Criterion 2** (refused before any change: no attestation, another workflow or ref, a mismatched label, a matching label without a valid attestation):
  - Contract: C40, C41, C44.
  - Tests: C46's refusal cases 1 to 4 (and 5 to 7 for the digest, index and unresolved tag), each asserting no Northflank call and the `; service not changed` line.
- **Criterion 3** (after verification: the read calls, the previous digest, the patch, resume and rollout as in deploy, with no checks, build or migration call):
  - Contract: C43, C44.
  - Tests: C46's reference call list (no runs POST, no run GET), `parseDigests` on its output, the active-run, read-failure and rollout cases.
- **Criterion 4** (the rollback job runs the script and the smoke step with checks full and persist_from the version rolled back to, keeping only contents, packages and attestations read):
  - Contract: R1, R4, R5, R6, R7.
  - Tests: R4, R5, R6, D3, D4 (unchanged), and the amended C14e, D8, D9, D11, S2, S6, S7, S9, S10, S11.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 31d18ccb670ebd1ee19e2ade2407a0446709a0fb, 2026-12-09T14:18:29Z. The Engineers' worktrees start here too.

Task Way: Contract First. Referee Rounds: 1 (green: northflank-deploy 1211/1211, release-workflow 170/170, root npm test 1613/1613). Joined work: TASK-24.5-referee 262e90c (tests 60fe65d, code cbf3bf1). Decisions: the rollback job keeps the spec's GHCR sign-in for gh, the script's own registry reads are anonymous; an active migration run refuses the rollback. Departure: the Engineers' worktrees of TASK-24.1 to 24.5's Tester lacked the installed skills (the Team lead skipped the skills restore of 'A new worktree'); copied in from TASK-24.5's Implementer on.
<!-- SECTION:NOTES:END -->
