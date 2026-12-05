---
id: TASK-16
title: Write the factory skeleton, templates and glossary
status: To Do
assignee: []
created_date: '2026-12-05T00:24:00Z'
labels: []
dependencies: []
documentation:
  - docs/drafts/jz-software-factory-architecture-2026-12-04.md
  - docs/drafts/machinery-design-2026-12-04.md
type: docs
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Batch 1 of writing the JZ Software Factory (decision S9 in the design record): build it beside today's protocol in jz-software-factory/, which is not in force until the switch. The spec is the design record and the machinery design. Docs only: no product code, and no change to AGENTS.md, CLAUDE.md, docs/company-protocol/ or the agent profiles (those change at the switch, in batch 2). Each file states at its top that it is not in force until the switch. Runs the agent docs review. Behaviour check (RP1): none, because nothing here is in force yet; the task says so in its evidence.

Scope: the jz-software-factory/ README (what the factory is, Factory Core versus Project Choices, the five phases and their hand-offs: A3, A8); the Process Element Template and the Phase, Stage and Step Templates (A5, A6) with the Skills field rule (A7); the metadata block convention for tunable values (T2, W1, RP1, R5); the Owner Needed marker for diagrams (A9); the factory glossary (every term the design record coins, one definition each, by the naming rule in the machinery design).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 jz-software-factory/ holds a README, the four templates and a glossary, each marked not in force until the switch
- [ ] #2 Every term the design record coins has exactly one glossary definition, and the templates match A5 to A7 field for field
- [ ] #3 The agent docs review approves the change
<!-- AC:END -->
