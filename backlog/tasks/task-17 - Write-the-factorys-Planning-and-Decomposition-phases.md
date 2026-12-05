---
id: TASK-17
title: Write the factory's Planning and Decomposition phases
status: To Do
assignee: []
created_date: '2026-12-05T00:24:01Z'
labels: []
dependencies:
  - TASK-16
documentation:
  - docs/drafts/jz-software-factory-architecture-2026-12-04.md
type: docs
ordinal: 17000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Batch 1 of writing the JZ Software Factory (decision S9 in the design record): build it beside today's protocol in jz-software-factory/, which is not in force until the switch. The spec is the design record and the machinery design. Docs only: no product code, and no change to AGENTS.md, CLAUDE.md, docs/company-protocol/ or the agent profiles (those change at the switch, in batch 2). Each file states at its top that it is not in force until the switch. Runs the agent docs review. Behaviour check (RP1): none, because nothing here is in force yet; the task says so in its evidence.

Scope: the Planning phase (P0 to P2: input kinds and sources, the five Stages and which kinds run them, approvers), the Release Batch and Work Request Pool model (R1, R2) with the batch size cap and its scoring (R5), the Decomposition phase (D1, D2), the Product Analyst and Solutions Architect roles and the Stack Choices (M4, M5), each written with the templates from TASK-16 and the glossary's terms.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Planning and Decomposition are written as Phase files whose Stages and Steps follow the TASK-16 templates
- [ ] #2 The Product Analyst and Solutions Architect roles, the nine Stack Choice categories and the batch size cap match M4, M5 and R5
- [ ] #3 The agent docs review approves the change
<!-- AC:END -->
