---
id: DRAFT-3
title: 'Machinery Idea Draft: a Small Change Path for small, low-risk Work Requests'
status: Draft
assignee: []
created_date: '2026-12-05T07:35:02Z'
labels:
  - machinery
  - idea
  - after-v1
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Absorbed, 9 December 2026:** this idea is now part of the JZ Factory design book, `docs/drafts/jz-factory-book/` (see its chapter 7). Read the book, not this draft, for the current design.

Machinery Idea Draft, 5 December 2026, from a review conversation about the factory. The idea of a lighter path for small, simple changes is the owner's; the lists below are the proposal of the agent that wrote this draft, and nothing in them is agreed. Not for version 1 unless the owner takes it up earlier.

Problem: a small change pays for the whole factory. An Enhancement Request or a Bug Report that needs one Task (Size Score 1) still runs every Planning Stage its path holds, Decomposition with Milestone Map Approval, a Team lead, and all eight Stages of the Milestone Flow. Many of those Steps exist to manage size, scope and coordination, which a one-Task change hardly has. The cost is the owner's time and the run's length.

Idea: a Small Change Path, a shorter route for small, low-risk Work Requests. Its one rule: it drops coordination, never a Step that catches defects. The owner puts quality over speed and automation over token savings, so a Step whose job is unclear stays.

Planning, Step by Step (anchors in jz-software-factory/phases/planning.md):
- Kept: Request Classification, Batch Size Check, Planning Path Selection. They are what decides that a request may take this path.
- Kept: Assumptions Check, Spec Drafting, Spec Review, Draft Spec Examination, Spec Sign-off. They catch a wrong or untestable spec.
- Kept: Spec Size Re-check. The Size Score is a guess made before the spec exists, and this Step is the one that sees the work outgrow Size Score 1. It is what triggers the Exit below.
- Kept as each kind's Planning Path has it: the Intent Interview runs short for an Enhancement Request or a Performance Report, and does not run for a Bug Report.
- Candidate to drop: Option Shaping, when the request names one obvious change. This reverses Option Shaping's own rule that no batch skips it "because the first idea looks good enough", so it is the owner's choice. A middle way: the owner gives an explicit yes to the one option instead of choosing among several.
- Capability Mapping already runs only when a batch holds several independent capabilities, so one small request skips it today. It becomes a question only if several small requests share a batch (an open question below).

Decomposition (jz-software-factory/phases/decomposition.md):
- Candidate to drop: the whole Phase, with Milestone Map Approval. The map is one Milestone of one Task. Milestone Recording, or what replaces it, still has to record the Milestone somewhere.

Delivery (jz-software-factory/phases/delivery.md):
- Kept: the Task Way chosen by the Way Signals, with blind tests and the Referee where its Task Way has them. A yes to Way Signals 1 to 3 still means Contract First.
- Kept: Edge-case Search, and a Proof Walk shown able to fail.
- Kept: Review by an independent Reviewer, and Examine: the Manager reads the diff and tests the evidence.
- Kept: Evaluation Case Recording, because judging this path needs the cases (below), and the Pit Stop after the Milestone.
- Open: the Team lead. For one Task it may be overhead, but the Manager must not fill its context with hands-on work (jz-software-factory/roles/manager.md).
- Open: the branches. Keep the Milestone's branch as Delivery has it, or build the Task on the Batch Branch with no Milestone's branch of its own. Either way, the main branch holds released work only.
- Every other Delivery Step is kept.

Entry, a proposal:
- The Work Request is a Bug Report, an Enhancement Request or a Performance Report, with a Size Score of 1. Never a Feature Request.
- The Manager proposes the path and the owner confirms it, so the owner keeps the choice of how much process a change gets.

Exit: when the Spec Size Re-check, Task Cutting or a Spec Correction shows more than one Task, or a spec that is wrong, the request leaves this path and goes through the full path from the Stage it reached, after the Stages this path dropped before that point have run. For example, an Enhancement Request that Task Cutting shows to be two Tasks first gets its Option Shaping and its Milestone Map Approval, with the owner. Nothing grows silently.

How to judge it: by Factory Evaluation (jz-software-factory/factory-evaluation.md). A Replay runs one Task from its starting commit, judged by its Hidden Checks, so it can compare the Tasks the two paths produce. It cannot measure what the path drops above the Task: the Planning Stages, Decomposition and the Team lead. Judging those needs more than a Replay, and the experiment design, which is not written yet, has to say how. The path is kept only if quality holds.

Related: DRAFT-2 (lanes and targeted runs) asks the same question from another side, "what a targeted run skips". Whatever each skipped Step assumes about its input has to be supplied or checked in both.

Open questions:
- Is the Team lead needed for one Task?
- Should a Bug Report of Size Score 1 take this path by default?
- Does a batch of several small requests take the path together, or only a batch of one?
<!-- SECTION:DESCRIPTION:END -->
