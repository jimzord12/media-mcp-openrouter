---
id: TASK-18
title: Write the factory's Delivery phase
status: In Progress
assignee: []
created_date: '2026-12-05T00:24:02Z'
updated_date: '2026-12-05T01:00:50Z'
labels: []
dependencies:
  - TASK-16
documentation:
  - docs/drafts/jz-software-factory-architecture-2026-12-04.md
  - docs/drafts/machinery-design-2026-12-04.md
type: docs
ordinal: 18000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Batch 1 of writing the JZ Software Factory (decision S9 in the design record): build it beside today's protocol in jz-software-factory/, which is not in force until the switch. The spec is the design record and the machinery design. Docs only: no product code, and no change to AGENTS.md, CLAUDE.md, docs/company-protocol/ or the agent profiles (those change at the switch, in batch 2). Each file states at its top that it is not in force until the switch. Runs the agent docs review. Behaviour check (RP1): none, because nothing here is in force yet; the task says so in its evidence.

Scope: the Delivery phase: the Milestone Flow's eight Stages (DN) with the Manager as overseer (M2, M6), what a Task is and its limits (T1, T2), the Task Ways and the signals for picking one (W1, W2), the blind Tester, the Referee and the Edge-case Tester (B1, DN), and Tasks cut just in time in Research (D1, D3). The Pit Stop and Repair are batch 2.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Delivery is written as a Phase file whose Milestone Flow Stages follow the TASK-16 templates and the DN names
- [ ] #2 The Task definition, the three Task Ways with their signals, and the Tester, Referee and Edge-case Tester match T1, T2, W1, W2, B1 and DN
- [ ] #3 The agent docs review approves the change
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Slice 1: phases/delivery.md - the Phase, its Tunable Values Block, the eight Milestone Flow Stages and their Steps on the TASK-16 templates (DN, M6, D1, D3, T1, T2, W1, W2, B1, R4, P1-P8), with the marked place for the Pit Stop.
2. Slice 2: roles/ - manager, team-lead, engineer (shared rules), implementer, tester, referee, edge-case-tester, polisher, reviewer, scout.
3. Slice 3: README routing rows; glossary edits in place (Milestone Notes added; rule clauses trimmed from entries whose owning file now exists).
4. Fresh read-only coverage check of the files against the design record and the templates; fix gaps.
5. Agent docs review loop, a fresh agent-docs-reviewer each round (up to 5 rounds), to APPROVED.
6. Evidence (decision ID to file and heading), pull request, report to the manager.
<!-- SECTION:PLAN:END -->
