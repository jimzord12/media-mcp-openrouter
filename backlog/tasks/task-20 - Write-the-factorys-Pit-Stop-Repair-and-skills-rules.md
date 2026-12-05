---
id: TASK-20
title: Write the factory's Pit Stop, Repair and skills rules
status: Done
assignee: []
created_date: '2026-12-05T07:35:37Z'
updated_date: '2026-12-05T08:47:40Z'
labels: []
dependencies: []
documentation:
  - docs/drafts/jz-software-factory-architecture-2026-12-04.md
  - docs/drafts/machinery-design-2026-12-04.md
type: docs
ordinal: 20000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Batch 2 of writing the JZ Software Factory (decision S9): write it beside today's protocol in jz-software-factory/, which is not in force until the Switch (TASK-22). Write with the factory's README, writing conventions, templates and glossary. The spec is the design record (later sections win over earlier ones, and over their Decisions-table row) and the machinery design (the design record wins over it). Docs only: no product code, and no change to AGENTS.md, CLAUDE.md, docs/company-protocol/ or the agent profiles. Runs the agent docs review, round limit 10. Behaviour check (RP1): none, because nothing here is in force yet.

Scope: the Pit Stop after each Milestone Flow (the machinery design's Pit Stop rules: Friction Reports and their inbox, Agent Quick Triage with Impact, Complexity and Risk, Owner Decision with Triage Cards, Repair, Catch-up), filling the placeholder in phases/delivery.md, and the Delivery Phase's Owner Needed mark read again; Repair's two checks (RP1: the form check and the behaviour check, with observation as the fallback, and 'one principle per Task' for machinery Tasks); how an installed skill is adapted (SK1); and TASK-18's open items R7-1 and R7-2 with round 7's two Notes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The Pit Stop and Repair are written on the templates inside the Delivery Phase, replacing its placeholder
- [x] #2 The machinery design's Pit Stop rules, RP1 and SK1 are carried, and R7-1, R7-2 and round 7's Notes are settled
- [x] #3 The agent docs review approves the change
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Slice 1: phases/delivery.md. The Pit Stop as Stages 9 to 11 of the Delivery Phase (Agent Quick Triage, Owner Decision, Repair) on the Stage and Step Templates, replacing the placeholder; the friction rule beside the Phase's other rules; the Impact scale under Agent Quick Triage; new Tunable Values prefixed Pit Stop, Repair or Behaviour Check; the Phase table, diagram and Owner Needed mark read again; R7-1, R7-2, R7-3, R7-4.
2. Slice 2: around it. roles/manager.md (one subsection, Its part in the Pit Stop), roles/team-lead.md (its part in Repair, Friction Reports), roles/reviewer.md (the Form Check), templates/step-template.md (SK1, the Overlay Skill rule), GLOSSARY.md (in-place edits for Pit Stop terms), README.md (rows in Where things are; Delivery node checked).
3. A fresh read-only agent checks the result against the two records and the templates and returns a decision-to-heading mapping; fixes.
4. Agent docs review, a fresh agent-docs-reviewer each round, limit 10; optional findings taken before deciding on another round.
5. Evidence, improvement proposals, pull request.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Assumptions (team lead, at the start): docs only, so no Docker, pnpm, npm ci, database or skills restore is run (the one skill used, agent-docs-review, is committed). No behaviour check (RP1), because nothing is in force. Commit identity checked: the noreply address of main. No tester or polisher: there is no code; the read-only check and the agent docs review take their place.

Decisions (team lead, with the reason; "manager" marks one the manager took or confirmed for the owner):
- The Pit Stop is Stages 9 to 11 of the Delivery Phase, and Delivery is done only when the Pit Stop after the Milestone has ended; the Pit Stop after a batch's last Milestone ends before Release starts (manager). Reason: Repair merges into the Batch Branch, which Release deletes.
- A Repair Milestone uses the Milestone Flow with Brief, Harden and Review replaced (Repair Briefing, Form Check, Behaviour Check); Repair's Steps 3 and 6 hand the Milestone to Stages described once, and the Step Template now allows that. Reason: the machinery design sends an order through the Milestone Flow, and describing the Flow twice would drift.
- The Form Check runs before the Behaviour Check. Reason: form fixes change the text, and the behaviour runs are the costly part.
- A Task that changes only the Machinery is worked without a Task Way; a fix that is code is delivered as code through the Milestone Flow. Reason: the Way Signals ask about code, and the two checks cannot judge code.
- Behaviour Check: the old side is red when at least one run is ruled wrong; the judge is not told the side; values not in the records: Repair Form Check Pass Limit 5 (today's limit for a change to existing agent docs), Behaviour Check Attempt Limit 2.
- Agent Quick Triage: a wait the Manager decides below the Triage Cards is not a counted Skip; in a Catch-up the card limit does not hold; the Catch-up count restarts at each Catch-up. Reason: the records do not settle them, and only this reading lets a Catch-up end with nothing open.
- A Friction Report carries its state (Open, Ordered, Watching, Closed) on the report, so "watching" sits on the report and not on the card; a Pit Stop log in the inbox counts Pit Stops and marks each one ended; the Manager merges its records itself in a records-only pull request. Reason: one Manager per Release Batch, so the next Pit Stop knows only what is written.
- The Impact, Complexity and Risk levels each got a one-line meaning (the records name the levels only).
- Friction that stops a Milestone: the Team lead decides the smallest unblocking fix and asks the Manager first when it changes the Machinery.
- An Overlay Skill is committed in the factory's skills/ folder (manager accepted). The Machinery Friction Inbox and the backlog are named in plain words; where they live becomes a Project Choice in TASK-22 (manager). The inbox, the Pit Stop records and the orders travel on the Batch Branch (manager).
- TASK-18's open items: the Manager's summary is recorded in the Milestone's backlog entry; Milestone Study marks the Milestone as under way; the Manager tells the waiting Team lead how a Spec Correction ended; Task Examination's list names the scope-adding case.
- The branch's twelve commits were squashed into one before the rebase onto TASK-19, to resolve its two conflicts once (README rows, manager.md subsections; both sides kept).

Evidence:
- Criterion 1: phases/delivery.md holds "## Agent Quick Triage", "## Owner Decision", "## Repair" with eleven Steps on the Step Template; the placeholder callout is gone. A fresh read-only agent checked heading levels, field order, Contains against headings and the Tunable Values; its eleven deviations were fixed or are listed as decisions above.
- Criterion 2: the same agent mapped every rule of the machinery design's Pit Stop rules and Unscheduled work and of the record's RP, SK and M6 to a file and heading; "missing" only for what the records leave open (when Idea Drafts reach the owner) and for two examples. The four TASK-18 items are answered in delivery.md (Result Recording, Milestone Study, the rule on a wrong spec, Task Examination).
- Criterion 3: agent docs review, ten rounds, a fresh agent-docs-reviewer each: 1 FINDINGS (3 Material, 7 Minor), 2 FINDINGS (3, 6), 3 FINDINGS (1, 8), 4 APPROVED (0, 8, all taken), 5 FINDINGS (2, 1), 6 FINDINGS (1, 6), 7 APPROVED (0, 3, all taken), then the rebase, 8 APPROVED (0, 3, all taken), 9 APPROVED (0, 8, all taken), 10 APPROVED (0 Blocking, 0 Material, 3 Minor). Nothing was edited after round 10.
- Verification: link and anchor check over jz-software-factory: 383 links, 0 broken; the same check on a scratch copy with one heading renamed reports 4 broken. Every factory file keeps its status line; no dash characters, conflict markers, dates, task ids or project paths in the added text. Commit identity: the noreply address on every commit. No Docker, pnpm, npm ci, database or skills restore was run: the task is documents only. No behaviour check: nothing is in force.

Open:
- Round 10's three Minor findings, not taken so that no text is unreviewed: R10-1 a Repair that ends with a Milestone of code does not write the Pit Stop log's ended mark (the rule is only in Repair Milestone Closing); R10-2 Behaviour Check's Done when third case also reads onto "more attempts"; R10-3 whether Form Check passes after a Behaviour Check rework count toward the limit. For the next reviewed change to delivery.md (TASK-21).
- Two Release Batches at once each see their own inbox and Pit Stop log until one is released (manager: keep in Open). A Behaviour Check whose branch took in another batch's Release compares sides that differ by more than the change.
- Where the Machinery Friction Inbox and the backlog live: Project Choices, TASK-22. Scenarios as evaluation cases: TASK-21. When Idea Drafts reach the owner: open in the records.
- roles/manager.md outside this task's subsection: the list "keeps these, and nothing else" names Agent Quick Triage but not Owner Decision, and "What it decides" does not name the Pit Stop.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Wrote the factory's Pit Stop inside the Delivery Phase: Agent Quick Triage, Owner Decision and Repair (11 Steps), with Friction Reports and their inbox, the Impact, Complexity and Risk scales, Catch-up, and Repair's Form Check and Behaviour Check on old and new instructions; how a Step's skill is changed and an installed skill adapted (Overlay Skills in the factory's skills/ folder); and TASK-18's open items, in jz-software-factory/. Nothing is in force until the Switch. Agent docs review approved in round 10. Decisions taken for the owner: Delivery is done only when its Pit Stop has ended, the batch's last Pit Stop ends before Release, and the Pit Stop's records travel on the Batch Branch.
<!-- SECTION:FINAL_SUMMARY:END -->
