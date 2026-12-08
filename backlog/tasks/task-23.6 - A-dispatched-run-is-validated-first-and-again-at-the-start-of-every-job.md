---
id: TASK-23.6
title: A dispatched run is validated first and again at the start of every job
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:17Z'
updated_date: '2026-12-07T21:57:35Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 31000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 6 of Milestone 1 (TASK-23). Spec 4.1: the dispatch row, the inputs table, validate, each job's first steps, the build of mode deploy (step 2), permissions, the Environment, concurrency; P1, P2, P5, P6, P7, P10 for the dispatched run. The steps of the modes are Milestone 2's: here the jobs deploy, rollback and the job of the other modes hold their first steps and then fail, saying the mode is not built yet. Files: .github/workflows/release.yml; tests: tests/release-workflow.test.mjs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 workflow_dispatch has the six inputs of the spec; an input or a github value reaches a step only through env:, never inside a run: line; a dispatched run's concurrency group is release, with cancel-in-progress false. Proof: node --test tests/release-workflow.test.mjs
- [ ] #2 validate is the first job of a dispatched run and every other dispatched job needs it; each of them but the job that calls ci.yml starts with a checkout of the run's commit and then release-validate.mjs; the job that calls ci.yml holds no secret, no Environment and no write permission. Proof: the same test
- [ ] #3 The dispatched build needs the called checks, pushes the image tagged with the version and labelled with the commit, takes the digest from its own push, imports no cache another ref's run can write, attests the digest and verifies it with Task 4's command, with --source-ref refs/tags/<version>, before any job that follows it. Proof: the same test
- [ ] #4 Permissions and Environment: contents: read by default; packages: write, id-token: write and attestations: write in the build jobs only; packages: read and attestations: read in the rollback job only; only dispatched jobs declare the production Environment; no secret and no OpenRouter key is named in the file. Proof: the same test
- [ ] #5 A run that reaches deploy, rollback or another mode's job fails after that job's first steps, saying the mode is not built yet, and calls nothing outside GitHub. Proof: the same test
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-23.6), approved by the Team lead on 2026-12-07

Task: a dispatched run is validated first and again at the start of every job. Task Way: Contract First. Rigor: balanced; who may run in production, permissions and secrets at full depth. Spec: docs/specs/v1-shared-service/spec.md 4.1 (what starts a run, `validate`, inputs, security bar, T5, T6, T10, deploy step 2, CI coexistence); P1, P2, P5, P6, P7, P10.

Files: `.github/workflows/release.yml` (Implementer, changed) and `tests/release-workflow.test.mjs` (Tester, changed). No other file. Notation as in 23.4: `W` = `parse(text)` (`yaml` 2.9.1), `E(x)` = `${{ x }}`, "run lines", "has line", "in order", "keys without an optional `name`" (a string; allowed on every job and step except `push-checks` and `checks`). `CI_CALL`, `ATTEST_USES`, `VERIFY_LINE`, `PUSH_IF` as in the existing test file. New constants:
- `DI` = `github.event_name == 'workflow_dispatch'`; `DEPLOY_IF` = `DI + " && inputs.mode == 'deploy'"`; `ROLLBACK_IF` = `DI + " && inputs.mode == 'rollback'"`; `OPERATE_IF` = `DI + " && (inputs.mode == 'pause' || inputs.mode == 'restart' || inputs.mode == 'smoke' || inputs.mode == 'logs')"`.
- `D_CHECKOUT` = `{ uses: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', with: { 'persist-credentials': false, 'fetch-depth': 0 } }` (no `ref`, no `id`).
- `VALIDATE_STEP` = `{ id: 'validate', env: { RELEASE_ACTORS: E(vars.RELEASE_ACTORS), INPUT_MODE: E(inputs.mode), INPUT_EXPECTED_COMMIT: E(inputs.expected_commit), INPUT_CHECKS: E(inputs.checks), INPUT_PERSIST_FROM: E(inputs.persist_from), INPUT_ROLLED_BACK_FROM: E(inputs.rolled_back_from), INPUT_SINCE: E(inputs.since) }, run: 'node scripts/release-validate.mjs' }` (`run` a single-line plain scalar, so no trailing newline).
- `NOT_BUILT` = `{ id: 'not-built', run: 'echo "::error::The steps of this mode are not built yet."\nexit 1\n' }` (a `|` block scalar of two lines).
- `DISPATCHED` = `['validate','checks','build','deploy','rollback','operate']`; `STEPPED` = `DISPATCHED` without `checks`.

## Clauses that stand (unchanged; their existing tests pass as they are)

C1, C3, C4, C6, C7 as amended by W2, C8, C9, C10, C11, C13, C14c, C14d, W2's C14c part, and W1 except its "jobs keys" check. C6 to C13 and W1 speak of `push-build` (`B`) only; the push chain is byte for byte unchanged. C4 already gives a dispatched run the group `release` with `cancel-in-progress: false` (criterion 1). C14c now also covers every dispatched step. C14d now also covers every dispatched job (no `secrets.`, no `openrouter` in any case, no imported cache).

## Clauses amended

C2. Triggers. `Object.keys(W.on)` deep-equals `['push','workflow_dispatch']`; `W.on.push` deep-equals `{ branches: ['batch/**'] }`; `Object.keys(W.on.workflow_dispatch)` deep-equals `['inputs']` and `Object.keys(inputs)` deep-equals `['mode','expected_commit','checks','persist_from','rolled_back_from','since']`. Each input, after dropping `description`, deep-equals:
- `mode`: `{ type: 'choice', required: true, options: ['deploy','rollback','pause','restart','smoke','logs'] }`
- `expected_commit`: `{ type: 'string', required: true }`
- `checks`: `{ type: 'choice', required: false, default: 'full', options: ['basic','full'] }`
- `persist_from`, `rolled_back_from`, `since`: each `{ type: 'string', required: false, default: '' }` (`default` the empty string, a string)
Each `description` is a non-empty string with no newline and no `${{`. No `version` input. Test: deep-equal per input; type checks on `description`.

C5. Jobs. `Object.keys(W.jobs)` deep-equals `['push-checks','push-build','validate','checks','build','deploy','rollback','operate']`. `W.jobs['push-checks']` still deep-equals `{ if: PUSH_IF, uses: CI_CALL }`; `push-build.if === PUSH_IF` and `push-build.needs === 'push-checks'` (C6). No push job names a dispatched job in `needs` and no dispatched job names a push job.

C12. As 23.4's C12 for `push-build`'s `verify`, but the `gh attestation verify` line (`VERIFY_LINE`, trimmed) appears **exactly twice** in the file: once in `push-build`'s `verify`, once in `build`'s `verify` (D7). Test: count trimmed lines equal to `VERIFY_LINE`.

C14a. `valuesOfKey(W,'environment')` deep-equals five times `'production'` (strings), and the jobs whose own `environment` key exists are exactly `validate`, `build`, `deploy`, `rollback`, `operate` (in that file order); no other mapping at any depth has a key `environment`. `text` does not contain `always()` (and see D12).

C14b. The set of `uses` values is still exactly `{CI_CALL, the checkout's uses, ATTEST_USES}`, each non-local one pinned to 40 hex. Occurrences: `CI_CALL` twice (`push-checks`, `checks`), the checkout 6 times (`push-build` and each of `STEPPED`), `ATTEST_USES` twice (`push-build`, `build`). Test: count of `valuesOfKey(W,'uses')` per value.

C14e. `text` contains `github.token` exactly **five** times: the `GH_TOKEN` of `login` and `verify` in `push-build` and in `build`, and of `prune`. Each of those five env values equals `E(github.token)`. The "no other token" test stands.

W1 (amended part). "Only push-build runs the prune": the jobs are C5's; `push-build.if === PUSH_IF`; `scripts/prune-build-images.mjs` appears once in `text` and in no dispatched job's step. The rest of W1 stands.

## New clauses

D1. Every job in `DISPATCHED` has an `if` that starts with `DI`; exactly: `validate` `DI`; `checks`, `build`, `deploy` `DEPLOY_IF`; `rollback` `ROLLBACK_IF`; `operate` `OPERATE_IF`. `push-checks` and `push-build` keep `PUSH_IF`. Test: equality per job.

D2. `needs`: `validate` has no `needs`; `checks` `'validate'` (string); `build` `['validate','checks']`; `deploy` `['validate','build']`; `rollback` `'validate'`; `operate` `'validate'`. Every dispatched job but `validate` has `validate` in `[].concat(needs)`. Test: deep-equal per job.

D3. Job shapes (keys without optional `name`, sorted), with `runs-on: 'ubuntu-latest'` and `environment: 'production'` on each:
- `validate`: `['environment','if','runs-on','steps','timeout-minutes']`, `timeout-minutes: 10`.
- `checks`: deep-equals `{ needs: 'validate', if: DEPLOY_IF, uses: CI_CALL }` (no `name`, `with`, `secrets`, `permissions`, `environment`; criterion 2).
- `build`: `['environment','if','needs','outputs','permissions','runs-on','steps','timeout-minutes']`, `timeout-minutes: 30`; `permissions` deep-equals `{ contents: 'read', packages: 'write', 'id-token': 'write', attestations: 'write' }` (= `push-build`'s); `outputs` deep-equals `{ image: E(steps.build.outputs.image), digest: E(steps.build.outputs.digest) }`.
- `deploy`, `operate`: `['environment','if','needs','runs-on','steps','timeout-minutes']`, `timeout-minutes: 10`.
- `rollback`: `['environment','if','needs','permissions','runs-on','steps','timeout-minutes']`, `timeout-minutes: 10`, `permissions` deep-equals `{ contents: 'read', packages: 'read', attestations: 'read' }`.
`timeout-minutes` is a number.

D4. Permissions file-wide: the mappings with a `permissions` key are exactly the root (C3), `push-build`, `build`, `rollback`. So `packages: write`, `id-token: write`, `attestations: write` are in the two build jobs only, and `packages: read`, `attestations: read` in `rollback` only. Test: collect paths of every `permissions` key.

D5. First steps. For each job in `STEPPED`: `steps[0]`, without optional `name`, deep-equals `D_CHECKOUT`; `steps[1]`, without optional `name`, deep-equals `VALIDATE_STEP`; neither has `if`, `continue-on-error`, `shell`, `working-directory`. `steps[1].run` is a PLAIN scalar (`parseDocument(...).getIn(['jobs', j, 'steps']).items[1].get('run', true).type === 'PLAIN'`). `scripts/release-validate.mjs` appears in `text` exactly 5 times, all as these runs. No step of any dispatched job has an `id` of `validate` other than `steps[1]`.

D6. `validate`'s steps, without `name`, deep-equal `[D_CHECKOUT, VALIDATE_STEP]`: nothing else.

D7. `build`'s steps. `steps.map(s => s.id)` deep-equals `[undefined,'validate','login','build','attest','verify','summary']` (no `prune`). Keys without `name`: `['uses','with']`, then `['env','id','run']` ×3, `['id','uses','with']`, `['env','id','run']` ×2. `login`, `attest`, `verify` each, without `name`, deep-equal `push-build`'s step of the same id (so `verify`'s `SOURCE_REF` is `E(github.ref)` = `refs/tags/<version>` on a tag run, `SOURCE_DIGEST` `E(github.sha)`). `build` step: `env` deep-equals `{ OWNER: E(github.repository_owner), COMMIT: E(github.sha), VERSION: E(github.ref_name), SOURCE_URL: '${{ github.server_url }}/${{ github.repository }}' }`; its run lines are C10's `BUILD_LINES` in order with `tag="${image}:build-${COMMIT}"` replaced by `tag="${image}:${VERSION}"`; C10's guard, single `docker build`/`docker push` and banned-words checks hold for it; no line contains `build-`. `summary` step deep-equals `{ id: 'summary', env: { IMAGE: E(steps.build.outputs.image), DIGEST: E(steps.build.outputs.digest), VERSION: E(github.ref_name) }, run: 'echo "Image: ${IMAGE}" >> "${GITHUB_STEP_SUMMARY}"\necho "Tag: ${VERSION}" >> "${GITHUB_STEP_SUMMARY}"\necho "Digest: ${DIGEST}" >> "${GITHUB_STEP_SUMMARY}"\n' }`.

D8. `deploy`, `rollback`, `operate`: steps, without `name`, deep-equal `[D_CHECKOUT, VALIDATE_STEP, NOT_BUILT]`. `NOT_BUILT` has no `env`, `uses`, `if`, `continue-on-error`. Its run calls nothing (two lines: one `echo "::error::...` with fixed words, `exit 1`).

D9. Expressions reach steps only through `env:`. Walking `W`, every string value holding `${{` sits at one of: `concurrency.group`, `jobs.<j>.outputs.<k>`, `jobs.<j>.steps.<i>.env.<k>`, `jobs.<j>.steps.<i>.with.<k>`. Every string holding `inputs.` sits at `jobs.<j>.if` or `jobs.<j>.steps.1.env.INPUT_*` of a `STEPPED` job. Test: path walk with those two regexes.

D10. `vars.`: `text` matches `/vars\./g` exactly 5 times, and every match of `/vars\.[A-Za-z0-9_]*/g` is `vars.RELEASE_ACTORS` (only in `VALIDATE_STEP`).

D11. No `secrets.` (C14d) and no key `secrets` at any depth.

D12. Status functions. `text` matches no `/\b(always|failure|cancelled|success)\s*\(/` (comments included) and no mapping at any depth has a key `continue-on-error`.

D13. Parse and CI check: the file parses as one document with no errors (C1), and `checkWorkflows` of `tests/support/check-workflows.mjs` over `.github/workflows` returns `[]` (release.yml is exempt; any other file with `environment` would still fail).

Comments are free text, but every text-wide rule above (counts of `github.token`, `vars.`, the two script paths, `VERIFY_LINE`, status functions, `secrets.`, `openrouter`, cache patterns, `setup-node`) applies to them.

## Traceability

Criterion 1: C2, D9 (and C14c), C4. 2: D1, D2, D5, D6, D3 (`checks`), C5. 3: D2 (`build` needs `checks`; `deploy` needs `build`), D7, C12, C14d, D3 (`outputs`). 4: C3, D3, D4, C14a, D10, D11, C14d, C14e. 5: D8, D1, D2.

Only a live run shows: that `vars.RELEASE_ACTORS` resolves in a job declaring `production`; that the checkout with `fetch-depth: 0` on a tag gives `refs/remotes/origin/main` for `git merge-base`; that the runner sets `GITHUB_REF_TYPE`, `GITHUB_REF_NAME`, `GITHUB_TRIGGERING_ACTOR` as release-validate.mjs reads them; that a re-run of one job runs its first steps with the new `triggering_actor` (T6); that the Environment refuses a non-`v*.*.*` ref (T10); that GitHub accepts the dispatch inputs and the `if` expressions; that a skipped `checks` skips `build` and `deploy` in non-deploy modes; the tag push, attestation and verification against `refs/tags/<version>` (P14 and Release).

## Decisions

1. `checks` input is `required: false` with `default: 'full'`; an empty value is refused by `input-checks`. Every input carries `required` explicitly.
2. `operate`'s `if` lists the four modes with `||` in parentheses, no `contains`/`fromJSON`.
3. Timeouts: `validate`, `deploy`, `rollback`, `operate` 10 minutes; `build` 30 (as `push-build`). `checks` has none (a reusable-workflow call cannot).
4. The placeholder's words: `::error::The steps of this mode are not built yet.`, fixed, naming no input (no `env`).
5. `build`'s summary drops `COMMIT` and prints `Tag: ${VERSION}`; `build` keeps the revision label from `COMMIT`.
6. `success()` is banned with the other status functions: an implicit success is what every dispatched job relies on.
7. Optional `name` allowed on `validate`, `build`, `deploy`, `rollback`, `operate` and on any step; not on `checks` (deep-equal, as `push-checks`).
8. Sample checked: a full file was parsed with `yaml` 2.9.1 (one document, no errors), every deep-equal above was asserted on it, `checkWorkflows` returned `[]`, `bash -n` passed on all 17 run scripts; the sample was then deleted.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 yes (the dispatch inputs and job names are used by Milestone 2, the runbook and the Release Engineer). 2 yes (who may run in production; job permissions). 3 yes (a refused run stops before any image or secret). 4 yes. 5 no. Task Way: Contract First (signals 1, 2, 3).

Task start: commit b5ae6fa57817d4e7cd5a1eb70abfbb733dcfee26 of task-23-release-workflow, 2026-12-07T21:48Z (the first Assignment, Task Contract Writing).

Referee Rounds: 1 (green). Checks by the Team lead: release.yml read in full; npm test at the root, 316 tests, 316 pass. Not shown until a live run (Task 7, and Release): that vars.RELEASE_ACTORS resolves in a job that declares production, that the checkout with fetch-depth 0 on a tag gives refs/remotes/origin/main, the runner's GITHUB_* values as the script reads them, a re-run's triggering actor, the Environment's refusal of another ref. Agents (role, Assignment, model, tokens, money, tool calls, duration): Implementer, Task Contract Writing, opus, 144745, not reported, 15, 200 s. Tester, Blind Test Writing, opus, 137758, not reported, 32, 251 s. Implementer, Code Writing, opus, 127384, not reported, 19, 173 s. Referee, Round 1, opus, 95073, not reported, 7, 20 s.
<!-- SECTION:NOTES:END -->
