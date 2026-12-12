---
id: TASK-69
title: >-
  Machinery Improvement Order: Say how a Tester runs blind tests against a
  stand-in without changing the worktree's package metadata
status: Done
assignee: []
created_date: '2026-12-11T22:31:10Z'
updated_date: '2026-12-12T00:27:07Z'
labels:
  - machinery-improvement-order
dependencies: []
ordinal: 134000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Friction Report: [docs/machinery-friction-inbox/2026-12-11-blind-tests-against-a-stand-in-need-a-copy-of-the-package.md](../../docs/machinery-friction-inbox/2026-12-11-blind-tests-against-a-stand-in-need-a-copy-of-the-package.md). Outcome: Fix Now, decided by the Manager on the owner's behalf (experiment package the owner approved on 11 December 2026) on 11 December 2026, made in the Pit Stop after Milestone 1 of batch v1-video-submissions (TASK-65) (line 4 of the Pit Stop log); due in this Pit Stop's Repair, before Milestone 2 (TASK-66) starts. What to change: a rule for how a Tester runs its blind tests against a stand-in without changing the worktree's package metadata (no pnpm exec in a copy whose node_modules is linked to the worktree's), and how a probe that needs the project's packages runs outside the worktree. The report's "Seen again" line adds TASK-65.2's case. Repair plans the size.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done in Repair Milestone 2 of Pit Stop 4 (TASK-85, pull request #114), approved by the Manager on 12 December 2026. Proven by Observation (Manager decision 26): its Friction Report is Watching.
<!-- SECTION:NOTES:END -->
