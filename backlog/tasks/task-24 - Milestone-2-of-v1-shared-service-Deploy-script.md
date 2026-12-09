---
id: TASK-24
title: 'Milestone 2 of v1-shared-service: Deploy script'
status: In Progress
assignee: []
created_date: '2026-12-07T20:56:26Z'
updated_date: '2026-12-09T13:00:05Z'
labels: []
dependencies:
  - TASK-23
documentation:
  - docs/specs/v1-shared-service/spec.md
  - docs/specs/v1-shared-service/milestone-map.md
type: feature
ordinal: 24000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 2 of 3 of Release Batch v1-shared-service (DRAFT-11, TASK-13), from the approved Milestone Map. Spec sections delivered: 4.1 mode: deploy, rollback, pause, restart, smoke, logs, what the script prints; the smoke step. Proof idea: node --test against the mocked API: the deploy's call order, a failed migration stopping before the service changes, a forged label without attestation refused, pause accepting already paused, the log watch's three endings, and no marker string in any output. Its Review checks P6 and P10 again on the changed release.yml (a duty, not ownership). Risks: Northflank's API shapes come from its docs, first live use in Release; the logs API pages at 1000 lines; pino lines are parsed for level only. Depends on: Milestone 1 (the workflow calls the script's modes; rollback uses Milestone 1's verification command verbatim, compared in this Review). Contract it fixes: the smoke step's invocation in release.yml (variable and argument names, exit status, output lines the deploy summary reads, who refuses checks: full without a smoke token); Milestone 3 builds the script to it. Expected Tasks: 6, possibly 8 or 9. At 9 it is delivered as the named split, 2a (read calls and migration run, image change, resume and rollout, summary, the smoke step and mode: smoke: P3, P4, P9; depends on Milestone 1) and 2b (rollback, pause, restart, logs: P8, P11, P12, P13; depends on 2a), as the Milestone Map says; the Team lead tells the Manager before Build. Merged by the Manager passing the head SHA it last read.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 P3 (spec §6): a migration run that does not end in SUCCESS stops the run before the service changes; an active run blocks a new one
- [ ] #2 P4 (spec §6): read calls first and stop-before-change on an unexpected answer; previous digest printed first; FAILED or timed-out rollout fails the run; a paused service is resumed and 409 not paused counts as success
- [ ] #3 P8 (spec §6): rollback deploys the earlier image by digest without checks, build or migration, only after verifying its attestation; a matching label without a valid attestation is refused
- [ ] #4 P9 (spec §6, R): the read calls answer as the script expects on the live API. Delivery: the read calls and the stop-before-change, through P4's tests; listed as not proven in Delivery. Release (open): the deploy run
- [ ] #5 P11 (spec §6): pause passes only once /healthz stops answering; restart waits for rollout and readiness; logs reads from since, prints only counts, times and memory percent, and ends passed, errors found or watch could not run
- [ ] #6 P12 (spec §6): the script never prints a response or error body, a token or an ID
- [ ] #7 P13 (spec §6): the schema state in the summary is the last migration tag of the deployed commit's journal for deploy, and of rolled_back_from's for rollback
<!-- AC:END -->
