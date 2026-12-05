---
id: TASK-19
title: Write the factory's Release and Feedback phases
status: To Do
assignee: []
created_date: '2026-12-05T07:35:36Z'
labels: []
dependencies: []
documentation:
  - docs/drafts/jz-software-factory-architecture-2026-12-04.md
type: docs
ordinal: 19000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Batch 2 of writing the JZ Software Factory (decision S9): write it beside today's protocol in jz-software-factory/, which is not in force until the Switch (TASK-22). Write with the factory's README, writing conventions, templates and glossary. The spec is the design record (later sections win over earlier ones, and over their Decisions-table row) and the machinery design (the design record wins over it). Docs only: no product code, and no change to AGENTS.md, CLAUDE.md, docs/company-protocol/ or the agent profiles. Runs the agent docs review, round limit 10. Behaviour check (RP1): none, because nothing here is in force yet.

Scope: the Release phase (R3: Release Readiness, Deploy Approval, Deploy and Verify; R4: Release merges the Release Batch's branch into main, and after any Release every other open batch merges main in at once) with the Release Engineer role (M6); the Feedback phase (F1: Signal Collection, Signal Triage with the Impact scale and its legend, a Blocker escalates at once, no replies to users) run by the Product Analyst outside any batch, and the Size Score given when a Work Request enters the pool (R5), by Planning's scale.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Release and Feedback are written as Phase files on the templates, with the Release Engineer's role file
- [ ] #2 R3, R4, F1 and R5's pool-entry scoring are carried, and the Impact levels each have a meaning
- [ ] #3 The agent docs review approves the change
<!-- AC:END -->
