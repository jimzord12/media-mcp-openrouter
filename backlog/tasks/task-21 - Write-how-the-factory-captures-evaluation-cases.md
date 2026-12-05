---
id: TASK-21
title: Write how the factory captures evaluation cases
status: To Do
assignee: []
created_date: '2026-12-05T07:35:38Z'
labels: []
dependencies:
  - TASK-20
documentation:
  - docs/drafts/jz-software-factory-architecture-2026-12-04.md
type: docs
ordinal: 21000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Batch 2 of writing the JZ Software Factory (decision S9): write it beside today's protocol in jz-software-factory/, which is not in force until the Switch (TASK-22). Write with the factory's README, writing conventions, templates and glossary. The spec is the design record (later sections win over earlier ones, and over their Decisions-table row) and the machinery design (the design record wins over it). Docs only: no product code, and no change to AGENTS.md, CLAUDE.md, docs/company-protocol/ or the agent profiles. Runs the agent docs review, round limit 10. Behaviour check (RP1): none, because nothing here is in force yet.

Scope: E1 and S10: every Task becomes an evaluation case, captured as it is worked: its input (the Task and its starting commit), its hidden checks (the tests merged with it) and the measures of the real run (quality, speed, cost, the model of each agent); where a case file lives (numbers and references only, no transcripts or private output); the fixed benchmark picked after the first two batches. Includes the Delivery Step that records the case. Left open, and said so: runs per setting, and whether both tools give reliable token counts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The case format, its capture Step in Delivery and its home are written on the templates
- [ ] #2 E1's input, hidden checks and measures are carried, with the open questions named
- [ ] #3 The agent docs review approves the change
<!-- AC:END -->
