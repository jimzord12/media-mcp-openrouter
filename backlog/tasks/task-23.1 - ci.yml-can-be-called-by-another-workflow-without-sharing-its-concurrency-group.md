---
id: TASK-23.1
title: ci.yml can be called by another workflow without sharing its concurrency group
status: To Do
assignee: []
created_date: '2026-12-07T21:04:15Z'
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 yes (release.yml calls ci.yml through workflow_call: an interface another Task and Milestone 2 use). 2 no. 3 no. 4 yes. 5 no. Task Way: Contract First (signal 1).
<!-- SECTION:NOTES:END -->
