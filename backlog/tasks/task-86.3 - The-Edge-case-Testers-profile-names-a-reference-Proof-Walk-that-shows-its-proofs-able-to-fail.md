---
id: TASK-86.3
title: >-
  The Edge-case Tester's profile names a reference Proof Walk that shows its
  proofs able to fail
status: To Do
assignee: []
created_date: '2026-12-12T00:29:54Z'
labels: []
dependencies: []
parent_task_id: TASK-86
ordinal: 161000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-77. File: .claude/agents/edge-case-tester.md ("The Proof Walk"), with its generated .codex/agents copy. One principle: a rule that asks for a showing points at one worked example of it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 "The Proof Walk" names docs/specs/v1-video-submissions/proof-walk-milestone-1/ (walk.mjs with able-to-fail.txt) as the reference for how a walk shows its proofs able to fail, for a brief to point at and the Edge-case Tester to reuse. Proof: the place in the file; Proven by Observation
- [ ] #2 The named path exists and the link check passes. Proof: node scripts/check-links.mjs
<!-- AC:END -->
