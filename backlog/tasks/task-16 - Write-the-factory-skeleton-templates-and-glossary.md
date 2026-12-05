---
id: TASK-16
title: Write the factory skeleton, templates and glossary
status: In Progress
assignee: []
created_date: '2026-12-05T00:24:00Z'
updated_date: '2026-12-05T00:27:05Z'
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Slice 1: jz-software-factory/README.md (what the factory is, the switch, Factory Core versus Project Choices, the five Phases and their handovers with a diagram, the file map with the places TASK-17 and TASK-18 fill) and writing-conventions.md (status line, Tunable Values Block, Owner Needed marker, naming rule).
2. Slice 2: templates/ - Process Element Template, Phase, Stage and Step Templates (A5, A6, A7), and the empty Project Choices Template.
3. Slice 3: GLOSSARY.md - every term the design record coins, one definition each.
4. Independent read-only coverage check of the glossary and templates against the design record; fix gaps.
5. Agent docs review loop, a fresh agent-docs-reviewer each round, to APPROVED.
6. Evidence (criterion mapping, decision ID to file and heading, glossary term to where coined), pull request.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Assumptions and decisions (team lead, 2026-12-05):
- The team lead writes the three slices itself: the work is prose that needs the whole design record in context, so briefing an implementer would cost a second full read for no gain. Independence comes from a fresh read-only coverage checker and the agent docs reviewers.
- No tester by mutation and no polisher: docs only; the coverage check stands in for the tester, the agent docs review for the polish.
- Setup: commit identity checked (noreply). Docker, pnpm, npm ci and a test database skipped: nothing is built or tested. Installed skills restored.
- Layout: README.md, writing-conventions.md, GLOSSARY.md, templates/ (five files). Phase files will live in phases/, role files in roles/ (named in the README, not created).
- The design record's "metadata block" is named Tunable Values Block (naming rule: the name says what the block holds); the glossary records the old name.
- Decision IDs and dates stay out of the factory files (they are standing files); the mapping from decision IDs lives in the task evidence and the pull request.
- "Flow" (Delivery Cycle > Flow > Stage > Step) is not a template level: A6 gives Phase > Stage > Step. The glossary defines Flow as a named run of Stages inside a Phase; TASK-18 decides how Delivery writes it.
<!-- SECTION:NOTES:END -->
