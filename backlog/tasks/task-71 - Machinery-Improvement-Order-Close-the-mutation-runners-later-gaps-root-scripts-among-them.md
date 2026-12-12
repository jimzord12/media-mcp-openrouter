---
id: TASK-71
title: >-
  Machinery Improvement Order: Close the mutation runner's later gaps, root
  scripts among them
status: Done
assignee: []
created_date: '2026-12-11T22:31:11Z'
updated_date: '2026-12-12T10:35:08Z'
labels:
  - machinery-improvement-order
dependencies: []
ordinal: 136000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Friction Report: [docs/machinery-friction-inbox/2026-12-03-mutation-runner-follow-ups.md](../../docs/machinery-friction-inbox/2026-12-03-mutation-runner-follow-ups.md). Outcome: Schedule, decided by the Manager on the owner's behalf (experiment package the owner approved on 11 December 2026) on 11 December 2026, made in the Pit Stop after Milestone 1 of batch v1-video-submissions (TASK-65) (line 4 of the Pit Stop log); due in the next Pit Stop, the one after Milestone 2 (TASK-66). Reason for Schedule: its Complexity is Medium, a change to a code tool that is a Milestone of its own. What to change is the gaps in the report's "Seen again" lines that are still open; Repair plans the size.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done by Repair Milestone 2 of Pit Stop 5 (TASK-93, PR #120), as the Repair's plan scoped it: root code with --root (TASK-93.2) and a stopped run that cleans up (TASK-93.3). Left out on purpose: telling an unrelated suite failure from a kill, and a recipe for lint on a copy. The Machinery's text about the runner changes in Repair Milestone 3 (TASK-74).
<!-- SECTION:NOTES:END -->
