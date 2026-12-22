---
id: TASK-67.6
title: A full deploy run's summary lists checks 1 to 17
status: In Progress
assignee: []
created_date: '2026-12-22T10:31:37Z'
updated_date: '2026-12-22T12:22:59Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-67
ordinal: 189000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 6 of Milestone 3 (TASK-67), spec section 4.3, 'The deploy's run summary': in scripts/northflank-deploy.mjs, SMOKE_CHECK_COUNTS.full becomes 17 and SMOKE_CHECK_LINE matches checks 1 to 17; basic stays 3. The only change to the deploy script.
Task Way: Test First. Looser than the default because the spec fixes both values and the summary's form does not change, so a contract would restate two sentences.
Way Signals: 1 no: the smoke lines' form and the summary's form stay as they are; only how many lines are accepted changes, and the spec names both values. 2 no: the summary reads lines and spends, deletes and authorises nothing. 3 no: a failed row is the summary's existing behaviour, now for more rows. 4 yes: both cases are tests that can be written against today's script and fail. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V21 (spec 5): a full run's summary fed 17 passing lines lists 17 rows; with check 15 failing, that row shows as failed; basic still counts 3. Proof: tests/northflank-deploy.test.mjs, the C21 and summary tests; they fail on today's script, which drops lines 12 to 17
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 3d46e44 (the Milestone's branch after TASK-67.5), 2026-12-22T12:17Z. Test First: the shared input of the Tester and the Implementer is the criterion and spec section 4.3, 'The deploy's run summary'.

## Task Check (Team lead, 2026-12-22)

Test First. Referee Rounds: 1, GREEN (joined work: code 5c41ca5 and tests 55a7c97). The Team lead read the code diff (two lines of scripts/northflank-deploy.mjs: SMOKE_CHECK_COUNTS.full is 17, SMOKE_CHECK_LINE matches 1 to 17; the Referee and the Implementer each searched the script and found no comment with the old count) and ran, in the Milestone's checkout on the joined work, npm test at the root: 2262 of 2262. The criterion's proof: tests/northflank-deploy.test.mjs, 1432 tests: the C21 test, 'smoke exit 1 with check 15 failing: failed, row 15 fail and the other 16 pass', 'a check numbered 18' and 'a check numbered 017' are ignored, and the reference full run of 17 rows in the C27, C28 and C30 tests; basic still counts 3 (the unchanged basic cases, and C21).

They fail on today's script: the Team lead ran the Tester's file against the unchanged script, on the Tester's branch: 156 of 1432 fail, the C21 test and the three new tests among them, and 1276 pass. The count is high because the file's shared fixtures give the reference full run, which most summary tests use. The Tester named the changed tests whose outcome does not depend on lines 12 to 17 and so pass either way (an out-of-order number, a duplicate, two final lines, a refusal, check 7 absent).

Nothing under shared/ changed, so its checks were not run.
<!-- SECTION:NOTES:END -->
