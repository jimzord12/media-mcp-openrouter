---
id: TASK-19
title: Write the factory's Release and Feedback phases
status: In Progress
assignee: []
created_date: '2026-12-05T07:35:36Z'
updated_date: '2026-12-05T07:42:09Z'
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Slice 1 (implementer): phases/release.md on the Phase, Stage and Step Templates (R3, R4), roles/release-engineer.md (M6), and the one subsection "Its part in Release" in roles/manager.md.
2. Slice 2 (implementer): phases/feedback.md (F1, R5 pool-entry scoring, Impact by link to TASK-20's scale in phases/delivery.md), the Feedback duty in roles/product-analyst.md, the Feedback link in phases/planning.md.
3. Slice 3 (team lead): README "Where things are" rows and the Release and Feedback nodes of the Phase diagram re-read from the Stages; small in-place GLOSSARY edits for this task's own terms.
4. A fresh read-only agent checks the files against the design record and the templates (decision-to-heading mapping). No tester or polisher run on code: docs only; the read-only check takes the tester's place.
5. Agent docs review, a fresh agent-docs-reviewer each round, round limit 10; optional findings taken before deciding on another round.
6. Evidence in the notes, improvements, pull request, then wait for the manager.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Assumptions and setup (team lead, 2026-12-05):
- Docs only. No Docker, pnpm, npm ci or database was used or needed; only the skills restore and the Backlog CLI ran. Commit identity checked: the noreply address of main.
- Design-record rule from the brief: a later section wins over an earlier one, and a section over its Decisions-table row; what that does not settle goes to the manager.
- Impact levels are owned by TASK-20 in phases/delivery.md; this task links to them and defines none.
- Asked the manager (three messages): where in Release the Batch Branch is merged into main and what main holds after a rollback (writing to the recommendation meanwhile: merge as the first Step of Deploy and Verify, after the owner's yes); who cuts the Batch Branch (unowned in the factory, outside this task's files); the anchor of TASK-20's Impact scale.
<!-- SECTION:NOTES:END -->
