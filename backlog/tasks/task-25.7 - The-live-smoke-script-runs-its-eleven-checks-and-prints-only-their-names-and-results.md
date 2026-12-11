---
id: TASK-25.7
title: >-
  The live smoke script runs its eleven checks and prints only their names and
  results
status: In Progress
assignee: []
created_date: '2026-12-10T23:08:57Z'
updated_date: '2026-12-11T00:05:13Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 105000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 7 of Milestone 3 (TASK-25). Spec 4.2 'The live smoke script'. Criterion L5 (and L6's Delivery part). Files: shared/scripts/smoke-live.mjs (new); tests: a new shared/tests/integration/smoke-live.spec.ts and support modules in shared/tests/support/. Cites TASK-24.3's C26 (output and exit codes) and TASK-24.4's S6 (command and env). Depends on Tasks 2 and 6. Broken cases come from a stub server or test doubles inside the spec, never product code.
Way: Contract First. Way Signals: 1 yes (release.yml's smoke step and the deploy summary read its env and output); 2 yes (it carries the smoke user's token and checks the admin refusals); 3 yes (its refusals and exit codes); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Run as S6 invokes it (no argument, the six env names, SMOKE_ALLOW_LOOPBACK_HTTP=1 only in the test) against the app started in the test process with an injected s3 double: full prints the eleven C26 check lines then smoke: passed and exits 0; basic runs checks 1 to 3. Proof: shared/tests/integration/smoke-live.spec.ts
- [ ] #2 Each of the eleven broken cases of L5 fails exactly its check: that line says fail, every other check passes, smoke: failed, exit 1. Proof: the same spec
- [ ] #3 An origin that is not HTTPS (outside the loopback allowance), an empty origin, a bad version or run ID, or full with no token: exit 2, smoke: refused: <word>, no request made. Proof: the same spec
- [ ] #4 Every link it receives is masked with ::add-mask:: before anything else about it is printed, and stdout and stderr never hold the origin, the token, a link or a reply body. Proof: the same spec, marker strings
- [ ] #5 It imports only node: built-ins and uses no API newer than Node 20. Proof: the same spec reads the file
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit f4c4657933f3c70a97b3add9c77b9f696d103ede, 2026-12-11T00:05Z (UTC).
<!-- SECTION:NOTES:END -->
