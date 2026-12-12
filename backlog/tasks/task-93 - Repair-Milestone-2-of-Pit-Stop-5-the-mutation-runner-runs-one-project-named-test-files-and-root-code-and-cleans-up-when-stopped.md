---
id: TASK-93
title: >-
  Repair Milestone 2 of Pit Stop 5: the mutation runner runs one project, named
  test files and root code, and cleans up when stopped
status: Done
assignee: []
created_date: '2026-12-12T07:27:09Z'
updated_date: '2026-12-12T10:35:07Z'
labels: []
dependencies: []
ordinal: 176000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Repair of Pit Stop 5, the Pit Stop after Milestone 2 (TASK-66) of batch v1-video-submissions. A Milestone of code, through the Milestone Flow from Research to Close. Orders TASK-71 and TASK-89. Branch task-93-mutation-runner, cut from d23c8c6. Plan: docs/specs/v1-video-submissions/repair-5/plan.md, with what TASK-71 takes.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done. PR #120 into batch/v1-video-submissions. Three Tasks, each Contract First, each green in Referee Round 1. Review: Round 1 changes needed (2 Required findings, fixed), Round 2 approved; three optional findings fixed after the approval. Evidence: docs/specs/v1-video-submissions/repair-5/evidence-milestone-2.md.

The Manager's summary of Examine (2026-12-12, on b737280): APPROVED. Proof Walk rerun on a fresh PostgreSQL 18.7: exit 0, 14 of 14 PASS. Break 1 (SIGTERM exits 130 instead of 143): TASK-93.3 #1 and #2 FAIL, and 4 tests of mutate-stop.spec.ts fail. Break 2 (an unmatched --tests path no longer sets exit 2): TASK-93.1 #1 and #3 and TASK-93.2 #2 FAIL. Both breaks restored. The diff made after Round 2's approval (4ec9e39..f01d1a6) read: fine. The two behaviours added after Round 1, and exit code 2 for a stopped run whose link could not be removed, accepted as the Notes record them. CI on b737280 green.
<!-- SECTION:NOTES:END -->
