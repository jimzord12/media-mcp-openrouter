---
id: TASK-92.2
title: Repair Planning decides how an order is proven by where its failure happened
status: Done
assignee: []
created_date: '2026-12-12T06:58:59Z'
updated_date: '2026-12-12T07:23:53Z'
labels: []
dependencies: []
parent_task_id: TASK-92
ordinal: 175000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-88. One principle: a small scenario proves a change only for a failure that happened in an agent asked the question directly. Files: jz-software-factory/phases/delivery.md (Repair Planning, Behaviour Check), and each line of the Machinery that repeats how an order is proven (roles/team-lead.md, GLOSSARY.md, factory-evaluation.md, docs/explain/).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Repair Planning says the Team lead asks, for each order, where its failure happened: in an agent asked the question directly, or in one busy with a long Assignment. An order of the second kind is marked Proven by Observation from the start, or gets one old-side run as a probe before the full count is spent. Proof: TASK-88's Behaviour Check, and the place in delivery.md that says it
- [x] #2 The Behaviour Check says that a scenario which hands the agent only the question tests whether the rule can be found, not whether an agent busy with a Task follows it, and says what follows a probe ruled right and one ruled wrong. Proof: the place in delivery.md that says it
- [x] #3 Every place of the Machinery that says how an order is proven agrees with the two above. Proof: a search named in the Implementer's report, and node scripts/check-links.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done in Repair Milestone 1 of Pit Stop 5 (TASK-92, pull request #118). Order TASK-88, proven by its Behaviour Check on attempt 1.
<!-- SECTION:NOTES:END -->
