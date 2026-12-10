---
id: TASK-46
title: >-
  Machinery Improvement Order: Put Node 26 on the PATH every shell of a cloud
  session finds
status: Done
assignee: []
created_date: '2026-12-09T20:55:11Z'
updated_date: '2026-12-10T20:37:42Z'
labels:
  - machinery-improvement-order
dependencies: []
ordinal: 71000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Friction Report: [docs/machinery-friction-inbox/2026-12-09-setup-script-leaves-node-26-off-the-path.md](../../docs/machinery-friction-inbox/2026-12-09-setup-script-leaves-node-26-off-the-path.md). Outcome: Fix Now, decided by the owner on 9 December 2026 in the Pit Stop after Milestone 2 of batch v1-shared-service (line 2 of the Pit Stop log); due in this Pit Stop's Repair, before Milestone 3. What to change is the report's "What would have prevented it"; Repair plans the size.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done again by Repair Milestone 3 of the second Pit Stop (TASK-52.3, PR #88): the setup script links Node 26 into /root/.local/bin. Proven by Observation; its Friction Report is Watching until the next fresh session's node --version.
<!-- SECTION:NOTES:END -->
