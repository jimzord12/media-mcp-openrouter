---
id: DRAFT-3
title: 'Machinery Idea Draft: a Small Change Path for small, low-risk Work Requests'
status: Draft
assignee: []
created_date: '2026-12-05T07:35:02Z'
labels:
  - machinery
  - idea
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Machinery Idea Draft from the owner, 5 December 2026, from a review conversation about the factory. Not for version 1 unless the owner takes it up earlier.

Problem: a small change pays for the whole factory. An Enhancement Request or a Bug Report that needs one Task (Size Score 1) still runs every Planning Stage its path holds, a Milestone Map with its approval, a Team lead, and all eight Stages of the Milestone Flow. Most of those Steps exist to manage size, scope and coordination, which a one-Task change hardly has. The cost is the owner's time and the run's length, not quality.

Idea: a Small Change Path, a shorter route for small, low-risk Work Requests. Its rule is that it drops coordination, never a check that catches defects.

Kept in full, because they are what makes the factory's quality:
- The Task Way chosen by the Way Signals, with blind tests and the Referee. A yes to Way Signals 1 to 3 still means Contract First.
- Edge-case Search, and a Proof Walk that is shown able to fail.
- An independent Reviewer, and the Manager's Examine: it reads the diff and reruns the proof.
- The rule that a report is a claim, and the evidence in the pull request.

Candidates to drop or merge, each to be checked against the rule above:
- Option Shaping, when the request names one obvious change. The owner still gives a yes to the one option, so the first idea is not built by default without the owner's say.
- Capability Mapping and the Spec Size Re-check: one Task has one capability and cannot outgrow the cap unnoticed.
- Decomposition and Milestone Map Approval: the map is one Milestone of one Task.
- The Team lead layer: open question, since the Manager must not fill its context with hands-on work (see the Manager role).
- The Batch Branch: open question, since one Task could merge into it directly, or the path could keep it unchanged.

Entry, a proposal:
- The Work Request is a Bug Report, an Enhancement Request or a Performance Report, with a Size Score of 1. Never a Feature Request.
- The Manager proposes the path and the owner confirms it, so the owner keeps the choice of how much process a change gets.

Exit: when the work turns out bigger than one Task, or the spec turns out wrong, the request leaves the Small Change Path and goes through the full path from the Stage it reached. The same rule as a Spec Correction: nothing grows silently.

How to judge it: through the factory evaluation (subject S10 of docs/drafts/jz-software-factory-architecture-2026-12-04.md). Replay the same small cases on both paths and compare quality by hidden checks, as well as time and cost. The path is kept only if quality holds, because the owner puts quality over speed and automation over token savings.

Open questions:
- Is the Team lead needed for one Task, or can the Manager start the Engineers directly without losing its role?
- Should a Bug Report of Size Score 1 take this path by default?
- Does a batch of several small requests take the path together, or only a batch of one?
<!-- SECTION:DESCRIPTION:END -->
