---
id: TASK-19
title: Write the factory's Release and Feedback phases
status: Done
assignee: []
created_date: '2026-12-05T07:35:36Z'
updated_date: '2026-12-05T08:30:40Z'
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
- [x] #1 Release and Feedback are written as Phase files on the templates, with the Release Engineer's role file
- [x] #2 R3, R4, F1 and R5's pool-entry scoring are carried, and the Impact levels each have a meaning
- [x] #3 The agent docs review approves the change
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

Decisions (team lead unless marked; each with its reason):
- Manager, for the owner: Release Readiness works on the Batch Branch; the Manager merges it into the main branch as the first Step of Deploy and Verify, after the owner's yes, and deletes it; after a failed Release the main branch keeps the merge. Reason: R3 said "on main" before R4 existed, and R4 names no Stage.
- Manager, for the owner: the Manager cuts the Batch Branch from the main branch when the owner picks the batch, before Planning Intake (one bullet in planning.md, one sentence in manager.md). Reason: no factory file owned it.
- Manager, for the owner: records kept outside any batch (the pool, signal lists, Friction Reports of Release and Feedback) live on the main branch and reach it only by a records-only pull request; a batch's Manager merges it, and in Feedback the Product Analyst merges its own after checking the diff; picked entries are marked as taken. The manager flags the Product Analyst's self-merge to the owner.
- Manager: Release starts when every Milestone is through Delivery, its Pit Stop included; every role file says how it reports friction.
- Impact levels are not defined here: feedback.md links to phases/delivery.md#agent-quick-triage (TASK-20).
- Added beyond the record, each because a Step could not be walked without it: Release Candidate Cut and the "Release's own files" commits; the smoke Proof Walk's script as a checklist item; a failed deploy as a rollback trigger; the Release Log Watch Window set at 15 minutes (the record says "a short window"); checklist item 5 for a Release that would ship a rolled-back version; a fault found in Release fixed as one more Milestone the Manager approves; the signal list (one file for each Feedback run, with a glossary row); "not reproduced" signals still enter the pool; duplicates are also checked against batches not yet released; the Batch Branch name form batch/<name> (from R4).
- Owner Needed Marker: Release Readiness and Deploy and Verify are hollow, Deploy Approval filled, both Feedback Stages bare, read from the Steps.
- Step names are not used outside their own Phase file (link text names the Stage or Phase), so no glossary rows for Steps.
- No tester or polisher ran: docs only; an independent read-only check against the record and the templates took the tester's place.

Evidence:
- Criterion 1: phases/release.md, phases/feedback.md, roles/release-engineer.md exist; the independent check found every Phase, Stage and Step table with the template's fields in order, Contains matching the headings, Phase Accepts and Produces matching README's table, and all diagram marks matching the Steps.
- Criterion 2: the independent check's mapping table found no record rule missing or contradicted for R3, R4, F1, M6, R5; its two open points (batch/<name> missing, the Bug Report unscored) were then fixed or given their reason. Impact meanings: by link to TASK-20's scale; the manager passed the four meanings and they fit a user's signal.
- Criterion 3: agent docs review, nine rounds, a fresh agent-docs-reviewer each: FINDINGS (8 Material, 3 Minor), FINDINGS (1 Blocking, 2 Material, 2 Minor), FINDINGS (2 Material, 3 Minor), APPROVED (5 Minor), FINDINGS (2 Material, 2 Minor), FINDINGS (1 Material, 3 Minor), FINDINGS (1 Material, 4 Minor), APPROVED (4 Minor), APPROVED (4 Minor). Rounds 4 and 8's optional findings were taken before the next round. Round 9's four Minor findings (R9-1 to R9-4) are not taken, so that the last verdict covers the text as it is; they wait for the pass after the rebase on TASK-20.
- Verification: link check over all of jz-software-factory (script in the scratchpad): 327 links, 1 unresolved, the expected delivery.md#agent-quick-triage. Diff read for secrets, private identifiers and local paths: none. Commit identities: noreply only. No Docker, pnpm, npm ci or database: docs only.
- Behaviour check (RP1): none, nothing is in force.

Open: the Impact link and two friction links resolve only once TASK-20 is on main; TASK-20's delivery.md and team-lead.md need a link to release.md for the Batch Branch catch-up; README's "Release starts when the last Milestone is merged" (TASK-20); the glossary's Friction Report row (TASK-20); manager.md's own lists do not hold its Release duties (R3-6, R8-5); what a Product Analyst does with a records pull request that holds more than records (R9-5); R9-1 to R9-4; routing to a project's deploy procedure, issue tracker and logs (the Switch).

Manager's approval (2026-12-05): criteria 1 and 3 confirmed. Criterion 2 confirmed with this note: the part 'each Impact level has a meaning' is met by the link to TASK-20's scale in phases/delivery.md, which resolves once TASK-20 merges. Round 9's Minor findings R9-1 to R9-4, the manager.md lists (R3-6, R8-5) and R9-5 go to TASK-21's brief; the text is not changed here. TASK-19 merges first; TASK-20 rebases on it and adds the cross links.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Wrote the factory's Release phase (Release Readiness, Deploy Approval, Deploy and Verify: 13 Steps, the Batch Branch merged into main by the Manager after the owner's yes, rollback and a failed Release) and Feedback phase (Signal Collection and Signal Triage: 7 Steps, the Size Score at pool entry, a Blocker told to the owner at once, no replies to users), with the Release Engineer role, in jz-software-factory/. Records kept outside any Release Batch live on the main branch and arrive by records-only pull requests. Nothing is in force until the Switch. Agent docs review approved in round 9. The Impact meanings are TASK-20's and are linked.
<!-- SECTION:FINAL_SUMMARY:END -->
