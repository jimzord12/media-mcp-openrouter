---
id: TASK-23.1
title: ci.yml can be called by another workflow without sharing its concurrency group
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:15Z'
updated_date: '2026-12-07T21:10:04Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 26000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 1 (TASK-23). Spec 4.1, CI coexistence; part of P5 and P2. Files: .github/workflows/ci.yml; tests: tests/ci-workflow.test.mjs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 ci.yml has the workflow_call trigger beside its pull_request and push triggers, which are unchanged. Proof: node --test tests/ci-workflow.test.mjs
- [ ] #2 Its concurrency group is ci-${{ github.workflow }}-${{ github.ref }} and cancel-in-progress is true only for a pull_request event. Proof: the same test
- [ ] #3 The jobs Sites Worker and Shared service keep their names, steps and permissions. Proof: the same test, and the Milestone's own CI run
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task Contract, approved by the Team lead on 2026-12-07:

TASK-23.1. The only file the Task changes is `.github/workflows/ci.yml`. A test reads the file with `fs.readFileSync` and parses it with `YAML.parse` (yaml 2.9.1, default options). In this contract, `W` is the parsed object.

Interface. The callable workflow `./.github/workflows/ci.yml` is called with `uses:` and no `with:` and no `secrets:`. A caller may rely on this: it declares no inputs, no secrets and no outputs; when called, it runs the same two jobs as on a pull request or push.

Clauses:
- C1. `Object.keys(W.on)` is exactly `['pull_request', 'push', 'workflow_call']`, in that order.
- C2. `W.on.pull_request` deep-equals `{ 'paths-ignore': ['**/*.md'] }`.
- C3. `W.on.push` deep-equals `{ branches: ['main'], 'paths-ignore': ['**/*.md'] }`.
- C4. `W.on.workflow_call === null`, written in the file as a bare `workflow_call:`. It therefore has no `inputs`, `secrets` or `outputs` key.
- C5. `W.concurrency` deep-equals `{ group: 'ci-${{ github.workflow }}-${{ github.ref }}', 'cancel-in-progress': "${{ github.event_name == 'pull_request' }}" }`. Both values are strings; `cancel-in-progress` is not a boolean. Reason: in a called run `github.workflow` and `github.event_name` are the caller's, so the group differs from any CI run's group and `cancel-in-progress` is false.
- C6. `W.name === 'CI'` and `W.permissions` deep-equals `{ contents: 'read' }`. The file has no top-level keys besides `name`, `on`, `permissions`, `concurrency` and `jobs`.
- C7. `Object.keys(W.jobs)` is exactly `['worker', 'shared']`. `W.jobs.worker.name === 'Sites Worker'` and `W.jobs.shared.name === 'Shared service'`. Neither job has a `permissions` key.
- C8. In each job's `steps`, the `uses`, `with` and `run` values are these, in order:
  - worker: `uses` `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1` with `{ 'persist-credentials': false }`; `uses` `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` with `{ 'node-version': 26 }`; `run` `npm ci`; `run` `npm test`.
  - shared: the same two `uses` steps with the same `with` values; then `run` `npm install --global pnpm@12.25.1`; `pnpm install --frozen-lockfile`; `pnpm run lint`; `pnpm run typecheck`; `pnpm test`; `pnpm run test:integration`; `pnpm run build`.
  - Also unchanged: `runs-on: 'ubuntu-latest'` for both; `timeout-minutes` 10 for worker and 15 for shared; shared keeps `defaults.run['working-directory'] === 'shared'`, its `services.postgres` (image `postgres:18`), and `env.TEST_DATABASE_URL === 'postgres://media:media-ci-only@127.0.0.1:5432/media'`.
- C9. Errors: none at runtime. The Task fails if the file does not parse or any of C1 to C8 does not hold. YAML comments are not part of the contract.

Traceability: criterion 1: C1 to C4. Criterion 2: C5. Criterion 3: C6 to C8.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 yes (release.yml calls ci.yml through workflow_call: an interface another Task and Milestone 2 use). 2 no. 3 no. 4 yes. 5 no. Task Way: Contract First (signal 1).

Task start: commit 5c27cbc0610f06f62228367f6683981ecce7a251 of task-23-release-workflow, 2026-12-07T21:07Z (the first Assignment, Task Contract Writing).

Referee Rounds: 1 (green). Joined work brought onto the Milestone's branch as one commit. Checks by the Team lead: the diff read; npm test at the root, 43 tests, 43 pass. Agents (role, Assignment, model, tokens, money, tool calls, duration): Implementer, Task Contract Writing, opus, 79755, not reported, 2, 30 s. Tester, Blind Test Writing, opus, 81048, not reported, 8, 53 s. Implementer, Code Writing, opus, 77409, not reported, 7, 35 s. Referee, Round 1, opus, 75936, not reported, 4, 13 s.
<!-- SECTION:NOTES:END -->
