---
id: TASK-21
title: Write how the factory captures evaluation cases
status: Done
assignee: []
created_date: '2026-12-05T07:35:38Z'
updated_date: '2026-12-05T09:23:51Z'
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
- [x] #1 The case format, its capture Step in Delivery and its home are written on the templates
- [x] #2 E1's input, hidden checks and measures are carried, with the open questions named
- [x] #3 The agent docs review approves the change
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Slice 1 (implementer): Factory Evaluation. New jz-software-factory/factory-evaluation.md (what a case is, Hidden Checks, measures, home, Evaluation Benchmark, open questions, Tunable values), new templates/evaluation-case-template.md (the case file's form), the capture Step Evaluation Case Recording in Delivery's Close, the small Build and merge rules it needs, glossary and README rows, role file lines.
2. Slice 2 (team lead, small edits): leftovers R10-1..3 (delivery.md), R9-1..5 (feedback.md, planning.md, manager.md, product-analyst.md, release.md), manager.md's own lists.
3. Proof: decision-to-heading mapping, and a fresh read-only agent's check against the record and the templates.
4. Agent docs review, round limit 10, fresh agent-docs-reviewer each round.
5. Evidence, improvements, pull request, report to the manager.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Assumptions (team lead, 2026-12-05): docs only, so no Docker, pnpm, database, unit tests, tester or polisher run; the read-only check and the agent docs review take their place. Behaviour check (RP1): none, nothing is in force. Glossary already holds the five Factory evaluation terms (TASK-16); this task writes the rules around them.

Decisions (team lead, 2026-12-05), each with its reason:
- Two new files: jz-software-factory/factory-evaluation.md owns the rules (what a case is, Hidden Checks, measures, home, scenarios, the Evaluation Benchmark, what is not decided), and templates/evaluation-case-template.md gives the form. Reason: a template gives a form and owns no rule, as the Project Choices Template does.
- The capture Step is Evaluation Case Recording, first Step of Close, run by the Team lead after the Manager's approval. Reason: code, tests and evidence are final then, the pull request exists to be named, and Prove does not have to write cases again after each send-back.
- A Milestone's pull request is merged with a merge commit, never a squash or a rebase (manager's decision on my question 1, taken for the owner). Reason: each case names commits that must stay reachable.
- Who picks the Evaluation Benchmark, who runs a Replay and how are written as open (manager agreed, question 2). No Step runs a Replay.
- Build writes down a Task's start (commit and time) and keeps the approved Task Contract in the Task's entry. Reason: E1's input needs both and neither was kept anywhere.
- Evidence Writing's cost line is now for each agent the Team lead started, with its role, Task (or order and side), model and money. Reason: E1 asks for money and each agent's model; the Referee and a Behaviour Check's runs and judges had no line.
- Review findings and Review Rounds are recorded as the Milestone's numbers; work on the whole Milestone is in no case's cost. Reason: Review reads the whole Milestone, and E1 does not say how to split it.
- A test that checks several Tasks belongs to the last of them built. Reason: that Task's starting commit holds the others.
- A Task that changes the Machinery gets no case of its own; each order whose Behaviour Check ran gets a case of its scenario (RP: every scenario is a stored case). Reason: such a Task has no tests, so no Hidden Checks. This narrows E1's "every Task"; flagged to the manager.
- R10-1: a Repair Milestone of code also writes the Pit Stop log's ended mark. R10-2: Behaviour Check's third Done-when case is "not done in this Pit Stop, change off the branch". R10-3: every Form Check pass counts toward the limit, also after a Behaviour Check rework; with none left the Manager reads the rework. Reason: the same rule as for a fix sent back from Examine.
- R9-5: the Product Analyst merges the records alone in a pull request of their own, closes the first pull request, leaves the rest on its branch and tells the owner. Reason: Feedback waits for no answer, and changes neither software nor Machinery. This replaces "waits for a Manager"; flagged to the manager.
- R9-1 to R9-4 taken as wording. manager.md: Release decisions and send-ups moved from "Its part in Release" into "What it decides" and "What it sends up"; Pit Stop decisions listed; the "keeps these" list now holds the owner's decisions it brings, the Batch Branch work, the merges and its records.

Evidence (2026-12-05):
- Criterion 1: format = templates/evaluation-case-template.md (two forms); capture Step = phases/delivery.md "### Evaluation Case Recording" on the Step Template's seven rows; home = factory-evaluation.md "## Where a case lives". Read-only check: rows exact and in order, Close's Accepts/Produces chain matches, status lines and Tunable Values Block by the rules.
- Criterion 2: factory-evaluation.md "## What is captured" (input, Hidden Checks, measures table), "## Scenarios of a Behaviour Check", "## The Evaluation Benchmark", "## What is not decided yet" (runs per setting; reliable token counts; who picks and who replays). Read-only check of 28 statements of S10, E1, RP and R4: none missing; its five must-fix items were fixed with round 1.
- Criterion 3: agent docs review, six rounds, a fresh agent-docs-reviewer each: FINDINGS (1 Blocking, 4 Material, 6 Minor, 2 Notes), FINDINGS (2 Material, 5 Minor, 2 Notes), APPROVED (5 Minor, 3 Notes), APPROVED (2 Minor, 2 Notes), FINDINGS (1 Material, 2 Notes), APPROVED (1 Note). Rounds 4 to 6 reviewed only the diff of the fixes taken after an approval. All Blocking, Material and Minor findings fixed. Declined or deferred Notes: R1-N1, R3-N1, R3-N3, R4-N1, R5-N1, R5-N2, R6-N1.
- Verification: script over every .md in jz-software-factory: 0 broken links or anchors, every file has the status line, 0 em dashes. Commit identity noreply on every commit. No Docker, pnpm, database or unit tests: docs only. Behaviour check: none, nothing is in force.

Open: where a project keeps its folder of Evaluation Cases (the Switch, TASK-22); a Batch Branch taken in partway through a Task leaves a starting commit from before the take-in (experiment design); whether an Urgent Bug Batch counts toward Evaluation Benchmark Start; nobody examines a case file's content beyond the Manager's check that it exists; Request Classification is used in delivery.md without a glossary row (older miss).

Manager's approval (2026-12-05): criteria 1 to 3 confirmed. Both flagged decisions confirmed and recorded as taken for the owner: (1) a Task that changes only the Machinery gets no case of its own, its order's Behaviour Check scenario is the case; (2) R9-5 as written: the Product Analyst merges the records alone, closes the first pull request, leaves the rest on its branch and tells the owner.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Wrote how the factory captures evaluation cases: factory-evaluation.md (the Evaluation Case's input, Hidden Checks and measures, Behaviour Check scenarios as cases, the Evaluation Benchmark, and what is not decided yet), the Evaluation Case Template, and Evaluation Case Recording as the first Step of Close, with Build recording each Task's start and Milestones merged keeping their commits. Also took TASK-19's and TASK-20's leftovers and brought the Manager's own lists in line. Nothing is in force until the Switch. Agent docs review approved in round 6. Decisions taken for the owner: Milestone pull requests are merged without a squash; a Machinery-only Task gets no case of its own; who picks the benchmark and runs a Replay stays open.
<!-- SECTION:FINAL_SUMMARY:END -->
