---
id: TASK-17
title: Write the factory's Planning and Decomposition phases
status: Done
assignee: []
created_date: '2026-12-05T00:24:01Z'
updated_date: '2026-12-05T01:35:41Z'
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
- [x] #1 Planning and Decomposition are written as Phase files whose Stages and Steps follow the TASK-16 templates
- [x] #2 The Product Analyst and Solutions Architect roles, the nine Stack Choice categories and the batch size cap match M4, M5 and R5
- [x] #3 The agent docs review approves the change
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Slice 1: phases/planning.md - the Phase, its five Stages and their Steps on the templates; Release Batch rules (R1, R2); Planning Paths and approvers (P1, P2); Size Score, Batch Size Cap and anchors as Tunable Values (R5); skills on Steps (P0).
2. Slice 2: phases/decomposition.md - the Phase, its three Stages and their Steps (D1, D2), approver by input kind.
3. Slice 3: roles/product-analyst.md and roles/solutions-architect.md (M4, M6) with the Stack Choice rule and its nine categories (M5).
4. Slice 4: README routing rows; glossary: Step names added, rule clauses trimmed from entries whose owning file now exists.
5. Fresh read-only check of the files against the design record and the templates; fix gaps.
6. Agent docs review loop, a fresh agent-docs-reviewer each round (up to 5 rounds, the manager's limit), to APPROVED.
7. Evidence (decision ID to file and heading), pull request.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Assumptions and decisions (team lead, 2026-12-05):
- The team lead writes the slices itself, as in TASK-16: the prose needs the whole design record in context, so an implementer's brief would cost a second full read. Independence comes from a fresh read-only checker and the agent docs reviewers. No tester by mutation and no polisher: docs only.
- Setup: commit identity checked (noreply). Docker, pnpm, npm ci and a test database skipped: nothing is built or tested. Installed skills restored.
- Inside the design record a later section wins: Run by follows M6, not the P2 and D2 tables.
- Decision IDs and dates stay out of the factory files; the mapping lives in the evidence.

Decisions taken by the manager on the owner's behalf (2026-12-05):
- A Planning run for a Spec Correction is exempt from both size checks, like the Urgent Bug Batch, and still gets a Size Score. Guard: a Spec Correction only corrects the running batch's spec; a change that adds scope is a new Work Request for the pool. Reason: a Milestone waits on the correction and the record gives no way to split a batch in Delivery.
- Step names get no glossary entry unless used outside their own Phase file: the Step's table is its definition. One line added to the glossary's Rules for terms, and one sentence to the Process Element Template's rule on glossary terms. TASK-18 follows this line.
- The Milestone Task Limit is a Tunable Value owned by phases/delivery.md (TASK-18); Decomposition names it and links there. The link resolves once both branches are on main.
Decisions taken by the team lead:
- What one Step hands the next inside a Stage is described in plain words, under the same glossary rule (the team lead's extension of the manager's line, to avoid coining about 20 more terms).
- Rules live under the element that applies them, because a Phase file may hold no ## heading but Stages and Tunable values: Size Score under Request Classification, the cap under Batch Size Check, the paths table under Planning Path Selection, approvers under the two approval Stages. The Stack Choice rule lives in roles/solutions-architect.md (it is about who decides).
- Spec Approval and Milestone Map Approval repeat in Rounds. Replaced by the manager at the pull request: the Rounds are bounded by one Tunable Value, the Approval Round Limit (3), owned by phases/planning.md; past it the Manager takes what is still open to the owner. Reason: no limit is an unbounded loop.
- Strictest path: the paths table is ordered strictest first; a mixed batch takes its highest row; each request's part of the spec keeps its own kind's form. Mixed batch approver in Decomposition: the owner if any Feature, Enhancement or Performance input is present.
- A Work Request with the top Size Score is split by the Product Analyst and the owner picks which parts stay (the record says only 'split it first').
- The examined Draft Spec goes to the Manager after the fresh Reviewer and before the approver (M6); the size re-check runs first in Spec Approval so a split happens before review.
- The Milestones are recorded 'in the project's backlog': the Factory Core does not name a tool.

Review (agent docs review, the whole review loop for this docs-only task), 2026-12-05:
- Check against the record and the templates (fresh read-only agent): every in-scope statement of P0, P1, P2, R1, R2, R5, D1, D2, M4, M5, M6 carried or left out as a non-rule; 27 structure and term problems reported, fixed except those declined below.
- Round 1: FINDINGS, 0 Blocking, 2 Material, 5 Minor, 2 Notes. Materials and Minors fixed (R1-3 in part); Notes declined.
- Round 2: FINDINGS, 0 Blocking, 2 Material, 4 Minor, 3 Notes. Materials and Minors fixed; R2-8 fixed; R2-7 recorded for TASK-18.
- Round 3: APPROVED, 0 Blocking, 0 Material, 5 Minor, 4 Notes. Taken after the verdict, as the reviewer worded them: R3-1, R3-2, R3-3, R3-5. Declined: R3-4 (the two Phase files and the two role files open in slightly different shapes; cosmetic).
Decisions taken in the check and the review (team lead; for the manager to confirm):
- The Chosen Option holds the Statement of Intent, and each Step of Planning hands on what it accepted with what it added, so no input is lost between sessions.
- Planning Intake records on the Work Requests; later Handovers of Planning are files in the repository, where the spec file will be.
- A re-run of Decomposition after a Spec Correction: merged Milestone untouched and a new Milestone for the change; the Milestone under way takes the changed section and continues; a Milestone not started is changed in place.
- A Work Request re-scored at the Split Size Score in Spec Approval goes back to the pool to be split.
- The Solutions Architect asks the approver for the yes and writes it down, in both Sign-off Steps.
- The hosting examples of the Stack Choice categories are generic (the record's two are this project's own hosts; the Factory Core names no project). The other eight rows keep the record's examples.
- No Size Score 5 anchor row: the Split Size Score row carries it, so one cell changes it.
Open for other tasks: delivery.md (TASK-18) owns the Milestone Task Limit and should link Planning's rule that a Spec Correction only corrects; the Manager's role file should point at its duties in Planning and Decomposition; Feedback (batch 2) scores a Work Request when it enters the pool, by Planning's scale; where a spec file and the project's backlog live is not yet a Project Choice.
Final verification, 2026-12-05: 12 factory files; status line on line 3 of each; LF only; all relative links and heading anchors resolve except decomposition.md -> delivery.md#tunable-values (TASK-18's file, expected); planning.md 1 Phase, 5 Stages, 15 Steps; decomposition.md 1 Phase, 3 Stages, 8 Steps; every element has the seven base fields in order and Contains matches its child headings; 9 Stack Choice categories. Behaviour check (RP1): none, nothing is in force.

After the manager's examination of the pull request, 2026-12-05:
- Approval Round Limit (3) added as a Tunable Value in phases/planning.md; both approval Stages name it; glossary row added.
- Spec Writing stays filled on Planning's Stage diagram: the Assumptions Check runs on every Planning Path with the owner (P2: 'Stage 4 needs the owner for the assumptions check'), and the README's filled Planning depends on it. Reported to the manager.
- Round 4 (on that change): FINDINGS, 0 Blocking, 1 Material, 4 Minor, 3 Notes. Material and Minors fixed.
- Round 5 (on that change): APPROVED, 0 Blocking, 0 Material, 2 Minor, 1 Note. R5-1 taken after the verdict as worded; R5-2 declined (the rule stays in one place); R5-3 left for the Manager's role file (TASK-18): whose yes is recorded when the owner decides past the limit on a path the Manager approves, and who keeps the Round count.
- Verification rerun: 12 files, LF only, all links resolve except the expected delivery.md one.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Wrote the factory's Planning phase (5 Stages, 15 Steps: Release Batch rules, Planning Paths and approvers, Size Score, Batch Size Cap and Approval Round Limit) and Decomposition phase (3 Stages, 8 Steps), with the Product Analyst and Solutions Architect roles and the nine Stack Choice categories, in jz-software-factory/. Nothing is in force until the Switch. Agent docs review approved in round 5. Decisions taken for the owner: a Spec Correction is exempt from the size checks and may not add scope; Step names get no glossary entry unless used outside their Phase file; the Milestone Task Limit is owned by Delivery.
<!-- SECTION:FINAL_SUMMARY:END -->
