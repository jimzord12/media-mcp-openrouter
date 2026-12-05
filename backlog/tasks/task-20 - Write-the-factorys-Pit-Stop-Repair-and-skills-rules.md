---
id: TASK-20
title: Write the factory's Pit Stop, Repair and skills rules
status: In Progress
assignee: []
created_date: '2026-12-05T07:35:37Z'
updated_date: '2026-12-05T07:43:02Z'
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
- [ ] #1 The Pit Stop and Repair are written on the templates inside the Delivery Phase, replacing its placeholder
- [ ] #2 The machinery design's Pit Stop rules, RP1 and SK1 are carried, and R7-1, R7-2 and round 7's Notes are settled
- [ ] #3 The agent docs review approves the change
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
<!-- SECTION:NOTES:END -->
