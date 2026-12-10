---
id: TASK-54.2
title: A shared helper's failure matrix is pinned once (TASK-48)
status: Done
assignee: []
created_date: '2026-12-10T21:24:00Z'
updated_date: '2026-12-10T21:30:08Z'
labels: []
dependencies: []
parent_task_id: TASK-54
ordinal: 95000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-48. Files: jz-software-factory/phases/delivery.md (the same rule as TASK-54.1, and Task Contract Writing), .claude/agents/tester.md and its generated .codex/agents/ file, the Implementer's profile where it writes a Task Contract.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 delivery.md's rule on writing tests says that a helper which several call sites share has its failure matrix pinned in full once, through the helper or one call site; each other call site gets one case for each failure class it handles differently, or a single failure case when it handles them alike, and no cross product of inputs. Proof: Behaviour Check of TASK-48, point 2
- [x] #2 Task Contract Writing says that a contract's clauses ask for the cases whose outcome differs, and that a contract which uses a shared helper whose matrix is already pinned cites it as pinned instead of asking for it again. Proof: the place in delivery.md
- [x] #3 The Tester's profile says it where it says how tests are written, and its .codex/agents/ file is regenerated (the sync check passes). Proof: the place in .claude/agents/tester.md; the sync check
<!-- AC:END -->
