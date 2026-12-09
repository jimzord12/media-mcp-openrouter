---
id: TASK-24.1
title: >-
  A deploy stops before any change when a read call or the migration run is not
  as expected
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:15Z'
updated_date: '2026-12-09T13:02:24Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 62000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 2 (TASK-24). Spec 4.1 mode: deploy, script steps 3.1 to 3.4; what the script prints. Criteria P3, P4 (its read-call and previous-digest parts), P12 for these paths. Files: scripts/northflank-deploy.mjs (new); tests: tests/northflank-deploy.test.mjs. Its contract fixes the module's shape, the env names and the output rule that later Tasks extend.
Way: Contract First. Way Signals: 1 yes (the script's CLI, env names and output lines are used by release.yml and later Tasks); 2 yes (it holds the Northflank token and changes production); 3 yes (what the Release Engineer sees when a call fails); 4 yes, every criterion is testable against a mocked API; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Read calls come first: the service, then the job, then the job's runs (every page). A missing field, an unexpected status or a non-2xx answer stops the run with no write call made. Proof: node --test tests/northflank-deploy.test.mjs, the recorded call list
- [ ] #2 A migration run still active (RUNNING or not concluded) refuses the deploy before any write. Proof: the same test
- [ ] #3 The digest the service runs now is printed before any write call. Proof: the same test, output order against the call list
- [ ] #4 The migration run starts on the new digest with node dist/db/migrate.js and is polled for at most 10 minutes; FAILED, any other status, or the timeout stops the run with no service update call made. Proof: the same test with an injected clock
- [ ] #5 The output never holds a response or error body, a token, an ID or the origin. Proof: the same test, marker strings in every mocked body and ID
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 280af93895965cdf4793a5e923f52388099c6e73, 2026-12-09T13:02:24Z.
<!-- SECTION:NOTES:END -->
