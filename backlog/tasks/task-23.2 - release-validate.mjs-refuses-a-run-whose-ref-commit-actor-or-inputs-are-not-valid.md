---
id: TASK-23.2
title: >-
  release-validate.mjs refuses a run whose ref, commit, actor or inputs are not
  valid
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:15Z'
updated_date: '2026-12-07T21:10:05Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 1 (TASK-23). Spec 4.1, validate; P1 and P10 (their node --test part). Files: scripts/release-validate.mjs; tests: tests/release-validate.test.mjs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 It passes only on a tag ref whose name matches ^v[0-9]+\.[0-9]+\.[0-9]+$, whose commit equals expected_commit and is on main, with both the actor and the triggering actor on RELEASE_ACTORS and every input matching its pattern. Proof: node --test tests/release-validate.test.mjs
- [ ] #2 It refuses, one case each: a branch ref, a branch named like a version, a bad tag pattern, a commit other than expected_commit, a tag not on main, an actor not on the list, a triggering actor not on the list, github-actions[bot], an unset and an empty RELEASE_ACTORS. Proof: the same test
- [ ] #3 It refuses each bad input: mode, checks, expected_commit, persist_from, rolled_back_from, since. Proof: the same test
- [ ] #4 The actor checks run first, then the others. A refusal exits non-zero and prints the name of the check that refused and no value (no actor, ref, commit or input). Proof: the same test, with marker values that must not appear in the output
- [ ] #5 It uses Node built-ins only and reads its inputs from environment variables only. Proof: the same test, and the file's imports
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 yes (release.yml runs the script in every dispatched job; its check names are read in P14). 2 yes (it is the authorization of a production run). 3 yes (what a refused run prints). 4 yes. 5 no. Task Way: Contract First (signals 1, 2, 3).

Task start: commit 83e8d84cfd4e5eb87375d56f67aa67d0655e271e of task-23-release-workflow, 2026-12-07T21:10Z (the first Assignment, Task Contract Writing).
<!-- SECTION:NOTES:END -->
