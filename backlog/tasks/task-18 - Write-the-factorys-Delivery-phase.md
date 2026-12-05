---
id: TASK-18
title: Write the factory's Delivery phase
status: Done
assignee: []
created_date: '2026-12-05T00:24:02Z'
updated_date: '2026-12-05T01:48:49Z'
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
- [x] #1 Delivery is written as a Phase file whose Milestone Flow Stages follow the TASK-16 templates and the DN names
- [x] #2 The Task definition, the three Task Ways with their signals, and the Tester, Referee and Edge-case Tester match T1, T2, W1, W2, B1 and DN
- [x] #3 The agent docs review approves the change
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Assumptions and decisions (team lead, 2026-12-05):
- The team lead wrote the files itself: prose that needs the whole design record in context. Independence comes from a fresh read-only coverage checker and a fresh agent-docs-reviewer each round. No tester by mutation, no polisher: docs only.
- Setup: commit identity checked (noreply). Docker, pnpm, npm ci and a test database skipped: nothing is built or tested. Installed skills restored.
- Task Way shape: no new template level. Build is one Stage with fixed Steps; each Task Way is a row of a table under Build that says which Steps it runs. Build repeats in Rounds, one Task each.
- Owner Needed mark: Delivery stays hollow. Only Review is hollow (the owner decides a finding that is a real risk, after the Review Round Limit). To be read again when the Pit Stop is written.
- Tunable Values in phases/delivery.md: Milestone Task Limit 8 (manager: Delivery owns it, Decomposition links), Task Criteria Limit 5, Task File Limit 8, Referee Round Limit 3, Review Round Limit 3 (from today's protocol), Milestone Report Picture Limit 6 (P8 "five or six"), Factory Default Task Way Contract First.
- Gaps in the record filled by the team lead: the Implementer writes the Task Contract in an Assignment of its own (W1 names no writer; the Team lead examines it). The Way Signals set the loosest Way a Task may take, whatever the project's Default Task Way; when unsure, the stricter reading. W2's "in addition" for Build then Test is read as "signals 1 to 3 are all no". "The Tester never sees the code" is read as the code the Implementer writes for the Task. After the Referee Round Limit the Team lead decides what changes and the Way runs again. The Referee edits neither side. Review findings are "must be fixed" or "optional" (no new severity terms). A Task whose cut or criteria change is examined again by the Manager.
- Spec Correction: Tasks that need the answer wait until the corrected spec is approved; Tasks the answer cannot change go on. The record's table cell says "spec edit before the Milestone continues": for the manager to confirm.
- New role file roles/engineer.md holds what is true of every Engineer, so the four Engineer files do not repeat it. Reviewer and Scout files are written generically, because other Phases start them too.
- Glossary: added Milestone Notes and milestone evidence; trimmed rule clauses from Manager, Team lead, Tester, Referee, Edge-case Tester, Polisher, Task Tests; brought Test First and Proof Walk in line with Delivery. No rows for Step names (manager's decision).
- Left out on purpose: Backlog as the place of record and P7's attach command and size limits (the Factory Core names no tool or project); the cost line's stage two; "Task notes becomes Backlog notes" (declined in TASK-16); the context-window sizes (T1 leaves token counts out).

Review (agent docs review; for this docs-only task it is the whole review loop), 2026-12-05:
- Coverage check (fresh read-only agent, files against both records and the templates): mapping complete; 10 disagreements and the form departures answered (fixed, or kept as a listed decision).
- Round 1: FINDINGS, 0 Blocking, 7 Material, 4 Minor. All fixed.
- Round 2: FINDINGS, 0 Blocking, 5 Material, 4 Minor. All fixed. Deferred: the link to Planning's file and how long a Spec Correction waits (TASK-17); which file each role reads at start (the Switch).
- Round 3: FINDINGS, 0 Blocking, 2 Material, 3 Minor. All fixed.
- Round 4: APPROVED, 0 Blocking, 0 Material, 6 Minor, 2 Notes. All eight taken after the verdict, as the reviewer worded them.

Final verification, 2026-12-05: 19 factory files; status line on line 3 of each; 175 relative links and anchors resolve; LF only; delivery.md has 8 Stages and the Tunable Values Block, 32 Steps, each Step table with the seven fields in order; no limit written as a number in a sentence; 143 glossary rows, 0 duplicates. Behaviour check (RP1): none, nothing is in force.

Manager's answers on the pull request, 2026-12-05: the Spec Correction wording is kept (only the Tasks that need the answer wait); the team lead's decisions are confirmed, the Task Contract writer included.
Round 5 (agent docs review, at the manager's request, over the edits made after round 4): APPROVED, 0 Blocking, 0 Material, 3 Minor, 2 Notes. Nothing edited after it, so the branch holds no unreviewed text. Left open for the next reviewed change to these files: R5-1 a Test First Task whose criteria change at the Referee Round Limit is not named for re-examination; R5-2 'split, or merged' does not fit a Task that fails Task Test 3; R5-3 team-lead.md 'What it sends up' lacks the Task brought for re-examination.

Rebase and rounds 6 and 7, 2026-12-05:
- Rebased onto main after TASK-17 (9ce5ad1), with the manager's go. One conflict, in README "Where things are": both tasks' rows kept. GLOSSARY.md merged without conflict.
- Fitted to what TASK-17 put on main: the 32 Step names now carry capitals, as the glossary's "Rules for terms" says; Delivery links to Planning and Decomposition for a Spec Correction (the Manager starts a run of Planning; it is not sent to the Work Request Pool); Tasks and status are in "the Milestone's entry in the project's backlog", Decomposition's wording; Decomposition's link to delivery.md#tunable-values resolves.
- roles/manager.md answers TASK-17's two open notes: the Manager keeps the Round count of an approval Stage, written on the draft; a yes is recorded as the yes of whoever gave it.
- Round 5's three Minor findings fixed before round 6.
- Round 6 (after the rebase): FINDINGS, 0 Blocking, 1 Material, 2 Minor, 2 Notes. Material and Minor fixed. Notes: where the backlog lives is not yet a Project Choice (deferred with TASK-17's open point); the Manager's "nothing else" list not changed.
- Round 7: APPROVED, 0 Blocking, 0 Material, 2 Minor, 2 Notes. Nothing edited after it. Open for the next reviewed change: R7-1 Result Recording does not say where the Manager's summary is recorded; R7-2 nothing marks the Milestone's entry as under way, while team-lead.md says the entry holds the status; notes R7-3 (who tells the waiting Team lead how a Spec Correction ended) and R7-4.
- Verification rerun on the last content commit: 23 factory files; status line on line 3 of each; 247 relative links and anchors resolve; LF only; no conflict marker; delivery.md 8 Stages and the block, 32 Steps, 32 of 32 Step tables in order; 144 glossary rows, 0 duplicates; no limit as a number in a sentence.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Wrote the factory's Delivery phase in jz-software-factory/: the Milestone Flow's eight Stages (Brief, Research, Build, Harden, Review, Prove, Examine, Close) with 32 Steps, the Task Tests and limits, the three Task Ways under Build with Contract First as the factory default and the Way Signals, the blind Tester and the Referee beside the Implementer, and ten role files from the Manager to the Scout. Nothing is in force until the Switch. Agent docs review approved in round 4, round 5 after later edits, and round 7 after the rebase onto TASK-17. Decisions taken for the owner: the Implementer writes the Task Contract and the Team lead examines it; on a Spec Correction only the Tasks that need the answer wait.
<!-- SECTION:FINAL_SUMMARY:END -->
