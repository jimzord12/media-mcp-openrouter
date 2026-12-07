---
id: TASK-23.6
title: A dispatched run is validated first and again at the start of every job
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:17Z'
updated_date: '2026-12-07T21:48:25Z'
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 yes (the dispatch inputs and job names are used by Milestone 2, the runbook and the Release Engineer). 2 yes (who may run in production; job permissions). 3 yes (a refused run stops before any image or secret). 4 yes. 5 no. Task Way: Contract First (signals 1, 2, 3).

Task start: commit b5ae6fa57817d4e7cd5a1eb70abfbb733dcfee26 of task-23-release-workflow, 2026-12-07T21:48Z (the first Assignment, Task Contract Writing).
<!-- SECTION:NOTES:END -->
