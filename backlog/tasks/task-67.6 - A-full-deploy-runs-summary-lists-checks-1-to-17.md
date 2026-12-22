---
id: TASK-67.6
title: A full deploy run's summary lists checks 1 to 17
status: To Do
assignee: []
created_date: '2026-12-22T10:31:37Z'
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
